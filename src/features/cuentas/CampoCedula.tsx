import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import Icono from '../../components/Icono'
import { camaraBloqueada, MENSAJES_CAMARA, type ProblemaCamara } from '../../lib/maestros/camara'
import { RECTANGULO_INICIAL, type Rectangulo } from '../../lib/maestros/tapado'
import { TIPOS_CEDULA, validarArchivoCedula, type EstadoCedula } from '../../lib/maestros/validacion'
import { buscarNumero, DETECCION_ACTIVA } from './buscarNumero'
import CamaraCedula from './CamaraCedula'
import './camaraCedula.css'
import { crearImagenTapada, prepararImagen } from './imagenCedula'
import TaparNumero from './TaparNumero'

type Props = {
  renovacion: boolean
  error?: string
  deshabilitado: boolean
  /** Avisa en qué va la cédula. Solo «lista» trae una imagen: la tapada, ya revisada por la persona. */
  alCambiar: (estado: EstadoCedula, error?: string) => void
}

const ERROR_ABRIR = 'No pudimos abrir esa foto. Prueba con otra en JPG o PNG.'
const ERROR_TAPAR = 'No pudimos tapar el número. Inténtalo de nuevo o prueba con otra foto.'
const ERROR_SIN_MOVER = 'Primero mueve el rectángulo negro hasta cubrir el número de documento.'

type Momento = 'elegir' | 'abriendo' | 'buscando' | 'tapar' | 'revisar'

/** Si vale la pena ofrecer la cámara: el navegador la permite y la página usa HTTPS (o es localhost). */
function camaraDisponible(): boolean {
  return window.isSecureContext && !!navigator.mediaDevices?.getUserMedia
}

// Cédula (#63): tomar la foto con la cámara (con un marco guía) o elegirla → la app busca el número y lo tapa (si no
// lo encuentra, lo tapa la persona) → revisar la imagen que se enviará. La foto original se queda en el navegador; el
// formulario solo recibe la tapada. Si no se puede usar la cámara, queda la opción de elegir una foto.
export default function CampoCedula({ renovacion, error, deshabilitado, alCambiar }: Props) {
  const [momento, setMomento] = useState<Momento>('elegir')
  // Se esconde si el navegador no la permite o si ya falló de una forma que no se arregla reintentando.
  const [camaraUsable, setCamaraUsable] = useState(camaraDisponible)
  const [camaraAbierta, setCamaraAbierta] = useState(false)
  const [avisoCamara, setAvisoCamara] = useState<string | null>(null)
  const [base, setBase] = useState<HTMLCanvasElement | null>(null)
  const [rectangulo, setRectangulo] = useState<Rectangulo>(RECTANGULO_INICIAL)
  // Sin detección, el rectángulo aparece en un lugar cualquiera: hay que moverlo antes de poder grabarlo.
  const [ubicado, setUbicado] = useState(false)
  const [automatico, setAutomatico] = useState(false)
  const [tapada, setTapada] = useState<Blob | null>(null)
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [revisada, setRevisada] = useState(false)
  const [tapando, setTapando] = useState(false)
  // Cada foto nueva cancela la búsqueda anterior; lo que termine tarde se descarta.
  const foto = useRef<AbortController | null>(null)
  const busqueda = useRef<AbortController | null>(null)
  const entrada = useRef<HTMLInputElement>(null)
  const botonCamara = useRef<HTMLButtonElement>(null)
  const focoAlCerrar = useRef<'camara' | 'archivo' | null>(null)
  const focoAlElegir = useRef(false)
  const indicacion = useRef<HTMLParagraphElement>(null)
  const campo = useRef<HTMLDivElement>(null)

  useEffect(
    () => () => {
      foto.current?.abort()
      busqueda.current?.abort()
    },
    [],
  )

  useEffect(() => {
    if (!tapada) {
      setVistaPrevia(null)
      return
    }
    const url = URL.createObjectURL(tapada)
    setVistaPrevia(url)
    return () => URL.revokeObjectURL(url)
  }, [tapada])

  // Cada momento reemplaza al anterior en la pantalla: el foco pasa a su indicación, salvo que la persona ya esté
  // en otro campo (por ejemplo, escribiendo su RUT mientras se busca el número).
  useEffect(() => {
    const enfocado = document.activeElement
    const enOtroCampo = enfocado && enfocado !== document.body && !campo.current?.contains(enfocado)
    if (!enOtroCampo) indicacion.current?.focus()
  }, [momento])

  function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0] ?? null
    // Permite volver a elegir el mismo archivo.
    evento.target.value = ''
    if (elegido) void procesar(elegido)
  }

  function abrirCamara() {
    setAvisoCamara(null)
    setCamaraAbierta(true)
  }

  function capturada(fotoTomada: Blob) {
    setCamaraAbierta(false)
    void procesar(fotoTomada)
  }

  function cerrarCamara(problema?: ProblemaCamara) {
    setCamaraAbierta(false)
    focoAlCerrar.current = 'camara'
    if (problema) {
      setAvisoCamara(MENSAJES_CAMARA[problema])
      if (camaraBloqueada(problema)) {
        setCamaraUsable(false)
        // El botón de la cámara desaparece: el foco pasa a elegir una foto.
        focoAlCerrar.current = 'archivo'
      }
    }
  }

  // Mientras la cámara está abierta, el resto de la página está inactivo y no acepta el foco: se mueve recién
  // cuando ya se quitó (con Escape, React la quita después del cuadro siguiente).
  useEffect(() => {
    if (camaraAbierta || !focoAlCerrar.current) return
    ;(focoAlCerrar.current === 'camara' ? botonCamara.current : entrada.current)?.focus()
    focoAlCerrar.current = null
  }, [camaraAbierta])

  // Vuelve a ofrecer la cámara y la galería. La foto anterior se descarta.
  function cambiarDeFoto() {
    foto.current?.abort()
    busqueda.current?.abort()
    setBase(null)
    setTapada(null)
    setRevisada(false)
    setTapando(false)
    setMomento('elegir')
    alCambiar({ tipo: 'vacia' })
    focoAlElegir.current = true
  }

  // Después de «Cambiar foto», cuando ya se ven las opciones: el foco pasa a la primera.
  useEffect(() => {
    if (momento !== 'elegir' || !focoAlElegir.current) return
    focoAlElegir.current = false
    ;(botonCamara.current ?? entrada.current)?.focus()
  }, [momento])

  // Mismo camino para una foto elegida y una tomada con la cámara.
  async function procesar(elegido: Blob) {
    setAvisoCamara(null)
    foto.current?.abort()
    busqueda.current?.abort()
    const actual = new AbortController()
    foto.current = actual
    setBase(null)
    setTapada(null)
    setRevisada(false)
    setTapando(false)
    setUbicado(false)
    setAutomatico(false)
    setRectangulo(RECTANGULO_INICIAL)

    const problema = validarArchivoCedula(elegido)
    if (problema) {
      setMomento('elegir')
      alCambiar({ tipo: 'vacia' }, problema)
      return
    }

    setMomento('abriendo')
    alCambiar({ tipo: 'buscando' })
    let imagen: HTMLCanvasElement
    try {
      imagen = await prepararImagen(elegido)
    } catch {
      if (actual.signal.aborted) return
      setMomento('elegir')
      alCambiar({ tipo: 'vacia' }, ERROR_ABRIR)
      return
    }
    if (actual.signal.aborted) return
    setBase(imagen)

    let encontrado: Rectangulo | null = null
    if (DETECCION_ACTIVA) {
      setMomento('buscando')
      const control = new AbortController()
      busqueda.current = control
      encontrado = await buscarNumero(imagen, control.signal)
      if (actual.signal.aborted) return
    }
    if (encontrado) {
      setRectangulo(encontrado)
      setUbicado(true)
      setAutomatico(true)
      await tapar(imagen, encontrado, actual.signal)
    } else {
      setMomento('tapar')
      alCambiar({ tipo: 'sin_tapar' })
    }
  }

  async function tapar(imagenBase: HTMLCanvasElement, r: Rectangulo, vigente: AbortSignal) {
    setTapando(true)
    let problema: string | undefined
    try {
      const imagen = await crearImagenTapada(imagenBase, r)
      if (vigente.aborted) return
      problema = validarArchivoCedula(imagen)
      if (!problema) {
        setTapada(imagen)
        setRevisada(false)
        setMomento('revisar')
        alCambiar({ tipo: 'sin_revisar' })
      }
    } catch {
      problema = ERROR_TAPAR
    }
    if (vigente.aborted) return
    setTapando(false)
    if (problema) {
      setMomento('tapar')
      alCambiar({ tipo: 'sin_tapar' }, problema)
    }
  }

  function alTapar() {
    if (!base || !foto.current) return
    if (!ubicado) {
      alCambiar({ tipo: 'sin_tapar' }, ERROR_SIN_MOVER)
      return
    }
    void tapar(base, rectangulo, foto.current.signal)
  }

  function mover(nuevo: Rectangulo) {
    setRectangulo(nuevo)
    setUbicado(true)
    setAutomatico(false)
    if (error) alCambiar({ tipo: 'sin_tapar' })
  }

  function corregir() {
    setTapada(null)
    setRevisada(false)
    setMomento('tapar')
    alCambiar({ tipo: 'sin_tapar' })
  }

  function marcarRevisada(marcada: boolean) {
    if (!tapada) return
    setRevisada(marcada)
    alCambiar(marcada ? { tipo: 'lista', imagen: tapada } : { tipo: 'sin_revisar' })
  }

  const eligiendo = momento === 'elegir' || momento === 'abriendo'
  const describeError = error ? 'cedula-error' : undefined
  const cambiarFoto = (
    <button
      type="button"
      className="boton boton-fantasma"
      onClick={cambiarDeFoto}
      disabled={deshabilitado || tapando}
    >
      Cambiar foto
    </button>
  )

  return (
    <div ref={campo} className={`campo${error ? ' campo-con-error' : ''}`}>
      <span className="campo-etiqueta" id="cedula-etiqueta">
        {renovacion ? 'Nueva foto de tu cédula (por delante)' : 'Foto de tu cédula (por delante)'}
      </span>

      {eligiendo ? (
        <>
          <figure className="cedula-ejemplo">
            <div className="cedula-ejemplo-imagen">
              <img
                src="/carnet_prueba.png"
                width={1200}
                height={760}
                alt="Cédula de ejemplo, no real, con un recuadro sobre el número de documento."
              />
              <span className="cedula-ejemplo-marca" aria-hidden="true" />
            </div>
            <figcaption>
              Antes de enviarla taparemos el <strong>número de documento</strong> (el del recuadro). No es tu RUN: tu
              RUN, tu nombre y tu foto deben quedar a la vista.
            </figcaption>
          </figure>

          {avisoCamara && (
            <p className="cedula-aviso" role="alert">
              <Icono nombre="alerta" tamano={16} />
              {avisoCamara}
            </p>
          )}

          {camaraUsable && (
            <>
              <button
                ref={botonCamara}
                type="button"
                className="boton boton-primario cedula-camara"
                onClick={abrirCamara}
                disabled={deshabilitado || momento === 'abriendo'}
                aria-describedby="cedula-camara-ayuda"
              >
                <Icono nombre="camara" />
                Tomar la foto con la cámara
              </button>
              <p id="cedula-camara-ayuda" className="cedula-o">
                Te mostramos un marco para encuadrar la cédula. Si prefieres, elige una foto:
              </p>
            </>
          )}

          <label className="zona-archivo" htmlFor="cedula">
            <input
              ref={entrada}
              id="cedula"
              type="file"
              className="solo-lector"
              accept={TIPOS_CEDULA.join(',')}
              onChange={elegir}
              disabled={deshabilitado}
              aria-labelledby="cedula-etiqueta"
              aria-invalid={error ? true : undefined}
              aria-describedby={['cedula-ayuda', describeError].filter(Boolean).join(' ')}
            />
            <span className="zona-archivo-icono" aria-hidden="true">
              <Icono nombre="subir" tamano={26} />
            </span>
            <span className="zona-archivo-texto">
              <strong>{momento === 'abriendo' ? 'Abriendo la foto…' : 'Toca para elegir la foto'}</strong>
              <span>
                {camaraUsable ? 'Desde tu galería o tus archivos.' : 'Desde tu galería o la cámara.'} Todavía no se
                envía.
              </span>
            </span>
          </label>
          <p id="cedula-ayuda" className="campo-ayuda">
            JPG o PNG de hasta 5 MB. Que se lean tu nombre y tu RUN. No uses una captura de la cédula digital: su
            código QR también tiene tus datos.
          </p>
        </>
      ) : null}

      {camaraAbierta && <CamaraCedula alCapturar={capturada} alCerrar={cerrarCamara} />}

      {momento === 'buscando' && (
        <div className="cedula-buscando">
          <p ref={indicacion} tabIndex={-1} className="cedula-indicacion">
            <span className="girador" aria-hidden="true" />
            <span>
              <strong>Buscando el número de documento para taparlo…</strong> Puede tardar unos segundos. Tu foto no
              sale de tu celular o computador.
            </span>
          </p>
          <button
            id="cedula-a-mano"
            type="button"
            className="boton boton-fantasma"
            onClick={() => busqueda.current?.abort()}
            disabled={deshabilitado || tapando}
            aria-describedby={describeError}
          >
            Taparlo a mano
          </button>
        </div>
      )}

      {momento === 'tapar' && base && (
        <>
          <p ref={indicacion} tabIndex={-1} className="cedula-indicacion">
            <span>
              <strong>Tapa el número de documento.</strong> Arrastra el rectángulo negro sobre el número, o toca la
              foto para llevarlo ahí. Para cambiar su tamaño, arrastra el círculo de la esquina.
            </span>
          </p>
          <TaparNumero base={base} rectangulo={rectangulo} alCambiar={mover} />
          <div className="cedula-acciones">
            {cambiarFoto}
            <button
              id="cedula-tapar"
              type="button"
              className="boton boton-acento"
              onClick={alTapar}
              disabled={deshabilitado || tapando}
              aria-describedby={describeError}
            >
              {tapando ? 'Tapando…' : 'Tapar el número'}
            </button>
          </div>
        </>
      )}

      {momento === 'revisar' && (
        <>
          <p ref={indicacion} tabIndex={-1} className="cedula-indicacion">
            <span>
              <strong>
                {automatico ? 'Tapamos el número. Revisa que esté bien.' : 'Revisa la imagen que vas a enviar.'}
              </strong>{' '}
              El número de documento no se debe leer; tu nombre y tu RUN, sí. Solo se enviará esta imagen.
            </span>
          </p>
          {vistaPrevia && (
            <img
              src={vistaPrevia}
              className="cedula-revision"
              alt="Imagen de tu cédula que se enviará, con el rectángulo negro grabado"
            />
          )}
          <div className="cedula-acciones">
            {cambiarFoto}
            <button
              type="button"
              className="boton boton-fantasma"
              onClick={corregir}
              disabled={deshabilitado || tapando}
            >
              Corregir el rectángulo
            </button>
          </div>
          <label className="opcion opcion-acepta">
            <input
              id="cedula-revisada"
              type="checkbox"
              checked={revisada}
              disabled={deshabilitado}
              onChange={(e) => marcarRevisada(e.target.checked)}
              aria-invalid={error ? true : undefined}
              aria-describedby={describeError}
            />
            <span className="opcion-marca" aria-hidden="true" />
            <span>Revisé la imagen: el número de documento no se lee.</span>
          </label>
        </>
      )}

      {error && (
        <p id="cedula-error" className="campo-error" role="alert">
          <Icono nombre="alerta" tamano={16} />
          {error}
        </p>
      )}
    </div>
  )
}
