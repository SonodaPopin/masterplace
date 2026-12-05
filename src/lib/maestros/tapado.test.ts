import { describe, expect, it } from 'vitest'
import {
  ALTO_MINIMO,
  ANCHO_MINIMO,
  centrarRectangulo,
  moverRectangulo,
  RECTANGULO_INICIAL,
  rectanguloEnPixeles,
  redimensionarRectangulo,
  tamanoSalida,
  type Rectangulo,
} from './tapado'

const R: Rectangulo = { x: 0.25, y: 0.5, ancho: 0.5, alto: 0.25 }

describe('moverRectangulo', () => {
  it('mueve sin cambiar el tamaño', () => {
    expect(moverRectangulo(R, 0.125, -0.25)).toEqual({ x: 0.375, y: 0.25, ancho: 0.5, alto: 0.25 })
  })

  it('no deja que se salga por ningún borde', () => {
    expect(moverRectangulo(R, -5, -5)).toEqual({ ...R, x: 0, y: 0 })
    expect(moverRectangulo(R, 5, 5)).toEqual({ ...R, x: 0.5, y: 0.75 })
  })
})

describe('centrarRectangulo', () => {
  it('lo centra en el punto que se toca', () => {
    expect(centrarRectangulo(R, 0.5, 0.5)).toEqual({ ...R, x: 0.25, y: 0.375 })
  })

  it('junto a un borde queda pegado a él, dentro de la imagen', () => {
    expect(centrarRectangulo(R, 0, 1)).toEqual({ ...R, x: 0, y: 0.75 })
  })
})

describe('redimensionarRectangulo', () => {
  it('cambia el tamaño sin mover la esquina superior izquierda', () => {
    expect(redimensionarRectangulo(R, 0.125, -0.125)).toEqual({ x: 0.25, y: 0.5, ancho: 0.625, alto: 0.125 })
  })

  it('respeta el mínimo y el borde de la imagen', () => {
    expect(redimensionarRectangulo(R, -5, -5)).toEqual({ ...R, ancho: ANCHO_MINIMO, alto: ALTO_MINIMO })
    expect(redimensionarRectangulo(R, 5, 5)).toEqual({ ...R, ancho: 0.75, alto: 0.5 })
  })
})

describe('rectanguloEnPixeles', () => {
  it('convierte las fracciones a píxeles', () => {
    expect(rectanguloEnPixeles(R, 1200, 760)).toEqual({ x: 300, y: 380, ancho: 600, alto: 190 })
  })

  it('redondea hacia afuera: nunca tapa menos de lo que se ve', () => {
    const r: Rectangulo = { x: 0.101, y: 0.207, ancho: 0.333, alto: 0.111 }
    for (const [w, h] of [[37, 53], [333, 211], [1999, 1261]]) {
      const p = rectanguloEnPixeles(r, w, h)
      expect(p.x).toBeLessThanOrEqual(r.x * w)
      expect(p.y).toBeLessThanOrEqual(r.y * h)
      expect(p.x + p.ancho).toBeGreaterThanOrEqual((r.x + r.ancho) * w)
      expect(p.y + p.alto).toBeGreaterThanOrEqual((r.y + r.alto) * h)
    }
  })

  it('no se sale de la imagen', () => {
    expect(rectanguloEnPixeles({ x: 0, y: 0, ancho: 1, alto: 1 }, 333, 211)).toEqual({ x: 0, y: 0, ancho: 333, alto: 211 })
    const p = rectanguloEnPixeles(moverRectangulo(RECTANGULO_INICIAL, 5, 5), 333, 211)
    expect(p.x + p.ancho).toBe(333)
    expect(p.y + p.alto).toBe(211)
  })
})

describe('tamanoSalida', () => {
  it('achica las fotos grandes sin deformarlas, horizontales o verticales', () => {
    expect(tamanoSalida(4000, 3000)).toEqual({ ancho: 2000, alto: 1500 })
    expect(tamanoSalida(3000, 4000)).toEqual({ ancho: 1500, alto: 2000 })
  })

  it('no agranda las fotos chicas', () => {
    expect(tamanoSalida(1200, 760)).toEqual({ ancho: 1200, alto: 760 })
  })
})
