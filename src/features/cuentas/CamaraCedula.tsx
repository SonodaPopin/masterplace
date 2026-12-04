import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  camaraPrincipal,
  esTrasera,
  problemaCamara,
  recorteDelMarco,
  zonaEnFoto,
  type ProblemaCamara,
  type Tamano,
  type Zona,
} from '../../lib/maestros/camara'
import './camaraCedula.css'

type Props = {
  /** Foto recortada al marco, en JPG. Todavía sin tapar: sigue el mismo camino que una foto elegida. */
  alCapturar: (foto: Blob) => void
  /** Sin problema: la persona cerró la cámara. Con problema: no se pudo usar y hay que elegir una foto. */
  alCerrar: (problema?: ProblemaCamara) => void
}

// Sin `id`, «la trasera» (el navegador elige cuál); con `id`, esa cámara. Se pide 4K («ideal»: si no se puede, el
// navegador da lo más cercano) porque el recorte es solo la parte del marco.
function restricciones(id?: string): MediaStreamConstraints {
  const tamano = { width: { ideal: 3840 }, height: { ideal: 2160 } }
  return {
    audio: false,
    video: id ? { deviceId: { exact: id }, ...tamano } : { facingMode: { ideal: 'environment' }, ...tamano },
  }
}

function detener(flujo: MediaStream | null) {
  for (const pista of flujo?.getTracks() ?? []) pista.stop()
}

const idDe = (flujo: MediaStream) => flujo.getVideoTracks()[0]?.getSettings().deviceId

/**
 * Abre la cámara trasera principal. Primero pide «la trasera» (así aparece el permiso y el navegador entrega los
 * nombres de las cámaras); si abrió otra, por ejemplo una ultra gran angular de foco fijo, cambia a la principal.
 */
async function abrirPrincipal(): Promise<{ flujo: MediaStream; traseras: MediaDeviceInfo[] }> {
  const primero = await navigator.mediaDevices.getUserMedia(restricciones())
  let traseras: MediaDeviceInfo[]
  try {
    traseras = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === 'videoinput' && d.deviceId && esTrasera(d.label),
    )
  } catch {
    // Sin la lista de cámaras se sigue con la que abrió el navegador, que ya está encendida: así no queda una cámara
    // abierta sin nadie que la apague. Solo se pierde «Cambiar de cámara».
    return { flujo: primero, traseras: [] }
  }
  const principal = traseras[camaraPrincipal(traseras.map((d) => d.label))]
  if (!principal || principal.deviceId === idDe(primero)) return { flujo: primero, traseras }
  detener(primero)
  try {
    return { flujo: await navigator.mediaDevices.getUserMedia(restricciones(principal.deviceId)), traseras }
  } catch {
    // Si la principal no abre, se vuelve a la que eligió el navegador.
    return { flujo: await navigator.mediaDevices.getUserMedia(restricciones()), traseras }
  }
}

// `focusMode` existe en Chrome para Android, pero no está en los tipos de TypeScript.
type ConEnfoque = { focusMode?: string | string[] }

/** Pide enfoque continuo si la cámara lo permite; si no, sigue con el que tenga. */
async function enfocarContinuo(pista: MediaStreamTrack | undefined) {
  const capacidades = (pista?.getCapabilities?.() ?? {}) as ConEnfoque
  if (!pista || !Array.isArray(capacidades.focusMode) || !capacidades.focusMode.includes('continuous')) return
  try {
    await pista.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] })
  } catch {
    // Algunas cámaras anuncian el modo y luego no lo aceptan: no impide tomar la foto.
  }
}

/** Copia una zona de la imagen a un JPG nuevo. */
function recortar(fuente: CanvasImageSource, zona: Zona): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = zona.ancho
  canvas.height = zona.alto
  const contexto = canvas.getContext('2d')
  if (!contexto) return Promise.resolve(null)
  contexto.drawImage(fuente, zona.x, zona.y, zona.ancho, zona.alto, 0, 0, zona.ancho, zona.alto)
  return new Promise((resolver) => canvas.toBlob(resolver, 'image/jpeg', 0.92))
}

// `ImageCapture` existe en Chrome (también para Android), no en Safari ni Firefox, y no está en los tipos de TypeScript.
type Capturador = { takePhoto(): Promise<Blob> }
const ImageCaptureNavegador = (globalThis as { ImageCapture?: new (pista: MediaStreamTrack) => Capturador })
  .ImageCapture

// Si la cámara no responde, se usa el cuadro del video en vez de dejar a la persona esperando.
const LIMITE_FOTO_MS = 8000

/**
 * Foto real con `ImageCapture.takePhoto()`, recortada al marco. Un cuadro del video sale borroso en celulares: el
 * video usa menos resolución y no enfoca de cerca como una foto. `null` si el navegador no lo permite o si la foto
 * viene girada respecto del video.
 */
async function fotoCompleta(pista: MediaStreamTrack | undefined, video: Tamano, zona: Zona): Promise<Blob | null> {
  if (!pista || !ImageCaptureNavegador) return null
  let limite: ReturnType<typeof setTimeout> | undefined
  const original = await Promise.race([
    new ImageCaptureNavegador(pista).takePhoto(),
    new Promise<never>((_, rechazar) => {
      limite = setTimeout(() => rechazar(new Error('La cámara no respondió.')), LIMITE_FOTO_MS)
    }),
  ]).finally(() => clearTimeout(limite))
  // Aplica la orientación guardada en la foto, para compararla con el video tal como se ve.
  const imagen = await createImageBitmap(original, { imageOrientation: 'from-image' })
  try {
    const zonaFoto = zonaEnFoto(video, { ancho: imagen.width, alto: imagen.height }, zona)
    return zonaFoto ? await recortar(imagen, zonaFoto) : null
  } finally {
    imagen.close()
  }
}

// Cámara a pantalla completa con un marco del tamaño de la cédula (#63). Es un <dialog> modal: el resto de la página
// queda inactivo, Escape la cierra y el foco no sale de aquí. La imagen no sale del navegador.
export default function CamaraCedula({ alCapturar, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const marco = useRef<HTMLDivElement>(null)
  const tomar = useRef<HTMLButtonElement>(null)
  const [lista, setLista] = useState(false)
  const [capturando, setCapturando] = useState(false)
  // Cámaras traseras, para «Cambiar de cámara», y la que está abierta.
  const [traseras, setTraseras] = useState<MediaDeviceInfo[]>([])
  const [actual, setActual] = useState<string | undefined>()
  const flujo = useRef<MediaStream | null>(null)
  // Cada apertura tiene su número: si la ventana se cerró o se abrió otra cámara después, la anterior se descarta.
  const vigente = useRef(0)
  // La cámara se abre una sola vez; si el padre cambia la función, se usa la última.
  const cerrar = useRef(alCerrar)
  useLayoutEffect(() => {
    cerrar.current = alCerrar
  })

  /** Muestra la cámara en pantalla. Devuelve `false` si esa apertura ya no vale (entonces la apaga). */
  async function mostrar(nuevo: MediaStream, apertura: number): Promise<boolean> {
    const v = video.current
    if (apertura !== vigente.current || !v) {
      detener(nuevo)
      return false
    }
    detener(flujo.current)
    flujo.current = nuevo
    v.srcObject = nuevo
    await v.play()
    const pista = nuevo.getVideoTracks()[0]
    await enfocarContinuo(pista)
    if (apertura !== vigente.current) return false
    setActual(idDe(nuevo))
    return true
  }

  useEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    const desplazamiento = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Se usa el mismo objeto en la limpieza: así esa apertura queda descartada al cerrar.
    const aperturas = vigente
    const apertura = ++aperturas.current

    // Dentro de la promesa: sin `navigator.mediaDevices`, el TypeError llega al catch.
    Promise.resolve()
      .then(abrirPrincipal)
      .then(async ({ flujo: nuevo, traseras: lista }) => {
        if (!(await mostrar(nuevo, apertura))) return
        setTraseras(lista)
        setLista(true)
      })
      .catch((error: unknown) => {
        if (apertura === vigente.current) cerrar.current(problemaCamara(error))
      })

    return () => {
      aperturas.current++
      detener(flujo.current)
      flujo.current = null
      document.body.style.overflow = desplazamiento
    }
  }, [])

  // Pasa a la siguiente cámara trasera, por si la elegida no enfoca bien en este celular.
  async function cambiarCamara() {
    if (traseras.length < 2 || !lista) return
    const siguiente = traseras[(traseras.findIndex((c) => c.deviceId === actual) + 1) % traseras.length]
    const apertura = ++vigente.current
    setLista(false)
    detener(flujo.current)
    flujo.current = null
    try {
      const nuevo = await navigator.mediaDevices.getUserMedia(restricciones(siguiente.deviceId))
      if (await mostrar(nuevo, apertura)) setLista(true)
    } catch (error) {
      if (apertura === vigente.current) cerrar.current(problemaCamara(error))
    }
  }

  // Al abrir, el navegador enfoca «Cancelar» (el botón de la foto sigue desactivado); cuando hay imagen, se pasa a él.
  useEffect(() => {
    if (lista) tomar.current?.focus()
  }, [lista])

  /** Parte del video que queda dentro del marco, en píxeles del video. */
  function zonaDelMarco() {
    const v = video.current
    const m = marco.current
    if (!v || !m || !v.videoWidth) return null
    const vista = v.getBoundingClientRect()
    const caja = m.getBoundingClientRect()
    return recorteDelMarco(
      { ancho: v.videoWidth, alto: v.videoHeight },
      { ancho: vista.width, alto: vista.height },
      { x: caja.left - vista.left, y: caja.top - vista.top, ancho: caja.width, alto: caja.height },
    )
  }

  /** Cancelar o Escape: descarta lo que esté en curso (una foto o un cambio de cámara) antes de avisar al padre. */
  function cancelar() {
    vigente.current++
    cerrar.current()
  }

  async function capturar() {
    const v = video.current
    const zona = zonaDelMarco()
    if (!v || !zona || capturando) return
    // Si la persona cancela mientras se toma la foto, esta apertura deja de valer y la foto se descarta.
    const apertura = vigente.current
    setCapturando(true)
    const pista = (v.srcObject as MediaStream | null)?.getVideoTracks()[0]
    // Primero una foto real (mejor enfoque y resolución); si no se puede, el cuadro del video.
    let foto: Blob | null = null
    try {
      foto = await fotoCompleta(pista, { ancho: v.videoWidth, alto: v.videoHeight }, zona)
    } catch {
      foto = null
    }
    if (!foto && apertura === vigente.current) {
      foto = await recortar(v, zona)
    }
    if (apertura !== vigente.current) return
    if (!foto) {
      cerrar.current('otro')
      return
    }
    alCapturar(foto)
  }

  return (
    <dialog
      ref={dialogo}
      className="camara"
      aria-labelledby="camara-titulo"
      aria-describedby="camara-ayuda"
      onCancel={(evento) => {
        // Escape: lo cierra React al quitar el componente, no el navegador.
        evento.preventDefault()
        cancelar()
      }}
    >
      <div className="camara-vista">
        <video ref={video} muted playsInline aria-hidden="true" />
        <div ref={marco} className={`camara-marco${lista ? '' : ' camara-marco-esperando'}`} aria-hidden="true" />
      </div>

      <div className="camara-textos">
        <h2 id="camara-titulo">Foto de tu cédula, por delante</h2>
        <p id="camara-ayuda" aria-live="polite">
          {lista
            ? `Ponla dentro del marco, con buena luz y sin reflejos. Si se ve borrosa, aléjala un poco${
                traseras.length > 1 ? ' o cambia de cámara' : ''
              }.`
            : 'Abriendo la cámara… Si el navegador te lo pide, permite usarla.'}
        </p>
      </div>

      <div className="camara-acciones">
        <button type="button" className="boton camara-cancelar" onClick={cancelar}>
          Cancelar
        </button>
        <button
          ref={tomar}
          type="button"
          className="camara-tomar"
          onClick={() => void capturar()}
          disabled={!lista || capturando}
        >
          <span className="camara-obturador" aria-hidden="true" />
          <span>{capturando ? 'Tomando…' : 'Tomar foto'}</span>
        </button>
        {traseras.length > 1 ? (
          <button
            type="button"
            className="boton camara-cambiar"
            onClick={() => void cambiarCamara()}
            disabled={!lista || capturando}
          >
            Cambiar de cámara
          </button>
        ) : (
          // Ocupa el mismo ancho que «Cancelar» para que el botón de la foto quede centrado.
          <span aria-hidden="true" />
        )}
      </div>
    </dialog>
  )
}
