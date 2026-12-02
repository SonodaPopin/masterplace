import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { problemaCamara, recorteDelMarco, type ProblemaCamara } from '../../lib/maestros/camara'
import './camaraCedula.css'

type Props = {
  /** Foto recortada al marco, en JPG. Todavía sin tapar: sigue el mismo camino que una foto elegida. */
  alCapturar: (foto: Blob) => void
  /** Sin problema: la persona cerró la cámara. Con problema: no se pudo usar y hay que elegir una foto. */
  alCerrar: (problema?: ProblemaCamara) => void
}

// Cámara trasera si la hay. Se pide buena resolución porque el recorte es solo la parte del marco.
const RESTRICCIONES: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
}

function detener(flujo: MediaStream) {
  for (const pista of flujo.getTracks()) pista.stop()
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
  // La cámara se abre una sola vez; si el padre cambia la función, se usa la última.
  const cerrar = useRef(alCerrar)
  useLayoutEffect(() => {
    cerrar.current = alCerrar
  })

  useEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    const desplazamiento = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let flujo: MediaStream | null = null
    let vigente = true
    // Dentro de la promesa: sin `navigator.mediaDevices`, el TypeError llega al catch.
    Promise.resolve()
      .then(() => navigator.mediaDevices.getUserMedia(RESTRICCIONES))
      .then(async (nuevo) => {
        if (!vigente) {
          detener(nuevo)
          return
        }
        flujo = nuevo
        const v = video.current
        if (!v) return
        v.srcObject = nuevo
        await v.play()
        if (vigente) setLista(true)
      })
      .catch((error: unknown) => {
        if (vigente) cerrar.current(problemaCamara(error))
      })

    return () => {
      vigente = false
      if (flujo) detener(flujo)
      document.body.style.overflow = desplazamiento
    }
  }, [])

  // Al abrir, el navegador enfoca «Cancelar» (el botón de la foto sigue desactivado); cuando hay imagen, se pasa a él.
  useEffect(() => {
    if (lista) tomar.current?.focus()
  }, [lista])

  async function capturar() {
    const v = video.current
    const m = marco.current
    if (!v || !m || !v.videoWidth || capturando) return
    setCapturando(true)
    const vista = v.getBoundingClientRect()
    const caja = m.getBoundingClientRect()
    const zona = recorteDelMarco(
      { ancho: v.videoWidth, alto: v.videoHeight },
      { ancho: vista.width, alto: vista.height },
      { x: caja.left - vista.left, y: caja.top - vista.top, ancho: caja.width, alto: caja.height },
    )
    const canvas = document.createElement('canvas')
    canvas.width = zona.ancho
    canvas.height = zona.alto
    const contexto = canvas.getContext('2d')
    if (!contexto) {
      cerrar.current('otro')
      return
    }
    contexto.drawImage(v, zona.x, zona.y, zona.ancho, zona.alto, 0, 0, zona.ancho, zona.alto)
    const foto = await new Promise<Blob | null>((resolver) => canvas.toBlob(resolver, 'image/jpeg', 0.92))
    if (foto) alCapturar(foto)
    else cerrar.current('otro')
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
        cerrar.current()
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
            ? 'Acércala hasta que llene el marco, con buena luz y sin reflejos.'
            : 'Abriendo la cámara… Si el navegador te lo pide, permite usarla.'}
        </p>
      </div>

      <div className="camara-acciones">
        <button type="button" className="boton camara-cancelar" onClick={() => cerrar.current()}>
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
        {/* Ocupa el mismo ancho que «Cancelar» para que el botón de la foto quede centrado. */}
        <span className="camara-espacio" aria-hidden="true" />
      </div>
    </dialog>
  )
}
