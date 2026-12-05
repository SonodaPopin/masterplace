// Reglas y textos de las pantallas de denuncias (#66). Funciones puras, sin Supabase.

export type EstadoDenunciaPropia = 'pendiente' | 'aceptada' | 'descartada'

/**
 * Lo que ve el maestro en una reseña que ya denunció, en vez del botón «Denunciar». Una denuncia aceptada oculta la
 * reseña, así que normalmente no llega a verse.
 */
export function avisoDenuncia(estado: EstadoDenunciaPropia): string {
  if (estado === 'pendiente') return 'Denunciada: el equipo la está revisando'
  if (estado === 'descartada') return 'Revisamos tu denuncia y la reseña se mantiene'
  return 'Ocultada tras tu denuncia'
}

export type ErroresDenuncia = { motivo?: string; detalle?: string }

/** El motivo es obligatorio; el detalle, opcional y con un máximo de caracteres (sin contar espacios al borde). */
export function validarDenuncia(motivo: string | null, detalle: string, maximo: number): ErroresDenuncia {
  const errores: ErroresDenuncia = {}
  if (!motivo) errores.motivo = 'Elige por qué denuncias esta reseña.'
  if (detalle.trim().length > maximo) errores.detalle = `El detalle no puede superar los ${maximo} caracteres.`
  return errores
}
