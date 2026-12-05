import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import Icono from '../../components/Icono'
import { avisoDenuncia, validarDenuncia, type ErroresDenuncia } from '../../lib/denuncias/presentacion'
import {
  denunciarResena,
  MAX_DETALLE_DENUNCIA,
  MOTIVOS_DENUNCIA,
  traducirErrorDenuncia,
  type EstadoDenuncia,
  type MotivoDenuncia,
} from './servicioDenuncias'
import './denuncias.css'

type Props = {
  resenaId: string
  /** Si el maestro ya la denunció: en vez del botón se muestra en qué va. */
  estado?: EstadoDenuncia
  /** La denuncia quedó registrada (o ya existía). */
  alDenunciar: () => void
}

const YA_DENUNCIADA = traducirErrorDenuncia('YA_DENUNCIADA')

// RF-12 (#66): el maestro denuncia una reseña desde su propio perfil. El formulario se abre debajo de la reseña.
// La base comprueba que sea el maestro reseñado y que no la haya denunciado antes.
export default function DenunciarResena({ resenaId, estado, alDenunciar }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null)
  const [detalle, setDetalle] = useState('')
  const [errores, setErrores] = useState<ErroresDenuncia>({})
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  // Solo después de enviar en esta visita: así el aviso se anuncia y recibe el foco.
  const [recienEnviada, setRecienEnviada] = useState(false)
  const boton = useRef<HTMLButtonElement>(null)
  const titulo = useRef<HTMLParagraphElement>(null)
  const aviso = useRef<HTMLParagraphElement>(null)
  // Al cancelar, el foco vuelve al botón (cuando ya está en pantalla).
  const volverAlBoton = useRef(false)
  const id = useId()

  useEffect(() => {
    if (abierto) titulo.current?.focus()
    else if (volverAlBoton.current) {
      volverAlBoton.current = false
      boton.current?.focus()
    }
  }, [abierto])

  useEffect(() => {
    if (recienEnviada && estado) aviso.current?.focus()
  }, [recienEnviada, estado])

  if (estado) {
    return (
      <p
        ref={aviso}
        className={`denuncia-aviso denuncia-aviso-${estado}`}
        tabIndex={recienEnviada ? -1 : undefined}
        role={recienEnviada ? 'status' : undefined}
      >
        <Icono nombre="escudo" tamano={16} />
        {avisoDenuncia(estado)}
      </p>
    )
  }

  function cerrar() {
    setAbierto(false)
    setMotivo(null)
    setDetalle('')
    setErrores({})
    setErrorEnvio(null)
    volverAlBoton.current = true
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const encontrados = validarDenuncia(motivo, detalle, MAX_DETALLE_DENUNCIA)
    setErrores(encontrados)
    setErrorEnvio(null)
    if (encontrados.motivo || encontrados.detalle || !motivo) {
      document.getElementById(encontrados.motivo ? `${id}-motivos` : `${id}-detalle`)?.focus()
      return
    }
    setEnviando(true)
    try {
      await denunciarResena(resenaId, motivo, detalle)
      setRecienEnviada(true)
      alDenunciar()
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : traducirErrorDenuncia('')
      // Ya estaba denunciada (por ejemplo, desde otra pestaña): se muestra igual que una recién enviada.
      if (mensaje === YA_DENUNCIADA) {
        setRecienEnviada(true)
        alDenunciar()
      } else {
        setErrorEnvio(mensaje)
        setEnviando(false)
      }
    }
  }

  if (!abierto) {
    return (
      <button
        ref={boton}
        type="button"
        className="boton-enlace denuncia-abrir"
        onClick={() => setAbierto(true)}
      >
        Denunciar esta reseña
      </button>
    )
  }

  const largo = detalle.trim().length
  return (
    <form className="denuncia-formulario" onSubmit={(e) => void enviar(e)} noValidate aria-labelledby={`${id}-titulo`}>
      <p id={`${id}-titulo`} ref={titulo} tabIndex={-1} className="denuncia-titulo">
        Denunciar esta reseña
      </p>
      <p className="denuncia-ayuda">
        El equipo de MasterPlace la revisará. Si corresponde, la reseña se oculta y deja de contar en tu promedio. El
        cliente no ve tu denuncia.
      </p>

      <fieldset
        id={`${id}-motivos`}
        tabIndex={-1}
        className={`grupo${errores.motivo ? ' campo-con-error' : ''}`}
        aria-describedby={errores.motivo ? `${id}-error-motivo` : undefined}
      >
        <legend>¿Por qué la denuncias?</legend>
        <div className="opciones-lista">
          {MOTIVOS_DENUNCIA.map((m) => (
            <label key={m.valor} className="opcion">
              <input
                type="radio"
                name={`${id}-motivo`}
                value={m.valor}
                checked={motivo === m.valor}
                onChange={() => {
                  setMotivo(m.valor)
                  setErrores((actuales) => ({ ...actuales, motivo: undefined }))
                }}
              />
              <span className="opcion-marca opcion-marca-radio" aria-hidden="true" />
              <span>{m.texto}</span>
            </label>
          ))}
        </div>
        {errores.motivo && (
          <p id={`${id}-error-motivo`} className="campo-error">
            <Icono nombre="alerta" tamano={16} />
            {errores.motivo}
          </p>
        )}
      </fieldset>

      <div className={`campo${errores.detalle ? ' campo-con-error' : ''}`}>
        <label htmlFor={`${id}-detalle`} className="campo-etiqueta">
          Cuéntale al equipo qué pasó <span className="campo-opcional">(opcional)</span>
        </label>
        <textarea
          id={`${id}-detalle`}
          rows={3}
          value={detalle}
          onChange={(e) => {
            setDetalle(e.target.value)
            if (errores.detalle) setErrores((actuales) => ({ ...actuales, detalle: undefined }))
          }}
          aria-invalid={errores.detalle ? true : undefined}
          aria-describedby={[`${id}-contador`, errores.detalle && `${id}-error-detalle`].filter(Boolean).join(' ')}
        />
        <p
          id={`${id}-contador`}
          className={`campo-ayuda campo-contador${largo > MAX_DETALLE_DENUNCIA ? ' campo-contador-excedido' : ''}`}
        >
          {largo} de {MAX_DETALLE_DENUNCIA} caracteres
        </p>
        {errores.detalle && (
          <p id={`${id}-error-detalle`} className="campo-error">
            <Icono nombre="alerta" tamano={16} />
            {errores.detalle}
          </p>
        )}
      </div>

      {errorEnvio && (
        <p className="alerta-error" role="alert">
          <Icono nombre="alerta" tamano={18} />
          {errorEnvio}
        </p>
      )}

      <div className="denuncia-botones">
        <button type="submit" className="boton boton-primario" disabled={enviando} aria-busy={enviando}>
          {enviando ? 'Enviando…' : 'Enviar denuncia'}
        </button>
        <button type="button" className="boton boton-fantasma" onClick={cerrar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
