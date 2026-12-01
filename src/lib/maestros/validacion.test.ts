import { describe, expect, it } from 'vitest'
import {
  faltaEnCedula,
  mensajeErrorDatos,
  puntoEWKT,
  redondearCoordenada,
  rutaCedula,
  TAMANO_MAXIMO_CEDULA,
  validarArchivoCedula,
  validarPerfilMaestro,
  type DatosPerfilMaestro,
} from './validacion'

const VALIDO: DatosPerfilMaestro = {
  oficioId: '1',
  aniosExperiencia: '12',
  descripcion: 'Reparación de cañerías y calefont.',
  coberturas: [8101, 8103],
}

describe('validarPerfilMaestro', () => {
  it('acepta un perfil completo', () => {
    expect(validarPerfilMaestro(VALIDO)).toEqual({})
  })

  it('años y descripción son opcionales', () => {
    expect(validarPerfilMaestro({ ...VALIDO, aniosExperiencia: '', descripcion: '' })).toEqual({})
  })

  it('exige oficio y al menos una comuna', () => {
    const e = validarPerfilMaestro({ ...VALIDO, oficioId: '', coberturas: [] })
    expect(e.oficioId).toBeDefined()
    expect(e.coberturas).toBeDefined()
  })

  it('rechaza años fuera de 0–70 o con decimales', () => {
    for (const anios of ['-1', '71', '2.5', 'diez']) {
      expect(validarPerfilMaestro({ ...VALIDO, aniosExperiencia: anios }).aniosExperiencia).toBeDefined()
    }
    expect(validarPerfilMaestro({ ...VALIDO, aniosExperiencia: '0' })).toEqual({})
  })

  it('rechaza una descripción de más de 600 caracteres', () => {
    expect(validarPerfilMaestro({ ...VALIDO, descripcion: 'a'.repeat(601) }).descripcion).toBeDefined()
  })

  it('rechaza comunas fuera del piloto', () => {
    expect(validarPerfilMaestro({ ...VALIDO, coberturas: [8101, 13101] }).coberturas).toBeDefined()
  })
})

describe('validarArchivoCedula', () => {
  it('acepta JPG y PNG de hasta 5 MB', () => {
    expect(validarArchivoCedula({ type: 'image/jpeg', size: 1000 })).toBeUndefined()
    expect(validarArchivoCedula({ type: 'image/png', size: TAMANO_MAXIMO_CEDULA })).toBeUndefined()
  })

  it('rechaza archivo faltante, otro tipo o más de 5 MB', () => {
    expect(validarArchivoCedula(null)).toBeDefined()
    expect(validarArchivoCedula({ type: 'image/heic', size: 1000 })).toBeDefined()
    // El PDF no se puede tapar en el navegador (#63).
    expect(validarArchivoCedula({ type: 'application/pdf', size: 1000 })).toBeDefined()
    expect(validarArchivoCedula({ type: 'image/jpeg', size: TAMANO_MAXIMO_CEDULA + 1 })).toBeDefined()
  })
})

describe('rutaCedula', () => {
  it('pone el id del maestro como primera carpeta y siempre es .jpg', () => {
    expect(rutaCedula('abc', 123)).toBe('abc/cedula-123.jpg')
  })
})

describe('faltaEnCedula', () => {
  it('solo deja enviar la imagen tapada y revisada', () => {
    expect(faltaEnCedula({ tipo: 'lista', imagen: new Blob() })).toBeNull()
    for (const tipo of ['vacia', 'buscando', 'sin_tapar', 'sin_revisar'] as const) {
      expect(faltaEnCedula({ tipo })?.error).toBeTruthy()
    }
  })

  it('lleva el foco a lo que falta en cada momento', () => {
    expect(faltaEnCedula({ tipo: 'vacia' })?.campo).toBe('cedula')
    expect(faltaEnCedula({ tipo: 'buscando' })?.campo).toBe('cedula-a-mano')
    expect(faltaEnCedula({ tipo: 'sin_tapar' })?.campo).toBe('cedula-tapar')
    expect(faltaEnCedula({ tipo: 'sin_revisar' })?.campo).toBe('cedula-revisada')
  })
})

describe('punto de referencia', () => {
  it('redondea a 3 decimales y arma EWKT con longitud primero', () => {
    expect(redondearCoordenada(-36.82819)).toBe(-36.828)
    expect(puntoEWKT(-36.828, -73.051)).toBe('SRID=4326;POINT(-73.051 -36.828)')
  })
})

describe('mensajeErrorDatos', () => {
  it('traduce errores comunes', () => {
    expect(mensajeErrorDatos('new row violates row-level security policy')).toMatch(/permiso/)
    expect(mensajeErrorDatos('Failed to fetch')).toMatch(/conectarnos/)
    expect(mensajeErrorDatos('algo raro')).toMatch(/No pudimos guardar/)
  })
})
