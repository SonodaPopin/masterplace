import { describe, expect, it } from 'vitest'
import {
  alternarEtiqueta,
  conservarEtiquetas,
  ETIQUETAS_POR_MEJORAR,
  ETIQUETAS_POSITIVAS,
  etiquetasPara,
  maximoTexto,
  separarComentario,
  unirComentario,
} from './etiquetas'
import { MAX_COMENTARIO } from './presentacion'

describe('etiquetasPara', () => {
  it('no ofrece frases hasta elegir las estrellas', () => {
    expect(etiquetasPara(null)).toBeNull()
  })

  it('ofrece frases acordes con la calificación', () => {
    for (const c of [4, 5]) expect(etiquetasPara(c)?.etiquetas).toEqual(ETIQUETAS_POSITIVAS)
    for (const c of [1, 2]) expect(etiquetasPara(c)?.etiquetas).toEqual(ETIQUETAS_POR_MEJORAR)
    expect(etiquetasPara(3)?.etiquetas).toEqual([...ETIQUETAS_POSITIVAS, ...ETIQUETAS_POR_MEJORAR])
  })
})

describe('marcar y desmarcar', () => {
  it('marca, desmarca y permite varias', () => {
    const una = alternarEtiqueta([], 'Fue muy puntual')
    const dos = alternarEtiqueta(una, 'Trato amable')
    expect(dos).toEqual(['Fue muy puntual', 'Trato amable'])
    expect(alternarEtiqueta(dos, 'Fue muy puntual')).toEqual(['Trato amable'])
  })

  it('marcar una frase quita su opuesta, en los dos sentidos', () => {
    expect(ETIQUETAS_POR_MEJORAR).toHaveLength(ETIQUETAS_POSITIVAS.length)
    ETIQUETAS_POSITIVAS.forEach((positiva, i) => {
      const negativa = ETIQUETAS_POR_MEJORAR[i]
      expect(alternarEtiqueta([positiva], negativa)).toEqual([negativa])
      expect(alternarEtiqueta([negativa], positiva)).toEqual([positiva])
    })
    expect(alternarEtiqueta(['Fue muy puntual'], 'No dejó limpio')).toEqual(['Fue muy puntual', 'No dejó limpio'])
  })

  it('al cambiar las estrellas quita las que ya no se ven', () => {
    expect(conservarEtiquetas(['Fue muy puntual'], 1)).toEqual([])
    expect(conservarEtiquetas(['Fue muy puntual', 'Llegó tarde'], 5)).toEqual(['Fue muy puntual'])
    expect(conservarEtiquetas(['Fue muy puntual'], 3)).toEqual(['Fue muy puntual'])
  })
})

describe('guardar y volver a mostrar', () => {
  it('sin frases ni texto no guarda comentario', () => {
    expect(unirComentario([], '   ')).toBeNull()
    expect(separarComentario(null)).toEqual({ etiquetas: [], texto: '' })
  })

  it('guarda solo frases, solo texto o ambos, y los recupera igual', () => {
    const casos: [string[], string][] = [
      [['Fue muy puntual', 'Solución confiable'], ''],
      [[], 'Quedó perfecto.'],
      [['Trato amable'], 'Quedó perfecto.\n\nLo volvería a llamar.'],
      [['Fue muy puntual', 'No dejó limpio'], 'Llegó bien, pero quedó polvo.'],
    ]
    for (const [etiquetas, texto] of casos) {
      expect(separarComentario(unirComentario(etiquetas, texto))).toEqual({ etiquetas, texto })
    }
  })

  it('usa siempre el mismo orden, sin importar cuál se marcó primero', () => {
    expect(unirComentario(['Trato amable', 'Fue muy puntual'], ' Gracias. ')).toBe(
      'Fue muy puntual · Trato amable\n\nGracias.',
    )
  })

  it('ignora frases que no están en la lista', () => {
    expect(unirComentario(['Otra cosa'], 'Hola')).toBe('Hola')
  })

  it('las reseñas normales y las frases desconocidas quedan como texto', () => {
    for (const texto of [
      'Fue muy puntual y ordenado.',
      'Fue muy puntual · Otra cosa',
      'Muy bien.\n\nFue muy puntual',
      'Fue muy puntual\nGracias',
    ]) {
      expect(separarComentario(texto)).toEqual({ etiquetas: [], texto })
    }
  })
})

describe('maximoTexto', () => {
  it('sin frases deja el límite completo', () => {
    expect(maximoTexto([])).toBe(MAX_COMENTARIO)
  })

  it('aunque se marquen todas, el comentario completo nunca pasa el límite de la base', () => {
    const todas = [...ETIQUETAS_POSITIVAS, ...ETIQUETAS_POR_MEJORAR]
    for (const elegidas of [['Trato amable'], todas]) {
      const maximo = maximoTexto(elegidas)
      expect(maximo).toBeGreaterThan(500)
      expect(unirComentario(elegidas, 'a'.repeat(maximo))).toHaveLength(MAX_COMENTARIO)
    }
  })
})
