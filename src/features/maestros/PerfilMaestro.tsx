import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Estrellas from '../../components/Estrellas'
import Icono from '../../components/Icono'
import SellosConfianza from '../../components/SellosConfianza'
import { useSesion } from '../../lib/auth/contexto'
import { iniciales } from '../../lib/busqueda/resultados'
import { nombreDeRelacion, nombrePublico, type Relacion } from '../../lib/maestros/perfilPublico'
import { sellosDeMaestro } from '../../lib/maestros/sellos'
import {
  distribucionEstrellas,
  nombresDeComunas,
  textoEstrellas,
  textoExperiencia,
} from '../../lib/resenas/presentacion'
import { supabase, supabaseConfigurado } from '../../lib/supabase'
import { crearOReutilizarContacto } from '../contacto/servicioContactos'
import DenunciarResena from '../denuncias/DenunciarResena'
import { misDenuncias, type EstadoDenuncia } from '../denuncias/servicioDenuncias'
import ComentarioResena from '../resenas/ComentarioResena'
import { obtenerReputacionMaestro, type ReputacionMaestro } from '../resenas/servicioReputacion'
import './perfilMaestro.css'

type MaestroPublico = {
  id: string
  descripcion: string | null
  anios_experiencia: number | null
  disponible: boolean
  certificado_ok: boolean
  nivel_reputacion: boolean
  perfiles: Relacion
  oficios: Relacion
  coberturas: { comuna_id: number }[] | null
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' })

// «4,6» y «12 reseñas». Cuando esté `formatearPromedio` de Pedro (#69), estos textos salen de ahí.
const FORMATO_PROMEDIO = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const textoCantidad = (n: number) => `${n} ${n === 1 ? 'reseña' : 'reseñas'}`

// Perfil público (#60). La reputación se muestra como promedio real y cantidad de reseñas; el puntaje suavizado de
// CI-2 nunca se muestra: solo sirve para ordenar la búsqueda (PLAN_FINAL §3.1).
export default function PerfilMaestro() {
  const { maestroId } = useParams<{ maestroId: string }>()

  const [maestro, setMaestro] = useState<MaestroPublico | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reputacion, setReputacion] = useState<ReputacionMaestro | null>(null)
  const [cargandoResenas, setCargandoResenas] = useState(true)
  const [errorResenas, setErrorResenas] = useState<string | null>(null)
  const { usuario, rol } = useSesion()
  const navigate = useNavigate()
  const location = useLocation()
  const [contactando, setContactando] = useState(false)
  const [errorContacto, setErrorContacto] = useState<string | null>(null)

  // RF-4 desde el perfil (D-01): misma regla que la lista de resultados. Sin sesión lleva a ingresar y vuelve aquí;
  // solo los clientes pueden iniciar un contacto.
  async function contactar() {
    if (!maestroId) return
    if (!usuario) {
      navigate('/ingresar', { state: { desde: location.pathname } })
      return
    }
    if (rol !== 'cliente') {
      setErrorContacto('Solo las cuentas de cliente pueden contactar a un maestro.')
      return
    }
    setContactando(true)
    setErrorContacto(null)
    try {
      const contactoId = await crearOReutilizarContacto(maestroId)
      navigate(`/contactos/${contactoId}`)
    } catch (e) {
      setErrorContacto(e instanceof Error ? e.message : 'No fue posible contactar al maestro.')
      setContactando(false)
    }
  }

  useEffect(() => {
    if (!maestroId || !supabaseConfigurado) return

    let vigente = true

    async function cargarMaestro() {
      setCargando(true)
      setError(null)
      setMaestro(null)

      const { data, error: errorConsulta } = await supabase
        .from('maestros')
        .select(`
          id,
          descripcion,
          anios_experiencia,
          disponible,
          certificado_ok,
          nivel_reputacion,
          perfiles(nombre),
          oficios(nombre),
          coberturas(comuna_id)
        `)
        .eq('id', maestroId!)
        .eq('estado_identidad', 'verificada')
        .maybeSingle()

      if (!vigente) return

      if (errorConsulta) {
        setError('No se pudo cargar el perfil del maestro.')
      } else if (!data) {
        setError('No se encontró un maestro verificado con ese identificador.')
      } else {
        setMaestro(data as MaestroPublico)
      }

      setCargando(false)
    }

    async function cargarReputacion() {
      setCargandoResenas(true)
      setErrorResenas(null)
      setReputacion(null)

      try {
        const datos = await obtenerReputacionMaestro(maestroId!)
        if (vigente) setReputacion(datos)
      } catch {
        if (vigente) setErrorResenas('No se pudieron cargar las reseñas.')
      } finally {
        if (vigente) setCargandoResenas(false)
      }
    }

    void cargarMaestro()
    void cargarReputacion()

    return () => {
      vigente = false
    }
  }, [maestroId])

  if (!maestroId) {
    return <p>No se especificó un maestro válido.</p>
  }

  if (!supabaseConfigurado) {
    return <p>Falta configurar la conexión con Supabase.</p>
  }

  const nombre = maestro && (nombrePublico(nombreDeRelacion(maestro.perfiles)) ?? 'Maestro verificado')
  // Solo el maestro dueño del perfil puede denunciar sus reseñas (#66); la base lo vuelve a comprobar.
  const esDueno = rol === 'maestro' && usuario?.id === maestroId
  const comunas = nombresDeComunas((maestro?.coberturas ?? []).map((c) => c.comuna_id))

  return (
    <section className="perfil-maestro">
      <Link to="/" className="perfil-volver">
        Volver a la búsqueda
      </Link>

      {cargando && <p role="status">Cargando perfil del maestro…</p>}

      {error && (
        <p className="alerta-error" role="alert">
          <Icono nombre="alerta" tamano={18} />
          {error}
        </p>
      )}

      {!cargando && maestro && nombre && (
        <>
          <header className="perfil-tarjeta perfil-encabezado">
            <span className="perfil-avatar" aria-hidden="true">
              {iniciales(nombre)}
            </span>
            <div className="perfil-identidad">
              <h1>{nombre}</h1>
              <p className="perfil-oficio">{nombreDeRelacion(maestro.oficios) ?? 'Oficio no disponible'}</p>
              {reputacion && <ResumenReputacion reputacion={reputacion} />}
            </div>

            {rol !== 'maestro' && rol !== 'admin' && (
              <div className="perfil-contactar">
                <button
                  type="button"
                  className="boton boton-primario"
                  onClick={() => void contactar()}
                  disabled={contactando || !maestro.disponible}
                  aria-busy={contactando}
                >
                  <Icono nombre="chat" tamano={18} />
                  {contactando ? 'Contactando…' : 'Contactar'}
                </button>
                {!maestro.disponible && <p className="texto-suave">Este maestro no tiene cupo por ahora.</p>}
                {errorContacto && (
                  <p className="alerta-error" role="alert">
                    <Icono nombre="alerta" tamano={18} />
                    {errorContacto}
                  </p>
                )}
              </div>
            )}

            <SellosConfianza
              className="perfil-sellos"
              sellos={sellosDeMaestro({
                certificado: maestro.certificado_ok,
                reputacion: maestro.nivel_reputacion,
                disponible: maestro.disponible,
              })}
            />
          </header>

          <section className="perfil-tarjeta" aria-labelledby="perfil-sobre">
            <h2 id="perfil-sobre">Sobre su trabajo</h2>
            <p className="perfil-descripcion">
              {maestro.descripcion || 'Todavía no agrega una descripción de su trabajo.'}
            </p>
            <dl className="perfil-datos">
              <div>
                <dt>
                  <Icono nombre="reloj" tamano={18} />
                  Experiencia
                </dt>
                <dd>{textoExperiencia(maestro.anios_experiencia)}</dd>
              </div>
              <div>
                <dt>
                  <Icono nombre="usuarioVerificado" tamano={18} />
                  Disponibilidad
                </dt>
                <dd>{maestro.disponible ? 'Acepta trabajos nuevos' : 'Sin cupo por ahora'}</dd>
              </div>
              <div>
                <dt>
                  <Icono nombre="ubicacion" tamano={18} />
                  Comunas donde trabaja
                </dt>
                <dd>
                  {comunas.length === 0 ? (
                    'No indicadas'
                  ) : (
                    <ul className="perfil-comunas">
                      {comunas.map((comuna) => (
                        <li key={comuna}>{comuna}</li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="perfil-tarjeta" aria-labelledby="perfil-resenas">
            <h2 id="perfil-resenas" tabIndex={-1}>
              Reseñas de clientes
            </h2>

            {cargandoResenas && <p role="status">Cargando reseñas…</p>}

            {errorResenas && (
              <p className="alerta-error" role="alert">
                <Icono nombre="alerta" tamano={18} />
                {errorResenas}
              </p>
            )}

            {reputacion && <Resenas reputacion={reputacion} esDueno={esDueno} />}
          </section>
        </>
      )}
    </section>
  )
}

/** «★ 4,6 · 12 reseñas» junto al nombre; lleva a las reseñas. */
function ResumenReputacion({ reputacion }: { reputacion: ReputacionMaestro }) {
  const { cantidadResenas, promedioBruto: promedio } = reputacion
  if (cantidadResenas === 0 || promedio === null) {
    return <p className="perfil-resumen">Sin reseñas todavía</p>
  }
  return (
    <p className="perfil-resumen">
      <a href="#perfil-resenas">
        <Estrellas valor={1} tamano={18} />
        <span>
          <strong>{FORMATO_PROMEDIO.format(promedio)}</strong>
          <span className="solo-lector"> de 5 estrellas</span> · {textoCantidad(cantidadResenas)}
        </span>
      </a>
    </p>
  )
}

function Resenas({ reputacion, esDueno }: { reputacion: ReputacionMaestro; esDueno: boolean }) {
  const { cantidadResenas, promedioBruto: promedio, resenas } = reputacion
  // Reseñas que el dueño ya denunció. Si no se pueden leer, igual se muestra «Denunciar»: la base evita duplicados.
  const [denuncias, setDenuncias] = useState<Map<string, EstadoDenuncia>>(new Map())

  useEffect(() => {
    if (!esDueno) return
    let vigente = true
    misDenuncias()
      .then((estados) => vigente && setDenuncias(estados))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [esDueno])

  if (cantidadResenas === 0 || promedio === null) {
    return <p className="texto-suave">Este maestro todavía no tiene reseñas.</p>
  }

  return (
    <>
      <div className="perfil-reputacion">
        <div className="perfil-promedio">
          <p className="perfil-promedio-valor">
            {FORMATO_PROMEDIO.format(promedio)}
            <span className="solo-lector"> de 5 estrellas</span>
          </p>
          <Estrellas valor={promedio} tamano={22} />
          <p className="texto-suave">{textoCantidad(cantidadResenas)}</p>
        </div>

        <ul className="perfil-distribucion" aria-label="Cantidad de reseñas por estrellas">
          {distribucionEstrellas(resenas.map((r) => r.calificacion)).map((fila) => (
            <li key={fila.estrellas}>
              <span className="solo-lector">
                {textoEstrellas(fila.estrellas)}: {textoCantidad(fila.cantidad)}
              </span>
              <span aria-hidden="true">{fila.estrellas} ★</span>
              <span className="perfil-barra" aria-hidden="true">
                <span style={{ width: `${fila.porcentaje}%` }} />
              </span>
              <span className="perfil-barra-cantidad" aria-hidden="true">
                {fila.cantidad}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {esDueno && (
        <p className="aviso aviso-info perfil-aviso-denuncias">
          Este es tu perfil. Si una reseña es ofensiva, falsa o publica datos personales, puedes denunciarla para que
          el equipo la revise.
        </p>
      )}

      <ul className="perfil-resenas-lista">
        {resenas.map((resena) => (
          <li key={resena.id}>
            <div className="perfil-resena-cabecera">
              <Estrellas valor={resena.calificacion} />
              <span className="solo-lector">{textoEstrellas(resena.calificacion)} de 5</span>
              <time dateTime={resena.creada_en}>{FORMATO_FECHA.format(new Date(resena.creada_en))}</time>
            </div>
            {resena.comentario ? (
              <ComentarioResena comentario={resena.comentario} />
            ) : (
              <p className="texto-suave">Sin comentario.</p>
            )}
            {esDueno && (
              <DenunciarResena
                resenaId={resena.id}
                estado={denuncias.get(resena.id)}
                alDenunciar={() => setDenuncias((actuales) => new Map(actuales).set(resena.id, 'pendiente'))}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
