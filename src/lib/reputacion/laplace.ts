import { M_POR_DEFECTO } from './promedioBayesiano'

const PRIOR_ESTRELLA_POR_DEFECTO = 3

/**
 * Puntaje suavizado de Laplace por estrellas (CI-2, alternativa b):
 * equivalente al promedio bayesiano con C = 3 y m = 5 -> (n * r + 15) / (n + 5).
 * Devuelve null cuando n === 0.
 */
export function puntajeLaplace(
  n: number,
  r: number,
  priorEstrella: number = PRIOR_ESTRELLA_POR_DEFECTO,
  m: number = M_POR_DEFECTO,
): number | null {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('La cantidad de reseñas n debe ser un entero no negativo')
  }

  if (n === 0) {
    return null
  }

  if (!Number.isFinite(r) || r < 1 || r > 5) {
    throw new Error('El promedio r debe estar entre 1 y 5')
  }

  if (!Number.isFinite(priorEstrella) || priorEstrella < 1 || priorEstrella > 5) {
    throw new Error('El prior por estrella debe estar entre 1 y 5')
  }

  if (!Number.isFinite(m) || m <= 0) {
    throw new Error('El peso m debe ser positivo')
  }

  return (n * r + m * priorEstrella) / (n + m)
}

/**
 * Partes del promedio para armar la interfaz con estrellas dibujadas y texto para el lector de pantalla:
 * { promedio: "4,6", cantidad: "12 reseñas" }. Devuelve null si no hay reseñas.
 */
export function partesPromedio(r: number | null, n: number): { promedio: string; cantidad: string } | null {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('La cantidad de reseñas n debe ser un entero no negativo')
  }

  if (n === 0 || r === null || !Number.isFinite(r)) {
    return null
  }

  return {
    promedio: r.toFixed(1).replace('.', ','),
    cantidad: n === 1 ? '1 reseña' : `${n} reseñas`,
  }
}

/**
 * Formatea el promedio de estrellas y la cantidad de reseñas para UI:
 * ejemplo: "★ 4,6 · 12 reseñas" o "★ 5,0 · 1 reseña".
 */
export function formatearPromedio(r: number | null, n: number): string {
  const partes = partesPromedio(r, n)
  return partes ? `★ ${partes.promedio} · ${partes.cantidad}` : 'Sin reseñas'
}