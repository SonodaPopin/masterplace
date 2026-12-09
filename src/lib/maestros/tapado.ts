// Geometría del rectángulo que tapa el número de documento de la cédula (#63). Funciones puras, sin canvas.
// El rectángulo se guarda en fracciones de la imagen (0 a 1): así vale igual para el tamaño en que se ve en la
// pantalla y para el tamaño en que se graba.

export type Rectangulo = { x: number; y: number; ancho: number; alto: number }

export const RECTANGULO_INICIAL: Rectangulo = { x: 0.3, y: 0.44, ancho: 0.4, alto: 0.12 }
export const ANCHO_MINIMO = 0.08
export const ALTO_MINIMO = 0.04

// Lado mayor de la imagen que se sube: se lee bien y pesa mucho menos que la foto original.
export const LADO_MAXIMO = 2000

const entre = (valor: number, minimo: number, maximo: number) => Math.min(Math.max(valor, minimo), maximo)

/** Mueve el rectángulo sin que se salga de la imagen. */
export function moverRectangulo(r: Rectangulo, dx: number, dy: number): Rectangulo {
  return { ...r, x: entre(r.x + dx, 0, 1 - r.ancho), y: entre(r.y + dy, 0, 1 - r.alto) }
}

/** Centra el rectángulo en un punto de la imagen (al tocarla). */
export function centrarRectangulo(r: Rectangulo, x: number, y: number): Rectangulo {
  return moverRectangulo({ ...r, x: 0, y: 0 }, x - r.ancho / 2, y - r.alto / 2)
}

/** Cambia el tamaño desde la esquina inferior derecha: la superior izquierda no se mueve. */
export function redimensionarRectangulo(r: Rectangulo, dAncho: number, dAlto: number): Rectangulo {
  return {
    ...r,
    ancho: entre(r.ancho + dAncho, Math.min(ANCHO_MINIMO, 1 - r.x), 1 - r.x),
    alto: entre(r.alto + dAlto, Math.min(ALTO_MINIMO, 1 - r.y), 1 - r.y),
  }
}

/** Pasa a píxeles redondeando hacia afuera: lo que se graba nunca tapa menos de lo que se ve. */
export function rectanguloEnPixeles(r: Rectangulo, anchoImagen: number, altoImagen: number): Rectangulo {
  const x = Math.max(0, Math.floor(r.x * anchoImagen))
  const y = Math.max(0, Math.floor(r.y * altoImagen))
  return {
    x,
    y,
    ancho: Math.min(anchoImagen, Math.ceil((r.x + r.ancho) * anchoImagen)) - x,
    alto: Math.min(altoImagen, Math.ceil((r.y + r.alto) * altoImagen)) - y,
  }
}

/** Tamaño de la imagen que se sube: achica las fotos grandes y nunca agranda las chicas. */
export function tamanoSalida(ancho: number, alto: number, ladoMaximo = LADO_MAXIMO): { ancho: number; alto: number } {
  const escala = Math.min(1, ladoMaximo / Math.max(ancho, alto))
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) }
}
