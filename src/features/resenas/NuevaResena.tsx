import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import Estrellas, { Estrella } from '../../components/Estrellas'
import Icono from '../../components/Icono'
import { useSesion } from '../../lib/auth/contexto'
import {
  alternarEtiqueta,
  conservarEtiquetas,
  etiquetasPara,
  maximoTexto,
  unirComentario,
} from '../../lib/resenas/etiquetas'
import {
  CALIFICACIONES,
  textoCalificacion,
  textoEstrellas,
  validarResena,
  type ErroresResena,
} from '../../lib/resenas/presentacion'
import { supabase, supabaseConfigurado } from '../../lib/supabase'
import { DIAS_PLAZO_RESENA } from '../../lib/solicitudes/reglas'
import { listarSolicitudes, type Solicitud } from '../solicitudes/servicioSolicitudes'
import ComentarioResena from './ComentarioResena'
import './nuevaResena.css'

type Contacto = {
  id: string
  cliente_id: string
  maestro_id: string
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeStyle: 'short', hourCycle: 'h23' })

// Errores del trigger de la migración de cambio de Ignacio (20261124000000_resena_exige_solicitud.sql).
const ERRORES_RESENA: Record<string, string> = {
  RESENA_SIN_SOLICITUD: 'La reseña tiene que ser de un servicio realizado.',
  RESENA_SOLICITUD_INVALIDA: 'No encontramos ese servicio en esta conversación.',
  RESENA_SOLO_CLIENTE: 'Solo el cliente puede publicar una reseña.',
  RESENA_SOLICITUD_NO_REALIZADA: 'Podrás dejar la reseña cuando el servicio esté marcado como realizado.',
  RESENA_FUERA_DE_PLAZO: `Pasaron más de ${DIAS_PLAZO_RESENA} días desde el servicio; ya no se puede dejar una reseña.`,
}

function mensajeErrorResena(mensaje: string): string {
  for (const [codigo, texto] of Object.entries(ERRORES_RESENA)) {
    if (mensaje.includes(codigo)) return texto
  }
  return 'No se pudo publicar la reseña. Inténtalo nuevamente.'
}

// #64: la reseña es de una solicitud de servicio realizada (?solicitud=<id>), no de la conversación.
// #60: dice a quién y qué servicio se evalúa, y no trae estrellas marcadas de antemano.
export default function NuevaResena() {
  const { contactoId } = useParams<{ contactoId: string }>()
  const [parametros] = useSearchParams()
  const solicitudId = parametros.get('solicitud')
  const ubicacion = useLocation()
  const { usuario, cargando: cargandoSesion } = useSesion()

  const [contacto, setContacto] = useState<Contacto | null>(null)
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null)
  const [nombreMaestro, setNombreMaestro] = useState<string | null>(null)
  const [calificacion, setCalificacion] = useState<number | null>(null)
  const [apuntada, setApuntada] = useState<number | null>(null)
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [comentario, setComentario] = useState('')
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [publicada, setPublicada] = useState(false)
  const [yaExiste, setYaExiste] = useState(false)
  const [errores, setErrores] = useState<ErroresResena>({})
  const [error, setError] = useState<string | null>(null)
  const tituloPublicada = useRef<HTMLHeadingElement>(null)

  // La confirmación reemplaza al formulario: el foco pasa a su título para que se anuncie.
  useEffect(() => {
    if (publicada) tituloPublicada.current?.focus()
  }, [publicada])

  useEffect(() => {
    if (cargandoSesion || !usuario || !contactoId || !supabaseConfigurado) return

    let vigente = true

    async function cargar() {
      setCargando(true)
      setError(null)
      setContacto(null)
      setSolicitud(null)
      setNombreMaestro(null)
      setYaExiste(false)

      const { data, error: errorContacto } = await supabase
        .from('contactos')
        .select('id, cliente_id, maestro_id')
        .eq('id', contactoId!)
        .maybeSingle()

      if (!vigente) return

      if (errorContacto || !data) {
        setError('No se pudo encontrar el contacto.')
        setCargando(false)
        return
      }

      const contactoActual = data as Contacto
      setContacto(contactoActual)

      if (contactoActual.cliente_id !== usuario!.id) {
        setError('Solo el cliente puede publicar una reseña.')
        setCargando(false)
        return
      }

      if (!solicitudId) {
        setError('Para dejar una reseña, abre la conversación y toca «Dejar reseña» en el servicio realizado.')
        setCargando(false)
        return
      }

      // El nombre es visible por la política perfiles_select_contraparte. Si falla, el formulario funciona igual.
      const consultaNombre = supabase.from('perfiles').select('nombre').eq('id', contactoActual.maestro_id).maybeSingle()

      let solicitudes: Solicitud[]
      try {
        const [lista, perfil] = await Promise.all([listarSolicitudes(contactoId!), consultaNombre])
        solicitudes = lista
        if (vigente) setNombreMaestro(perfil.data?.nombre?.trim() || null)
      } catch {
        if (!vigente) return
        setError('No se pudo comprobar el servicio. Inténtalo nuevamente.')
        setCargando(false)
        return
      }
      if (!vigente) return

      const actual = solicitudes.find((s) => s.id === solicitudId) ?? null
      setSolicitud(actual)

      if (!actual) {
        setError(ERRORES_RESENA.RESENA_SOLICITUD_INVALIDA)
      } else if (actual.estado !== 'realizada') {
        setError(ERRORES_RESENA.RESENA_SOLICITUD_NO_REALIZADA)
      } else if (!actual.puedeResenar) {
        // Ya tiene reseña o pasó el plazo de 30 días.
        const { data: resena } = await supabase
          .from('resenas')
          .select('id')
          .eq('solicitud_id', actual.id)
          .maybeSingle()
        if (!vigente) return
        if (resena) setYaExiste(true)
        else setError(ERRORES_RESENA.RESENA_FUERA_DE_PLAZO)
      }

      setCargando(false)
    }

    void cargar()

    return () => {
      vigente = false
    }
  }, [contactoId, solicitudId, usuario, cargandoSesion])

  async function publicar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (!contacto || !solicitud || !usuario || enviando || yaExiste) return
    if (contacto.cliente_id !== usuario.id || !solicitud.puedeResenar) return

    const nuevosErrores = validarResena(calificacion, comentario, maximoTexto(etiquetas))
    setErrores(nuevosErrores)
    setError(null)
    if (nuevosErrores.calificacion || nuevosErrores.comentario) {
      document.getElementById(nuevosErrores.calificacion ? 'calificacion-1' : 'resena-comentario')?.focus()
      return
    }

    setEnviando(true)

    const { error: errorInsertar } = await supabase
      .from('resenas')
      .insert({
        contacto_id: contacto.id,
        solicitud_id: solicitud.id,
        calificacion,
        comentario: unirComentario(etiquetas, comentario),
      })

    if (errorInsertar) {
      if (errorInsertar.code === '23505') {
        setYaExiste(true)
      } else {
        setError(mensajeErrorResena(errorInsertar.message))
      }
    } else {
      setPublicada(true)
    }

    setEnviando(false)
  }

  if (cargandoSesion) {
    return <p>Cargando sesión…</p>
  }

  if (!usuario) {
    // Con los parámetros: sin ?solicitud= no se sabría qué servicio evalúa al volver de ingresar.
    return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname + ubicacion.search }} />
  }

  if (!contactoId) {
    return <p>No se especificó un contacto válido.</p>
  }

  if (!supabaseConfigurado) {
    return <p>Falta configurar la conexión con Supabase.</p>
  }

  const puedeEscribir =
    contacto !== null && contacto.cliente_id === usuario.id && solicitud?.puedeResenar === true && !yaExiste
  const volver = `/contactos/${contactoId}`

  if (publicada && calificacion !== null) {
    return (
      <section className="resena-pagina">
        <div className="resena-tarjeta confirmacion">
          <span className="confirmacion-icono">
            <Icono nombre="estrella" tamano={34} />
          </span>
          <h1 ref={tituloPublicada} tabIndex={-1}>
            ¡Gracias! Publicamos tu reseña
          </h1>
          <p className="texto-suave">Ayudará a otras personas a elegir a {nombreMaestro ?? 'este maestro'}.</p>
          <div className="resena-publicada">
            <Estrellas valor={calificacion} tamano={24} />
            <span className="solo-lector">Le diste {textoEstrellas(calificacion)} de 5</span>
            <ComentarioResena comentario={unirComentario(etiquetas, comentario)} />
          </div>
          <div className="resena-acciones">
            <Link className="boton boton-primario" to={volver}>
              Volver a la conversación
            </Link>
            {contacto && (
              <Link className="boton boton-fantasma" to={`/maestros/${contacto.maestro_id}`}>
                Ver su perfil
              </Link>
            )}
          </div>
        </div>
      </section>
    )
  }

  // Con el mouse encima se ve cómo quedaría; al quitarlo vuelve lo elegido.
  const pintadas = apuntada ?? calificacion ?? 0
  // Las frases dependen de lo elegido, no del mouse: así no cambian de lugar al pasar por las estrellas.
  const sugerencias = etiquetasPara(calificacion)
  const maximo = maximoTexto(etiquetas)

  return (
    <section className="resena-pagina">
      <h1>{nombreMaestro ? `Evalúa a ${nombreMaestro}` : 'Evalúa el servicio'}</h1>

      <div className="resena-tarjeta">
        {cargando ? (
          <p role="status">Cargando el servicio…</p>
        ) : (
          <>
            {solicitud && (
              <div className="resena-servicio">
                <p>
                  Servicio: <strong>{solicitud.descripcion}</strong>
                </p>
                <time dateTime={solicitud.fechaAcordada}>
                  {FORMATO_FECHA.format(new Date(solicitud.fechaAcordada))}
                </time>
              </div>
            )}

            {yaExiste && (
              <p className="aviso aviso-info" role="status">
                Ya dejaste una reseña para este servicio. ¡Gracias!
              </p>
            )}

            {puedeEscribir && (
              <form className="resena-formulario" onSubmit={(evento) => void publicar(evento)} noValidate>
                <fieldset
                  className="resena-calificacion"
                  disabled={enviando}
                  aria-describedby={errores.calificacion ? 'calificacion-error' : undefined}
                >
                  <legend>¿Cómo fue el servicio?</legend>
                  <div className="resena-opciones" onMouseLeave={() => setApuntada(null)}>
                    {CALIFICACIONES.map(({ valor, texto }) => (
                      <label key={valor} className="resena-opcion" onMouseEnter={() => setApuntada(valor)}>
                        <input
                          id={`calificacion-${valor}`}
                          type="radio"
                          name="calificacion"
                          value={valor}
                          checked={calificacion === valor}
                          onChange={() => {
                            setCalificacion(valor)
                            setEtiquetas((e) => conservarEtiquetas(e, valor))
                            setApuntada(null)
                            setErrores((e) => ({ ...e, calificacion: undefined }))
                          }}
                          required
                        />
                        <Estrella llena={valor <= pintadas} tamano={40} />
                        <span className="solo-lector">
                          {textoEstrellas(valor)}: {texto}
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="resena-elegida" aria-hidden="true">
                    {pintadas > 0
                      ? `${textoEstrellas(pintadas)}: ${textoCalificacion(pintadas)}`
                      : 'Toca una estrella'}
                  </p>
                  {errores.calificacion && (
                    <p id="calificacion-error" className="campo-error" role="alert">
                      <Icono nombre="alerta" tamano={16} />
                      {errores.calificacion}
                    </p>
                  )}
                </fieldset>

                {sugerencias && (
                  <fieldset className="resena-sugerencias" disabled={enviando}>
                    <legend>
                      {sugerencias.pregunta}{' '}
                      <span className="campo-opcional">(opcional, puedes marcar varias)</span>
                    </legend>
                    <div className="resena-sugerencias-lista">
                      {sugerencias.etiquetas.map((etiqueta) => (
                        <label key={etiqueta} className="resena-sugerencia">
                          <input
                            type="checkbox"
                            checked={etiquetas.includes(etiqueta)}
                            onChange={() => {
                              setEtiquetas((e) => alternarEtiqueta(e, etiqueta))
                              setErrores((e) => ({ ...e, comentario: undefined }))
                            }}
                          />
                          {etiqueta}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <div className={`campo${errores.comentario ? ' campo-con-error' : ''}`}>
                  <label htmlFor="resena-comentario">
                    ¿Quieres contarnos algo más? <span className="campo-opcional">(opcional)</span>
                  </label>
                  <textarea
                    id="resena-comentario"
                    value={comentario}
                    onChange={(evento) => {
                      setComentario(evento.target.value)
                      setErrores((e) => ({ ...e, comentario: undefined }))
                    }}
                    maxLength={maximo}
                    rows={4}
                    disabled={enviando}
                    placeholder="Por ejemplo: cómo quedó el trabajo o si lo recomendarías."
                    aria-invalid={errores.comentario ? true : undefined}
                    aria-describedby={['resena-ayuda', errores.comentario && 'comentario-error'].filter(Boolean).join(' ')}
                  />
                  <p id="resena-ayuda" className="campo-ayuda">
                    Tu reseña será pública, sin tu nombre. No escribas teléfonos, direcciones ni otros datos personales.
                  </p>
                  <p
                    className={`campo-ayuda campo-contador${comentario.trim().length > maximo ? ' campo-contador-excedido' : ''}`}
                  >
                    <span aria-hidden="true">
                      {comentario.length}/{maximo}
                    </span>
                    <span className="solo-lector">
                      {comentario.length} de {maximo} caracteres
                    </span>
                  </p>
                  {errores.comentario && (
                    <p id="comentario-error" className="campo-error" role="alert">
                      <Icono nombre="alerta" tamano={16} />
                      {errores.comentario}
                    </p>
                  )}
                </div>

                {error && <MensajeError texto={error} />}

                <div className="resena-acciones">
                  <button className="boton boton-primario" type="submit" disabled={enviando} aria-busy={enviando}>
                    {enviando && <span className="girador" aria-hidden="true" />}
                    {enviando ? 'Publicando…' : 'Publicar reseña'}
                  </button>
                  <Link className="boton boton-fantasma" to={volver}>
                    Ahora no
                  </Link>
                </div>
              </form>
            )}

            {!puedeEscribir && (
              <>
                {error && <MensajeError texto={error} />}
                <Link className="boton boton-fantasma" to={volver}>
                  Volver a la conversación
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function MensajeError({ texto }: { texto: string }) {
  return (
    <p className="alerta-error" role="alert">
      <Icono nombre="alerta" tamano={18} />
      {texto}
    </p>
  )
}
