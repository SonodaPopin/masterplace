import { describe, expect, it } from 'vitest'
import { formatearPromedio, puntajeLaplace } from './laplace'

describe('laplace (CI-2)', () => {
  it('devuelve null para puntajeLaplace cuando n = 0', () => {
    expect(puntajeLaplace(0, 5)).toBeNull()
    expect(formatearPromedio(null, 0)).toBe('Sin reseñas')
  })

  it('evalúa correctamente n = 1, 5 y 50 y formatea singular/plural con coma decimal', () => {
    expect(puntajeLaplace(1, 5)).toBeCloseTo(20 / 6, 6)
    expect(formatearPromedio(5, 1)).toBe('★ 5,0 · 1 reseña')

    expect(puntajeLaplace(5, 4.6)).toBeCloseTo(38 / 10, 6)
    expect(formatearPromedio(4.6, 5)).toBe('★ 4,6 · 5 reseñas')

    expect(puntajeLaplace(50, 4.8)).toBeCloseTo((50 * 4.8 + 15) / 55, 6)
    expect(formatearPromedio(4.8, 50)).toBe('★ 4,8 · 50 reseñas')
  })

  it('comprueba los maestros A, B y C manteniendo el orden C > B > A', () => {
    const scoreA = puntajeLaplace(1, 5.0)!
    const scoreB = puntajeLaplace(5, 4.6)!
    const scoreC = puntajeLaplace(40, 4.8)!

    expect(scoreA).toBeCloseTo(3.33, 2)
    expect(scoreB).toBeCloseTo(3.8, 2)
    expect(scoreC).toBeCloseTo(4.6, 2)
    expect(scoreC).toBeGreaterThan(scoreB)
    expect(scoreB).toBeGreaterThan(scoreA)
  })

  it('rechaza valores fuera de rango', () => {
    expect(() => puntajeLaplace(-1, 4)).toThrow()
    expect(() => puntajeLaplace(1.5, 4)).toThrow()
    expect(() => puntajeLaplace(2, 0.5)).toThrow()
    expect(() => puntajeLaplace(2, 5.5)).toThrow()
    expect(() => puntajeLaplace(2, 4, 3, 0)).toThrow()
  })
})