import urlIdioma from '@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz?url'
import urlMotor from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import urlWorker from 'tesseract.js/dist/worker.min.js?url'
import { cajaEnOriginal, tamanoGirado, ubicarNumero } from '../../lib/maestros/detectarNumero'
import type { Rectangulo } from '../../lib/maestros/tapado'

// Busca dónde está el número de documento con OCR (tesseract.js), solo para proponer qué tapar (#63).
// - Corre en el navegador: la foto no se envía y el texto leído no se guarda ni se muestra.
// - El worker, el motor y el idioma (unos 3,6 MB) salen de nuestro sitio, no de un CDN, y se descargan recién al
//   elegir una foto.
// - Nunca bloquea el registro: si algo falla o demora, devuelve `null` y la persona tapa el número a mano.

/** Con `false` queda solo el modo manual y tesseract.js no se descarga. */
export const DETECCION_ACTIVA = true

// tesseract.js pide una carpeta y busca en ella «spa.traineddata.gz»: por eso ese archivo conserva su nombre en el
// build (vite.config.ts). Entregarle los datos ya descargados falla en la versión 7.0.0: los usa como código de idioma.
const CARPETA_IDIOMA = urlIdioma.slice(0, urlIdioma.lastIndexOf('/'))

const LIMITE_MS = 20_000

// Primero derecha y de lado; después inclinada (el OCR solo lee bien con pocos grados: juntos cubren unos ±18°) y
// al revés.
const GIROS = [0, 90, 270, 7, -7, 14, -14, 180]

/** Rectángulo propuesto, o `null` si no se encontró, falló, demoró demasiado o se canceló. */
export function buscarNumero(base: HTMLCanvasElement, cancelacion: AbortSignal): Promise<Rectangulo | null> {
  return new Promise((resolver) => {
    const control = new AbortController()
    const terminar = (resultado: Rectangulo | null) => {
      clearTimeout(limite)
      cancelacion.removeEventListener('abort', cancelar)
      control.abort()
      resolver(resultado)
    }
    const cancelar = () => terminar(null)
    const limite = setTimeout(cancelar, LIMITE_MS)
    cancelacion.addEventListener('abort', cancelar)
    if (cancelacion.aborted) {
      cancelar()
      return
    }
    leerCedula(base, control.signal).then(terminar, cancelar)
  })
}

async function leerCedula(base: HTMLCanvasElement, señal: AbortSignal): Promise<Rectangulo | null> {
  const { default: Tesseract } = await import('tesseract.js')
  if (señal.aborted) return null

  const worker = await Tesseract.createWorker('spa', Tesseract.OEM.LSTM_ONLY, {
    workerPath: urlWorker,
    corePath: urlMotor,
    langPath: CARPETA_IDIOMA,
    workerBlobURL: false,
    cacheMethod: 'none',
    // Sin esto, tesseract.js lanza sus errores fuera de la promesa.
    errorHandler: () => {},
  })
  const cerrar = () => void worker.terminate()
  if (señal.aborted) {
    cerrar()
    return null
  }
  // `buscarNumero` siempre aborta al terminar: aquí se cierra el worker, también si todo salió bien.
  señal.addEventListener('abort', cerrar, { once: true })

  await worker.setParameters({
    tessedit_pageseg_mode: Tesseract.PSM.AUTO,
    // Sauvola: separa el texto del fondo por zonas. Con un solo umbral para toda la foto (el valor por defecto), si
    // la cédula y la mesa tienen un brillo parecido, no ve ningún texto.
    thresholding_method: '2',
  })
  const tamano = { ancho: base.width, alto: base.height }
  for (const grados of GIROS) {
    if (señal.aborted) return null
    const { data } = await worker.recognize(prepararParaLeer(base, grados), {}, { text: false, blocks: true })
    const lineas = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => l.words)))
    const caja = ubicarNumero(lineas)
    const rectangulo = caja && cajaEnOriginal(caja, tamano, grados)
    if (rectangulo) return rectangulo
  }
  return null
}

// Copia girada y solo con el canal rojo: aclara los fondos y las marcas rojizas, y el texto oscuro se lee mejor.
function prepararParaLeer(base: HTMLCanvasElement, grados: number): HTMLCanvasElement {
  const { ancho, alto } = tamanoGirado({ ancho: base.width, alto: base.height }, grados)
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const contexto = canvas.getContext('2d', { willReadFrequently: true })
  if (!contexto) throw new Error('El navegador no permite usar canvas.')
  contexto.fillStyle = '#fff'
  contexto.fillRect(0, 0, ancho, alto)
  contexto.translate(ancho / 2, alto / 2)
  contexto.rotate((grados * Math.PI) / 180)
  contexto.drawImage(base, -base.width / 2, -base.height / 2)

  const pixeles = contexto.getImageData(0, 0, ancho, alto)
  for (let i = 0; i < pixeles.data.length; i += 4) {
    pixeles.data[i + 1] = pixeles.data[i]
    pixeles.data[i + 2] = pixeles.data[i]
  }
  contexto.putImageData(pixeles, 0, 0)
  return canvas
}
