import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useSesion } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase'
import type { Comprobacion, Respuestas, Tarea } from '../../lib/validacion/guion'
import { usePrueba } from './contextoPrueba'

// Validación con usuarios · ¿La tarea ya quedó hecha en la base? Con esto la guía muestra «Terminé la tarea» solo
// cuando corresponde (en E3 hubo quien lo tocó antes de terminar el registro: H-02 y H-06). Se consulta con la
// sesión del participante, así que las políticas RLS de siempre bastan: cada uno solo ve lo suyo.

const CADA_MS = 4000
const MARGEN_RELOJ_MS = 5 * 60 * 1000

async function comprobar(comprobacion: Comprobacion, usuarioId: string, desde: string | null): Promise<boolean> {
  switch (comprobacion) {
    case 'registro_maestro': {
      // Igual que RegistroMaestro: con fila en `maestros` y una cédula subida, el registro quedó enviado.
      const { data, error } = await supabase
        .from('documentos')
        .select('id')
        .eq('maestro_id', usuarioId)
        .eq('tipo', 'cedula')
        .limit(1)
      return !error && data.length > 0
    }
    case 'cuenta_cliente': {
      const { data, error } = await supabase.from('perfiles').select('rol').eq('id', usuarioId).maybeSingle()
      return !error && data?.rol === 'cliente'
    }
    case 'solicitud': {
      // Solo cuenta un pedido hecho después de «Comenzar tarea». `desde` es la hora del celular y `creada_en` la de la
      // base: el margen evita que un reloj adelantado deje la tarea sin poder terminarse.
      let consulta = supabase.from('solicitudes_servicio').select('id').eq('cliente_id', usuarioId).limit(1)
      const inicio = desde ? Date.parse(desde) : Number.NaN
      if (!Number.isNaN(inicio)) consulta = consulta.gte('creada_en', new Date(inicio - MARGEN_RELOJ_MS).toISOString())
      const { data, error } = await consulta
      return !error && data.length > 0
    }
  }
}

/**
 * true cuando la base confirma la tarea; false mientras no; null si la tarea no necesita comprobación.
 * Revisa al cambiar de página, al volver a la pestaña y cada 4 s mientras la tarea está en curso. Al confirmarla guarda
 * `<id>_hecha` con la hora: es el fin real de la tarea (H-06) y, como se guarda con la sesión del participante, deja
 * su cuenta vinculada al enlace (`validacion_participantes.usuario_id`, H-02).
 */
export function useTareaHecha(tarea: Tarea | null, respuestas: Respuestas, enCurso: boolean): boolean | null {
  const { usuario } = useSesion()
  const { guardar } = usePrueba()
  const { pathname } = useLocation()
  const usuarioId = usuario?.id ?? null
  // Se guarda para qué tarea y cuenta se confirmó: si cambia alguna, vuelve a comprobarse desde cero.
  const id = tarea?.id ?? ''
  const clave = `${id}:${usuarioId ?? ''}`
  const [confirmada, setConfirmada] = useState<string | null>(null)
  const hecha = confirmada === clave
  const inicio = respuestas[`${id}_inicio`]
  const desde = typeof inicio === 'string' ? inicio : null
  const comprobacion = tarea?.comprobacion

  useEffect(() => {
    if (!comprobacion || !enCurso || hecha || !usuarioId) return
    let activo = true
    const revisar = () =>
      void comprobar(comprobacion, usuarioId, desde)
        .then((ok) => activo && ok && setConfirmada(clave))
        .catch(() => undefined)
    revisar()
    const intervalo = window.setInterval(revisar, CADA_MS)
    window.addEventListener('focus', revisar)
    return () => {
      activo = false
      window.clearInterval(intervalo)
      window.removeEventListener('focus', revisar)
    }
  }, [comprobacion, enCurso, hecha, usuarioId, desde, pathname, clave])

  const claveHecha = `${id}_hecha`
  const yaGuardada = claveHecha in respuestas
  useEffect(() => {
    if (hecha && !yaGuardada) void guardar(claveHecha, new Date().toISOString()).catch(() => undefined)
  }, [hecha, yaGuardada, claveHecha, guardar])

  if (!comprobacion) return null
  // Si recarga la página con la tarea ya confirmada, no hay que esperar la próxima consulta.
  return hecha || yaGuardada
}
