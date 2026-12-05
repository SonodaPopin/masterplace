import { rectanguloEnPixeles, tamanoSalida, type Rectangulo } from '../../lib/maestros/tapado'

// Todo ocurre en el navegador: la foto original nunca se sube (#63, PLAN_FINAL §3.4).

/** Dibuja la foto elegida en un canvas, derecha (el navegador aplica la orientación) y en su tamaño final. */
export async function prepararImagen(archivo: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(archivo)
  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    const { ancho, alto } = tamanoSalida(imagen.naturalWidth, imagen.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const contexto = obtenerContexto(canvas)
    // JPG no tiene transparencia: sin este fondo, las partes transparentes de un PNG quedarían negras.
    contexto.fillStyle = '#fff'
    contexto.fillRect(0, 0, ancho, alto)
    contexto.drawImage(imagen, 0, 0, ancho, alto)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Crea la imagen que se sube: un JPG nuevo con el rectángulo grabado en los píxeles. Al volver a codificarla
 * también se pierden los metadatos de la foto (por ejemplo, la ubicación GPS).
 */
export async function crearImagenTapada(base: HTMLCanvasElement, rectangulo: Rectangulo): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = base.width
  canvas.height = base.height
  const contexto = obtenerContexto(canvas)
  contexto.drawImage(base, 0, 0)
  const r = rectanguloEnPixeles(rectangulo, base.width, base.height)
  contexto.fillStyle = '#000'
  contexto.fillRect(r.x, r.y, r.ancho, r.alto)

  const imagen = await new Promise<Blob | null>((resolver) => canvas.toBlob(resolver, 'image/jpeg', 0.85))
  if (!imagen || imagen.type !== 'image/jpeg') throw new Error('El navegador no pudo crear el JPG.')
  return imagen
}

function obtenerContexto(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const contexto = canvas.getContext('2d')
  if (!contexto) throw new Error('El navegador no permite usar canvas.')
  return contexto
}
