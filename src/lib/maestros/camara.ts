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
  const x1 = Math.min(video.ancho, Math.ceil(enVideo(marco.x + marco.ancho + marco.ancho * margen, corteX)))
  const y1 = Math.min(video.alto, Math.ceil(enVideo(marco.y + marco.alto + marco.alto * margen, corteY)))
  return { x: x0, y: y0, ancho: Math.max(1, x1 - x0), alto: Math.max(1, y1 - y0) }
}

/** Margen extra al pasar el marco a la foto completa: la correspondencia con el video no siempre es exacta. */
export const MARGEN_FOTO = 0.1

/**
 * Pasa una zona del video a la foto completa que entrega `ImageCapture.takePhoto()`, que suele tener más resolución
 * y otra proporción (4:3 del sensor, mientras el video es 16:9). Se asume lo habitual: el video es la parte central de
 * la foto. Si el video recorta un poco más (por ejemplo, por la estabilización), la cédula queda más cerca del centro
 * y sigue dentro gracias al margen. Devuelve `null` si la foto viene girada respecto del video: no se sabe hacia qué
 * lado, así que conviene usar el cuadro del video.
 */
export function zonaEnFoto(video: Tamano, foto: Tamano, zona: Zona, margen = MARGEN_FOTO): Zona | null {
  const vertical = (t: Tamano) => t.alto > t.ancho
  if (vertical(video) !== vertical(foto)) return null
  const escala = Math.min(foto.ancho / video.ancho, foto.alto / video.alto)
  const corteX = (foto.ancho - video.ancho * escala) / 2
  const corteY = (foto.alto - video.alto * escala) / 2
  const x0 = Math.max(0, Math.floor(corteX + (zona.x - zona.ancho * margen) * escala))
  const y0 = Math.max(0, Math.floor(corteY + (zona.y - zona.alto * margen) * escala))
  const x1 = Math.min(foto.ancho, Math.ceil(corteX + (zona.x + zona.ancho + zona.ancho * margen) * escala))
  const y1 = Math.min(foto.alto, Math.ceil(corteY + (zona.y + zona.alto + zona.alto * margen) * escala))
  return { x: x0, y: y0, ancho: Math.max(1, x1 - x0), alto: Math.max(1, y1 - y0) }
}

/** Si el nombre de la cámara (lo da el navegador después de dar el permiso) dice que es trasera. */
export function esTrasera(etiqueta: string): boolean {
  return /back|rear|environment|trasera|posterior/i.test(etiqueta)
}

// Lentes que no sirven para una foto de cerca: la ultra gran angular suele tener foco fijo y el teleobjetivo no
// enfoca a pocos centímetros. «Dual» y «triple» (iPhone) cambian de lente solas y a veces eligen mal.
const LENTE_SECUNDARIO = /ultra|tele|dual|triple|macro|depth|profundidad/i

/**
 * Posición de la cámara principal entre las traseras. Al pedir «la cámara trasera», el navegador puede elegir otra:
 * en un Samsung S25 abrió una de foco fijo y la cédula salía borrosa.
 * - Android (Chrome): «camera2 0, facing back». La principal tiene el número más bajo.
 * - iPhone (Safari): «Back Camera» o «Cámara trasera», sin «ultra», «tele», «dual» ni «triple».
 * Si no se reconoce ninguna, la primera de la lista.
 */
export function camaraPrincipal(etiquetas: readonly string[]): number {
  const numeros = etiquetas.map((e) => Number(/(\d+)\s*,\s*facing\s+back/i.exec(e)?.[1] ?? NaN))
  const conNumero = numeros.filter((n) => !Number.isNaN(n))
  if (conNumero.length) return numeros.indexOf(Math.min(...conNumero))
  const comun = etiquetas.findIndex((e) => !LENTE_SECUNDARIO.test(e))
  return comun === -1 ? 0 : comun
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
