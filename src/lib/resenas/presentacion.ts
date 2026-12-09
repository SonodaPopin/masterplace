import { buscarComuna } from '../catalogos/comunas'

// Reglas y textos del perfil público y del formulario de reseña (#60). Funciones puras, sin Supabase.

// Mismo límite que el check de `resenas.comentario`.
export const MAX_COMENTARIO = 1000

export const CALIFICACIONES = [
  { valor: 1, texto: 'Muy malo' },
  { valor: 2, texto: 'Malo' },
  { valor: 3, texto: 'Regular' },
  { valor: 4, texto: 'Bueno' },
  { valor: 5, texto: 'Excelente' },
] as const

export function textoCalificacion(valor: number): string {
  return CALIFICACIONES.find((c) => c.valor === valor)?.texto ?? ''
}

export function textoEstrellas(cantidad: number): string {
  return `${cantidad} ${cantidad === 1 ? 'estrella' : 'estrellas'}`
}

export type ErroresResena = { calificacion?: string; comentario?: string }

/**
 * `calificacion` es null mientras la persona no elige: no hay estrellas marcadas de antemano. `maximo` es lo que
 * queda para escribir después de descontar las frases marcadas (ver `maximoTexto` en etiquetas.ts).
 */
export function validarResena(
  calificacion: number | null,
  comentario: string,
  maximo: number = MAX_COMENTARIO,
): ErroresResena {
  const errores: ErroresResena = {}
  if (calificacion === null || !CALIFICACIONES.some((c) => c.valor === calificacion))
    errores.calificacion = 'Elige cuántas estrellas le das, de 1 a 5.'
  if (comentario.trim().length > maximo)
    errores.comentario = `El comentario no puede superar los ${maximo} caracteres.`
  return errores
}

export type FilaDistribucion = { estrellas: number; cantidad: number; porcentaje: number }

/** Cuántas reseñas hay de cada calificación, de 5 a 1 estrellas (para las barras del perfil). */
export function distribucionEstrellas(calificaciones: number[]): FilaDistribucion[] {
  return [5, 4, 3, 2, 1].map((estrellas) => {
    const cantidad = calificaciones.filter((c) => c === estrellas).length
    return {
      estrellas,
      cantidad,
      porcentaje: calificaciones.length ? (cantidad / calificaciones.length) * 100 : 0,
    }
  })
}

export function textoExperiencia(anios: number | null): string {
  if (anios === null) return 'No indicada'
  if (anios === 0) return 'Menos de 1 año'
  return `${anios} ${anios === 1 ? 'año' : 'años'}`
}

/** Nombres de las comunas donde trabaja, en orden alfabético y sin repetir. Omite las que no son del piloto. */
export function nombresDeComunas(ids: number[]): string[] {
  return [...new Set(ids)]
    .map((id) => buscarComuna(id)?.nombre)
    .filter((nombre) => nombre !== undefined)
    .sort((a, b) => a.localeCompare(b, 'es'))
}
