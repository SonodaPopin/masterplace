import type { Rectangulo } from './tapado'

// Ubica el número de documento de la cédula a partir de lo que leyó el OCR (#63). Funciones puras.
// Se busca la etiqueta impresa «NÚMERO (DE) DOCUMENTO» y se tapa la franja de abajo. No se busca «un número»
// porque el RUN también lo es y el administrador lo necesita a la vista.

/** Caja en píxeles, con el mismo formato que entrega tesseract.js. */
export type Caja = { x0: number; y0: number; x1: number; y1: number }
export type PalabraLeida = { text: string; bbox: Caja }
export type Tamano = { ancho: number; alto: number }

const ETIQUETAS = ['NUMERODEDOCUMENTO', 'NUMERODOCUMENTO']
// Letras que el OCR puede confundir, agregar o perder en la etiqueta completa y en cada extremo.
const ERRORES_PERMITIDOS = 3
const ERRORES_POR_EXTREMO = 2
// La etiqueta tiene 2 o 3 palabras, pero el OCR a veces las corta («DOC UMENTO») o las junta.
const PALABRAS_MAXIMAS = 6

// Inclinación máxima de la etiqueta (unos 12°). Con más, el número ya no queda justo debajo.
const PENDIENTE_MAXIMA = 0.21

/** Cantidad mínima de letras que hay que cambiar, agregar o quitar para pasar de una palabra a otra. */
export function distancia(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i]
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    fila = nueva
  }
  return fila[b.length]
}

function limpiar(texto: string): string {
  return texto
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

/**
 * Errores de lectura de la etiqueta. Los extremos se revisan aparte porque definen dónde va el rectángulo: con
 * «RO DE DOCUMENTO» (se perdió «NÚME») quedaría corrido y no cubriría el número.
 */
function erroresDeEtiqueta(texto: string): number {
  const extremosBien =
    distancia(texto.slice(0, 'NUMERO'.length), 'NUMERO') <= ERRORES_POR_EXTREMO &&
    distancia(texto.slice(-'DOCUMENTO'.length), 'DOCUMENTO') <= ERRORES_POR_EXTREMO
  return extremosBien ? Math.min(...ETIQUETAS.map((etiqueta) => distancia(texto, etiqueta))) : Infinity
}

/** Palabras seguidas de la línea que más se parecen a la etiqueta, sin importar dónde quedaron los espacios. */
function buscarEtiqueta(palabras: PalabraLeida[]): PalabraLeida[] | null {
  // Sin los signos sueltos («|», «-»): no son parte de la etiqueta y agrandarían el rectángulo.
  const linea = palabras.filter((p) => limpiar(p.text))
  let mejor: PalabraLeida[] | null = null
  let menosErrores = ERRORES_PERMITIDOS + 1
  for (let desde = 0; desde < linea.length; desde++) {
    for (let hasta = desde + 1; hasta <= Math.min(linea.length, desde + PALABRAS_MAXIMAS); hasta++) {
      const tramo = linea.slice(desde, hasta)
      const errores = erroresDeEtiqueta(limpiar(tramo.map((p) => p.text).join('')))
      if (errores < menosErrores) {
        mejor = tramo
        menosErrores = errores
      }
    }
  }
  return mejor
}

// El OCR también lee por su cuenta texto vertical, y ahí el número no está debajo de la etiqueta sino al lado. Solo
// sirve una etiqueta horizontal, escrita de izquierda a derecha y casi derecha; si no, se prueba con otro giro.
function estaDerecha(primera: Caja, ultima: Caja, altoLetra: number): boolean {
  if (ultima.x1 - primera.x0 < 3 * altoLetra) return false
  if (primera === ultima) return true
  const dx = (ultima.x0 + ultima.x1 - primera.x0 - primera.x1) / 2
  const dy = (ultima.y0 + ultima.y1 - primera.y0 - primera.y1) / 2
  return dx > 0 && Math.abs(dy) <= PENDIENTE_MAXIMA * dx
}

/**
 * Caja que tapa el número, o `null` si no se encuentra la etiqueta. Si aparece más de una vez también devuelve
 * `null`: ante la duda, lo tapa la persona. Cubre algo más que el número, por si la foto está un poco inclinada.
 */
export function ubicarNumero(lineas: PalabraLeida[][]): Caja | null {
  const encontradas: Caja[] = []
  for (const linea of lineas) {
    const etiqueta = buscarEtiqueta(linea)
    if (!etiqueta) continue
    const primera = etiqueta[0].bbox
    const ultima = etiqueta[etiqueta.length - 1].bbox
    const altoLetra = Math.max(...etiqueta.map(({ bbox }) => bbox.y1 - bbox.y0))
    if (!estaDerecha(primera, ultima, altoLetra)) continue

    encontradas.push({
      x0: primera.x0 - altoLetra,
      y0: Math.min(primera.y1, ultima.y1) - altoLetra * 0.2,
      x1: ultima.x1 + (ultima.x1 - primera.x0) * 0.2,
      y1: Math.max(primera.y1, ultima.y1) + altoLetra * 3.2,
    })
  }
  return encontradas.length === 1 ? encontradas[0] : null
}

/** Tamaño del lienzo en que cabe la imagen completa después de girarla. */
export function tamanoGirado({ ancho, alto }: Tamano, grados: number): Tamano {
  const { cos, sen } = giro(grados)
  return {
    ancho: Math.ceil(Math.abs(ancho * cos) + Math.abs(alto * sen)),
    alto: Math.ceil(Math.abs(ancho * sen) + Math.abs(alto * cos)),
  }
}

/**
 * Pasa una caja de la imagen girada (en sentido horario) a la original, en fracciones. Como el rectángulo no se
 * puede inclinar, devuelve el que contiene a la caja completa: con un giro pequeño tapa de más, nunca de menos.
 */
export function cajaEnOriginal(caja: Caja, original: Tamano, grados: number): Rectangulo | null {
  const { cos, sen } = giro(grados)
  const girado = tamanoGirado(original, grados)
  const esquinas = [
    [caja.x0, caja.y0],
    [caja.x1, caja.y0],
    [caja.x1, caja.y1],
    [caja.x0, caja.y1],
  ].map(([x, y]) => {
    const dx = x - girado.ancho / 2
    const dy = y - girado.alto / 2
    return {
      x: (dx * cos + dy * sen + original.ancho / 2) / original.ancho,
      y: (-dx * sen + dy * cos + original.alto / 2) / original.alto,
    }
  })
  const recortar = (valor: number) => Math.min(Math.max(valor, 0), 1)
  const x0 = recortar(Math.min(...esquinas.map((e) => e.x)))
  const y0 = recortar(Math.min(...esquinas.map((e) => e.y)))
  const x1 = recortar(Math.max(...esquinas.map((e) => e.x)))
  const y1 = recortar(Math.max(...esquinas.map((e) => e.y)))
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 } : null
}

// Con 90°, 180° y 270° el coseno o el seno quedan en 6e-17 en vez de 0 y `Math.ceil` agregaría un píxel.
function giro(grados: number): { cos: number; sen: number } {
  const radianes = (grados * Math.PI) / 180
  const sinResto = (valor: number) => (Math.abs(valor) < 1e-12 ? 0 : valor)
  return { cos: sinResto(Math.cos(radianes)), sen: sinResto(Math.sin(radianes)) }
}
