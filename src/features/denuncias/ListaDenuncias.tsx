import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Estrellas from '../../components/Estrellas'
import Icono from '../../components/Icono'
import { diasEsperando, textoEspera } from '../../lib/moderacion/moderacion'
import { textoEstrellas } from '../../lib/resenas/presentacion'
import ComentarioResena from '../resenas/ComentarioResena'
import {
  listarDenunciasPendientes,
  MOTIVOS_DENUNCIA,
  resolverDenuncia,
  traducirErrorDenuncia,
  type DenunciaPendiente,
} from './servicioDenuncias'
import './denuncias.css'

type Resultado = 'oculta' | 'descartada' | 'ya_resuelta'

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' })
// Si otra persona la resolvió o ya no existe, se quita de la lista igual.
const YA_NO_PENDIENTE = [traducirErrorDenuncia('DENUNCIA_YA_RESUELTA'), traducirErrorDenuncia('DENUNCIA_NO_EXISTE')]

const textoMotivo = (valor: DenunciaPendiente['motivo']) =>
  MOTIVOS_DENUNCIA.find((m) => m.valor === valor)?.texto ?? 'Otro motivo'

function avisoResultado(resultado: Resultado, maestro: string): string {
  if (resultado === 'oculta') return `Se ocultó la reseña a ${maestro}: ya no se ve en su perfil ni cuenta en su promedio.`
  if (resultado === 'descartada') return `Se descartó la denuncia de ${maestro}. La reseña sigue publicada.`
  return `Otra persona ya había resuelto la denuncia de ${maestro}.`
}

type Props = {
  /** Cantidad de pendientes, para la pestaña (`null` mientras carga). */
  alCambiarCantidad: (cantidad: number | null) => void
}

// RF-8 (#66): pestaña «Denuncias» del panel de moderación. El admin ve la reseña denunciada (sin datos del cliente:
// la base no los entrega) y la oculta o descarta la denuncia. La base registra la decisión en `auditoria`.
export default function ListaDenuncias({ alCambiarCantidad }: Props) {
  const [denuncias, setDenuncias] = useState<DenunciaPendiente[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const titulo = useRef<HTMLHeadingElement>(null)

  const cargar = useCallback(async () => {
    setError(null)
    try {
      setDenuncias(await listarDenunciasPendientes())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las denuncias.')
      setDenuncias([])
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    alCambiarCantidad(denuncias ? denuncias.length : null)
  }, [denuncias, alCambiarCantidad])

  function alResolver(denuncia: DenunciaPendiente, resultado: Resultado) {
    setDenuncias((lista) => lista?.filter((d) => d.id !== denuncia.id) ?? null)
    setAviso(avisoResultado(resultado, denuncia.maestroNombre))
    // El elemento desaparece: el foco vuelve al título de la lista.
    titulo.current?.focus()
  }

  return (
    <>
      <div className="moderacion-barra">
        <h2 ref={titulo} tabIndex={-1}>
          Denuncias pendientes {denuncias && <span className="moderacion-contador">{denuncias.length}</span>}
        </h2>
        <button type="button" className="boton boton-fantasma boton-chico" onClick={() => void cargar()}>
          Actualizar
        </button>
      </div>

      <p className="moderacion-estado" role="status" aria-live="polite">
        {aviso}
      </p>

      {error && (
        <p className="alerta-error" role="alert">
          <Icono nombre="alerta" tamano={18} />
          {error}
        </p>
      )}

      {denuncias === null && <p className="texto-suave">Cargando denuncias…</p>}
      {denuncias?.length === 0 && !error && (
        <p className="moderacion-vacio">
          <Icono nombre="escudo" tamano={22} />
          No hay denuncias pendientes.
        </p>
      )}

      {denuncias && denuncias.length > 0 && (
        <ul className="moderacion-lista">
          {denuncias.map((d) => (
            <Denuncia key={d.id} denuncia={d} alResolver={(r) => alResolver(d, r)} />
          ))}
        </ul>
      )}
    </>
  )
}

function Denuncia({ denuncia, alResolver }: { denuncia: DenunciaPendiente; alResolver: (r: Resultado) => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pregunta = useRef<HTMLParagraphElement>(null)
  const ocultar = useRef<HTMLButtonElement>(null)
  const volverAOcultar = useRef(false)
  const id = useId()
  const { resena } = denuncia

  useEffect(() => {
    if (confirmando) pregunta.current?.focus()
    else if (volverAOcultar.current) {
      volverAOcultar.current = false
      ocultar.current?.focus()
    }
  }, [confirmando])

  async function resolver(aceptar: boolean) {
    setEnviando(true)
    setError(null)
    try {
      await resolverDenuncia(denuncia.id, aceptar)
      alResolver(aceptar ? 'oculta' : 'descartada')
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : traducirErrorDenuncia('')
      if (YA_NO_PENDIENTE.includes(mensaje)) {
        alResolver('ya_resuelta')
        return
      }
      setError(mensaje)
      setEnviando(false)
    }
  }

  return (
    <li className="moderacion-item denuncia-item" aria-labelledby={`${id}-titulo`}>
      <div className="denuncia-cabecera">
        <strong id={`${id}-titulo`}>Reseña a {denuncia.maestroNombre}</strong>
        <span className="texto-suave">
          Denunciada {textoEspera(diasEsperando(denuncia.creadaEn)).toLowerCase()}
        </span>
      </div>

      <dl className="denuncia-motivo">
        <dt>Motivo que indicó el maestro</dt>
        <dd>{textoMotivo(denuncia.motivo)}</dd>
        {denuncia.detalle && (
          <>
            <dt>Lo que contó</dt>
            <dd className="denuncia-detalle">{denuncia.detalle}</dd>
          </>
        )}
      </dl>

      <blockquote className="denuncia-resena" aria-label="Reseña denunciada">
        <div className="denuncia-resena-cabecera">
          <Estrellas valor={resena.calificacion} />
          <span className="solo-lector">{textoEstrellas(resena.calificacion)} de 5</span>
          <time dateTime={resena.creadaEn}>{FORMATO_FECHA.format(new Date(resena.creadaEn))}</time>
        </div>
        {resena.comentario ? (
          <ComentarioResena comentario={resena.comentario} />
        ) : (
          <p className="texto-suave">Sin comentario: solo estrellas.</p>
        )}
      </blockquote>

      {error && (
        <p className="alerta-error" role="alert">
          <Icono nombre="alerta" tamano={18} />
          {error}
        </p>
      )}

      {confirmando ? (
        <div className="denuncia-confirmar" role="group" aria-labelledby={`${id}-pregunta`}>
          <p id={`${id}-pregunta`} ref={pregunta} tabIndex={-1}>
            ¿Ocultar esta reseña? Dejará de verse en el perfil de {denuncia.maestroNombre} y no contará en su promedio.
          </p>
          <div className="moderacion-botones">
            <button
              type="button"
              className="boton boton-peligro"
              onClick={() => void resolver(true)}
              disabled={enviando}
              aria-busy={enviando}
            >
              {enviando ? 'Ocultando…' : 'Sí, ocultar'}
            </button>
            <button
              type="button"
              className="boton boton-fantasma"
              onClick={() => {
                volverAOcultar.current = true
                setConfirmando(false)
              }}
              disabled={enviando}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="moderacion-botones">
          <button
            ref={ocultar}
            type="button"
            className="boton boton-primario"
            onClick={() => setConfirmando(true)}
            disabled={enviando}
          >
            Ocultar reseña
          </button>
          <button
            type="button"
            className="boton boton-fantasma"
            onClick={() => void resolver(false)}
            disabled={enviando}
            aria-busy={enviando}
          >
            {enviando ? 'Descartando…' : 'Descartar denuncia'}
          </button>
        </div>
      )}
    </li>
  )
}
