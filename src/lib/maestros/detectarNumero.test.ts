import { describe, expect, it } from 'vitest'
import { cajaEnOriginal, distancia, tamanoGirado, ubicarNumero, type Caja, type PalabraLeida } from './detectarNumero'

const palabra = (text: string, x0: number, y0: number, x1: number, y1: number): PalabraLeida => ({
  text,
  bbox: { x0, y0, x1, y1 },
})

// Posiciones del carnet de prueba (1200 × 760).
const ETIQUETA = [
  palabra('NÚMERO', 430, 360, 530, 380),
  palabra('DE', 540, 360, 570, 380),
  palabra('DOCUMENTO', 580, 360, 740, 380),
]
const NUMERO: Caja = { x0: 430, y0: 390, x1: 664, y1: 428 }

const contiene = (afuera: Caja, adentro: Caja) =>
  afuera.x0 <= adentro.x0 && afuera.y0 <= adentro.y0 && afuera.x1 >= adentro.x1 && afuera.y1 >= adentro.y1

describe('distancia', () => {
  it('cuenta los cambios entre dos palabras', () => {
    expect(distancia('NUMERO', 'NUMERO')).toBe(0)
    expect(distancia('NUMER0', 'NUMERO')).toBe(1)
    expect(distancia('', 'ABC')).toBe(3)
    expect(distancia('DOCUMENT', 'DOCUMENTO')).toBe(1)
  })
})

describe('ubicarNumero', () => {
  it('cubre por completo el número que está bajo la etiqueta', () => {
    const caja = ubicarNumero([[palabra('NOMBRES', 430, 280, 550, 300)], ETIQUETA])
    expect(caja && contiene(caja, NUMERO)).toBe(true)
  })

  it('reconoce «NÚMERO DOCUMENTO» y tolera errores de lectura y signos', () => {
    expect(ubicarNumero([[ETIQUETA[0], ETIQUETA[2]]])).not.toBeNull()
    expect(
      ubicarNumero([[palabra('NÚMER0:', 430, 360, 530, 380), palabra('D0CUMENT0', 580, 360, 740, 380)]]),
    ).not.toBeNull()
  })

  it('reconoce la etiqueta aunque el OCR corte o junte las palabras', () => {
    const cortada = [...ETIQUETA.slice(0, 2), palabra('DOC', 580, 360, 630, 380), palabra('UMENTO', 635, 360, 740, 380)]
    const caja = ubicarNumero([cortada])
    expect(caja && contiene(caja, NUMERO)).toBe(true)
    const junta = ubicarNumero([[palabra('NÚMERODEDOCUMENTO', 430, 360, 740, 380)]])
    expect(junta && contiene(junta, NUMERO)).toBe(true)
  })

  it('no incluye otras palabras de la misma línea', () => {
    const caja = ubicarNumero([[palabra('|', 100, 360, 104, 380), ...ETIQUETA, palabra('SIN', 900, 360, 950, 380)]])
    expect(caja).toEqual(ubicarNumero([ETIQUETA]))
  })

  it('no confunde el RUN ni otros textos con la etiqueta', () => {
    expect(ubicarNumero([])).toBeNull()
    expect(
      ubicarNumero([
        [palabra('RUN', 70, 610, 130, 640), palabra('00.000.000-0', 140, 610, 360, 640)],
        [palabra('DOCUMENTO', 70, 60, 300, 90), palabra('DE', 310, 60, 350, 90), palabra('PRUEBA', 360, 60, 500, 90)],
      ]),
    ).toBeNull()
  })

  it('exige las dos palabras en la misma línea y en orden', () => {
    expect(ubicarNumero([[ETIQUETA[0]], [ETIQUETA[2]]])).toBeNull()
    expect(
      ubicarNumero([[palabra('DOCUMENTO', 430, 360, 590, 380), palabra('NÚMERO', 600, 360, 700, 380)]]),
    ).toBeNull()
  })

  it('descarta la etiqueta incompleta: el rectángulo quedaría corrido', () => {
    // Caso real: el OCR perdió «NÚME» y el rectángulo no alcanzaba a cubrir el número.
    const sinComienzo = [palabra('RO', 500, 360, 530, 380), ETIQUETA[1], ETIQUETA[2]]
    expect(ubicarNumero([sinComienzo])).toBeNull()
    const sinFinal = [ETIQUETA[0], ETIQUETA[1], palabra('DOCUM', 580, 360, 670, 380)]
    expect(ubicarNumero([sinFinal])).toBeNull()
  })

  it('descarta la etiqueta leída en vertical: ahí el número no está debajo', () => {
    // Caso real de tesseract.js con una foto inclinada 8° y girada 90°: tapaba el lugar equivocado.
    expect(
      ubicarNumero([[palabra('NÚMERO', 738, 760, 775, 883), palabra('DOCUMENTO', 756, 891, 801, 1072)]]),
    ).toBeNull()
  })

  it('acepta una inclinación leve y descarta una mayor', () => {
    const conDesnivel = (dy: number) => [[ETIQUETA[0], palabra('DOCUMENTO', 580, 360 + dy, 740, 380 + dy)]]
    expect(ubicarNumero(conDesnivel(15))).not.toBeNull()
    expect(ubicarNumero(conDesnivel(-15))).not.toBeNull()
    expect(ubicarNumero(conDesnivel(60))).toBeNull()
    expect(ubicarNumero(conDesnivel(-60))).toBeNull()
  })

  it('si la etiqueta aparece dos veces no adivina', () => {
    expect(ubicarNumero([ETIQUETA, ETIQUETA])).toBeNull()
  })
})

describe('giros', () => {
  const original = { ancho: 1200, alto: 760 }

  it('calcula el tamaño del lienzo girado', () => {
    expect(tamanoGirado(original, 0)).toEqual({ ancho: 1200, alto: 760 })
    expect(tamanoGirado(original, 90)).toEqual({ ancho: 760, alto: 1200 })
    expect(tamanoGirado(original, 180)).toEqual({ ancho: 1200, alto: 760 })
    expect(tamanoGirado(original, 270)).toEqual({ ancho: 760, alto: 1200 })
  })

  it('sin giro solo pasa a fracciones', () => {
    const r = cajaEnOriginal({ x0: 300, y0: 190, x1: 600, y1: 380 }, original, 0)!
    expect(r.x).toBeCloseTo(0.25)
    expect(r.y).toBeCloseTo(0.25)
    expect(r.ancho).toBeCloseTo(0.25)
    expect(r.alto).toBeCloseTo(0.25)
  })

  it('devuelve la caja a su lugar con cualquier giro', () => {
    for (const grados of [90, 180, 270, 10, -10]) {
      // Gira las esquinas del número igual que el canvas (sentido horario, alrededor del centro).
      const rad = (grados * Math.PI) / 180
      const g = tamanoGirado(original, grados)
      const puntos = [
        [NUMERO.x0, NUMERO.y0],
        [NUMERO.x1, NUMERO.y0],
        [NUMERO.x1, NUMERO.y1],
        [NUMERO.x0, NUMERO.y1],
      ].map(([x, y]) => {
        const dx = x - original.ancho / 2
        const dy = y - original.alto / 2
        return [
          dx * Math.cos(rad) - dy * Math.sin(rad) + g.ancho / 2,
          dx * Math.sin(rad) + dy * Math.cos(rad) + g.alto / 2,
        ]
      })
      const xs = puntos.map((p) => p[0])
      const ys = puntos.map((p) => p[1])
      const girada = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }

      const r = cajaEnOriginal(girada, original, grados)!
      const margen = 1e-6
      expect(r.x * original.ancho).toBeLessThanOrEqual(NUMERO.x0 + margen)
      expect(r.y * original.alto).toBeLessThanOrEqual(NUMERO.y0 + margen)
      expect((r.x + r.ancho) * original.ancho).toBeGreaterThanOrEqual(NUMERO.x1 - margen)
      expect((r.y + r.alto) * original.alto).toBeGreaterThanOrEqual(NUMERO.y1 - margen)
      if (grados % 90 === 0) {
        expect(r.ancho * original.ancho).toBeCloseTo(NUMERO.x1 - NUMERO.x0)
        expect(r.alto * original.alto).toBeCloseTo(NUMERO.y1 - NUMERO.y0)
      }
    }
  })

  it('recorta lo que se sale y descarta lo que queda fuera de la imagen', () => {
    expect(cajaEnOriginal({ x0: -50, y0: -50, x1: 1300, y1: 800 }, original, 0)).toEqual({
      x: 0,
      y: 0,
      ancho: 1,
      alto: 1,
    })
    expect(cajaEnOriginal({ x0: 1300, y0: 10, x1: 1400, y1: 50 }, original, 0)).toBeNull()
  })
})
