import { MAX_COMENTARIO } from './presentacion'

// Frases que el cliente puede marcar en la reseña para no tener que escribir (#60). Funciones puras.
//
// Se guardan al inicio de `resenas.comentario`, en su propia línea, para no cambiar la base:
//   «Fue muy puntual · Solución confiable» + línea en blanco + lo que haya escrito.
// El perfil reconoce esa línea y la vuelve a mostrar como etiquetas. Si se cambia o quita una frase, las reseñas
// que ya la usan la muestran como texto normal: no se pierde nada.

export const ETIQUETAS_POSITIVAS = [
  'Fue muy puntual',
  'Solución muy rápida',
  'Solución confiable',
  'Trato amable',
  'Dejó todo limpio',
  'Explicó bien el trabajo',
] as const

// En el mismo orden que las positivas: cada una es la opuesta de la que tiene la misma posición.
export const ETIQUETAS_POR_MEJORAR = [
  'Llegó tarde',
  'Tardó más de lo acordado',
  'No solucionó el problema',
  'Trato poco amable',
  'No dejó limpio',
  'Faltó explicar el trabajo',
] as const

const TODAS: readonly string[] = [...ETIQUETAS_POSITIVAS, ...ETIQUETAS_POR_MEJORAR]
const SEPARADOR = ' · '
const SALTO = '\n\n'

/** Pregunta y frases según las estrellas: lo bueno con 4 o 5, lo que falló con 1 o 2 y ambas con 3. */
export function etiquetasPara(calificacion: number | null): { pregunta: string; etiquetas: readonly string[] } | null {
  if (calificacion === null) return null
  if (calificacion >= 4) return { pregunta: '¿Qué te gustó?', etiquetas: ETIQUETAS_POSITIVAS }
  if (calificacion <= 2) return { pregunta: '¿Qué se puede mejorar?', etiquetas: ETIQUETAS_POR_MEJORAR }
  return { pregunta: '¿Qué te gustó y qué se puede mejorar?', etiquetas: TODAS }
}

/** Al cambiar las estrellas, quita las frases que ya no se ofrecen: no se publica algo que no está a la vista. */
export function conservarEtiquetas(elegidas: readonly string[], calificacion: number): string[] {
  const ofrecidas = etiquetasPara(calificacion)?.etiquetas ?? []
  return elegidas.filter((e) => ofrecidas.includes(e))
}

function opuesta(etiqueta: string): string | undefined {
  const i = TODAS.indexOf(etiqueta)
  return i === -1 ? undefined : TODAS[(i + ETIQUETAS_POSITIVAS.length) % TODAS.length]
}

/**
 * Marca la frase o, si ya estaba marcada, la quita. Al marcarla quita su opuesta: con 3 estrellas se ofrecen las
 * dos y no tendría sentido publicar «Fue muy puntual» junto a «Llegó tarde».
 */
export function alternarEtiqueta(elegidas: readonly string[], etiqueta: string): string[] {
  if (elegidas.includes(etiqueta)) return elegidas.filter((e) => e !== etiqueta)
  return [...elegidas.filter((e) => e !== opuesta(etiqueta)), etiqueta]
}

/** Texto que se guarda: las frases (siempre en el mismo orden) y lo escrito. `null` si no hay nada. */
export function unirComentario(elegidas: readonly string[], texto: string): string | null {
  const linea = TODAS.filter((e) => elegidas.includes(e)).join(SEPARADOR)
  return [linea, texto.trim()].filter(Boolean).join(SALTO) || null
}

/** Caracteres que quedan para escribir: las frases ocupan parte del límite de la base. */
export function maximoTexto(elegidas: readonly string[]): number {
  const linea = unirComentario(elegidas, '')
  return linea ? MAX_COMENTARIO - linea.length - SALTO.length : MAX_COMENTARIO
}

/** Separa las frases de lo escrito. Solo las reconoce si toda la primera línea son frases conocidas. */
export function separarComentario(comentario: string | null): { etiquetas: string[]; texto: string } {
  if (!comentario) return { etiquetas: [], texto: '' }
  const corte = comentario.indexOf(SALTO)
  const linea = corte === -1 ? comentario : comentario.slice(0, corte)
  const etiquetas = linea.split(SEPARADOR)
  if (!etiquetas.every((e) => TODAS.includes(e))) return { etiquetas: [], texto: comentario }
  return { etiquetas: [...new Set(etiquetas)], texto: corte === -1 ? '' : comentario.slice(corte + SALTO.length) }
}
