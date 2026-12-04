import { describe, expect, it } from 'vitest'
import {
  distribucionEstrellas,
  MAX_COMENTARIO,
  nombresDeComunas,
  textoCalificacion,
  textoEstrellas,
  textoExperiencia,
  validarResena,
} from './presentacion'

describe('validarResena', () => {
  it('exige elegir una calificación: no hay ninguna marcada de antemano', () => {
    expect(validarResena(null, '').calificacion).toBeDefined()
  })

  it('acepta de 1 a 5 estrellas, con o sin comentario', () => {
    for (const valor of [1, 2, 3, 4, 5]) expect(validarResena(valor, '')).toEqual({})
    expect(validarResena(4, 'Buen trabajo.')).toEqual({})
  })

  it('rechaza calificaciones fuera de rango o con decimales', () => {
    for (const valor of [0, 6, -1, 4.5, NaN]) expect(validarResena(valor, '').calificacion).toBeDefined()
  })

  it('limita el comentario como la base, sin contar los espacios de los bordes', () => {
    expect(validarResena(5, 'a'.repeat(MAX_COMENTARIO))).toEqual({})
    expect(validarResena(5, `  ${'a'.repeat(MAX_COMENTARIO)}  `)).toEqual({})
    expect(validarResena(5, 'a'.repeat(MAX_COMENTARIO + 1)).comentario).toBeDefined()
  })

  it('respeta un máximo menor cuando hay frases marcadas', () => {
    expect(validarResena(5, 'a'.repeat(950), 950)).toEqual({})
    expect(validarResena(5, 'a'.repeat(951), 950).comentario).toContain('950')
  })
})

describe('distribucionEstrellas', () => {
  it('cuenta de 5 a 1 estrellas con su porcentaje', () => {
    expect(distribucionEstrellas([5, 5, 4, 1])).toEqual([
      { estrellas: 5, cantidad: 2, porcentaje: 50 },
      { estrellas: 4, cantidad: 1, porcentaje: 25 },
      { estrellas: 3, cantidad: 0, porcentaje: 0 },
      { estrellas: 2, cantidad: 0, porcentaje: 0 },
      { estrellas: 1, cantidad: 1, porcentaje: 25 },
    ])
  })

  it('sin reseñas todo queda en 0', () => {
    expect(distribucionEstrellas([]).every((f) => f.cantidad === 0 && f.porcentaje === 0)).toBe(true)
  })
})

describe('textos', () => {
  it('usa singular y plural', () => {
    expect(textoEstrellas(1)).toBe('1 estrella')
    expect(textoEstrellas(4)).toBe('4 estrellas')
    expect(textoExperiencia(1)).toBe('1 año')
    expect(textoExperiencia(12)).toBe('12 años')
  })

  it('distingue entre no indicar la experiencia y tener menos de un año', () => {
    expect(textoExperiencia(null)).toBe('No indicada')
    expect(textoExperiencia(0)).toBe('Menos de 1 año')
  })

  it('describe cada calificación', () => {
    expect(textoCalificacion(1)).toBe('Muy malo')
    expect(textoCalificacion(5)).toBe('Excelente')
    expect(textoCalificacion(9)).toBe('')
  })
})

describe('nombresDeComunas', () => {
  it('ordena, no repite y omite las que no son del piloto', () => {
    expect(nombresDeComunas([8110, 8101, 8112, 8101, 13101])).toEqual(['Concepción', 'Hualpén', 'Talcahuano'])
    expect(nombresDeComunas([])).toEqual([])
  })
})
