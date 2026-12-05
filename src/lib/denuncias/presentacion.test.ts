import { describe, expect, it } from 'vitest'
import { avisoDenuncia, validarDenuncia } from './presentacion'

describe('avisoDenuncia', () => {
  it('explica en qué va cada denuncia', () => {
    expect(avisoDenuncia('pendiente')).toMatch(/revisando/)
    expect(avisoDenuncia('descartada')).toMatch(/se mantiene/)
    expect(avisoDenuncia('aceptada')).toMatch(/Ocultada/)
  })
})

describe('validarDenuncia', () => {
  it('pide el motivo', () => {
    expect(validarDenuncia(null, '', 500)).toEqual({ motivo: 'Elige por qué denuncias esta reseña.' })
    expect(validarDenuncia('ofensiva', '', 500)).toEqual({})
  })

  it('el detalle es opcional y tiene un máximo, sin contar espacios al borde', () => {
    expect(validarDenuncia('otro', `  ${'a'.repeat(500)}  `, 500)).toEqual({})
    expect(validarDenuncia('otro', 'a'.repeat(501), 500).detalle).toMatch(/500 caracteres/)
  })
})
