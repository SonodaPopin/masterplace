import { describe, expect, it } from 'vitest'
import { nombreDeRelacion, nombrePublico } from './perfilPublico'

describe('nombreDeRelacion (D-01)', () => {
  it('lee la relación como objeto, que es lo que devuelve Supabase', () => {
    expect(nombreDeRelacion({ nombre: 'Juan González Silva' })).toBe('Juan González Silva')
  })

  it('también acepta la relación como lista', () => {
    expect(nombreDeRelacion([{ nombre: 'Carpintería' }])).toBe('Carpintería')
  })

  it('devuelve null si falta la relación o el nombre está vacío', () => {
    expect(nombreDeRelacion(null)).toBeNull()
    expect(nombreDeRelacion(undefined)).toBeNull()
    expect(nombreDeRelacion([])).toBeNull()
    expect(nombreDeRelacion({ nombre: '  ' })).toBeNull()
  })
})

describe('nombrePublico (#65)', () => {
  it('devuelve el nombre sin espacios sobrantes', () => {
    expect(nombrePublico('  Carlos Rojas Sepúlveda ')).toBe('Carlos Rojas Sepúlveda')
  })

  it('no muestra un correo escrito como nombre', () => {
    expect(nombrePublico('p1@prueba')).toBeNull()
    expect(nombrePublico('maestro01@masterplace.test')).toBeNull()
  })

  it('devuelve null si no hay nombre', () => {
    expect(nombrePublico(null)).toBeNull()
    expect(nombrePublico(undefined)).toBeNull()
    expect(nombrePublico('   ')).toBeNull()
  })
})
