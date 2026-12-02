// Foto de la cédula con la cámara y un marco guía (#63). Funciones puras, sin navegador.
// La persona encuadra la cédula en el marco y solo se guarda esa parte: la foto queda derecha, del tamaño de la
// cédula y sin el fondo, y el OCR encuentra mejor el número. Si no se puede usar la cámara, se elige una foto.

/** Proporción de la cédula chilena: formato ID-1 de la norma ISO/IEC 7810, de 85,6 × 54 mm. */
export const PROPORCION_CEDULA = 85.6 / 54

/** Cuánto se agranda el recorte por cada lado, en fracción del marco: si la cédula sobresale un poco, no se corta. */
export const MARGEN_RECORTE = 0.06

export type Tamano = { ancho: number; alto: number }
/** Zona en píxeles: `x` e `y` son su esquina superior izquierda. */
export type Zona = { x: number; y: number; ancho: number; alto: number }

/**
 * Parte del video que corresponde al marco que ve la persona, en píxeles del video.
 * - `video`: tamaño real del video (`videoWidth` × `videoHeight`).
 * - `vista`: tamaño en que se muestra. Usa `object-fit: cover`, así que llena la vista y lo que sobra se corta por
 *   igual a ambos lados.
 * - `marco`: el marco en píxeles de la pantalla, medido desde la esquina de la vista.
 */
export function recorteDelMarco(video: Tamano, vista: Tamano, marco: Zona, margen = MARGEN_RECORTE): Zona {
  const escala = Math.max(vista.ancho / video.ancho, vista.alto / video.alto)
  // Lo que queda fuera de la vista, a cada lado (cero o negativo).
  const corteX = (vista.ancho - video.ancho * escala) / 2
  const corteY = (vista.alto - video.alto * escala) / 2
  const enVideo = (valor: number, corte: number) => (valor - corte) / escala

  const x0 = Math.max(0, Math.floor(enVideo(marco.x - marco.ancho * margen, corteX)))
  const y0 = Math.max(0, Math.floor(enVideo(marco.y - marco.alto * margen, corteY)))
  const x1 = Math.min(video.ancho, Math.ceil(enVideo(marco.x + marco.ancho * (1 + margen), corteX)))
  const y1 = Math.min(video.alto, Math.ceil(enVideo(marco.y + marco.alto * (1 + margen), corteY)))
  return { x: x0, y: y0, ancho: Math.max(1, x1 - x0), alto: Math.max(1, y1 - y0) }
}

export type ProblemaCamara = 'sin_permiso' | 'sin_camara' | 'ocupada' | 'no_disponible' | 'otro'

export const MENSAJES_CAMARA: Record<ProblemaCamara, string> = {
  sin_permiso:
    'No tenemos permiso para usar tu cámara. Elige una foto de tu cédula desde la galería, o permite la cámara en la configuración del navegador y recarga la página.',
  sin_camara: 'No encontramos una cámara en este dispositivo. Elige una foto de tu cédula desde tus archivos.',
  ocupada:
    'No pudimos abrir la cámara. Puede que otra aplicación la esté usando: ciérrala e inténtalo de nuevo, o elige una foto.',
  no_disponible: 'Este navegador no permite usar la cámara aquí. Elige una foto de tu cédula desde la galería.',
  otro: 'No pudimos usar la cámara. Inténtalo de nuevo o elige una foto de tu cédula desde la galería.',
}

/** Qué pasó al abrir la cámara, según el error de `getUserMedia`. */
export function problemaCamara(error: unknown): ProblemaCamara {
  const nombre = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : ''
  switch (nombre) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'sin_permiso'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'sin_camara'
    case 'NotReadableError':
    case 'AbortError':
      return 'ocupada'
    // Sin `navigator.mediaDevices` (navegador antiguo o página sin HTTPS), la llamada falla con TypeError.
    case 'TypeError':
      return 'no_disponible'
    default:
      return 'otro'
  }
}

/** Si después de este problema conviene esconder el botón de la cámara: volver a intentarlo no cambiaría nada. */
export function camaraBloqueada(problema: ProblemaCamara): boolean {
  return problema === 'sin_permiso' || problema === 'sin_camara' || problema === 'no_disponible'
}
