import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import {
  centrarRectangulo,
  moverRectangulo,
  redimensionarRectangulo,
  type Rectangulo,
} from '../../lib/maestros/tapado'

type Props = {
  /** Foto ya dibujada en su tamaño final (ver `prepararImagen`). */
  base: HTMLCanvasElement
  rectangulo: Rectangulo
  alCambiar: (rectangulo: Rectangulo) => void
}

type Arrastre = { modo: 'mover' | 'tamano'; x: number; y: number; inicio: Rectangulo }

const PASO = 0.02

const MOVER = [
  { texto: 'Izquierda', dx: -PASO, dy: 0 },
  { texto: 'Derecha', dx: PASO, dy: 0 },
  { texto: 'Arriba', dx: 0, dy: -PASO },
  { texto: 'Abajo', dx: 0, dy: PASO },
]

const TAMANO = [
  { texto: 'Más ancho', dAncho: PASO, dAlto: 0 },
  { texto: 'Más angosto', dAncho: -PASO, dAlto: 0 },
  { texto: 'Más alto', dAncho: 0, dAlto: PASO },
  { texto: 'Más bajo', dAncho: 0, dAlto: -PASO },
]

// Foto con el rectángulo negro encima. Se arrastra, se agranda desde la esquina o se lleva a un punto tocando la
// foto; los botones hacen lo mismo sin arrastrar (teclado, lector de pantalla o poca precisión al tocar).
export default function TaparNumero({ base, rectangulo, alCambiar }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const arrastre = useRef<Arrastre | null>(null)
  const [arrastrando, setArrastrando] = useState(false)

  useEffect(() => {
    const canvas = lienzo.current
    if (!canvas) return
    canvas.width = base.width
    canvas.height = base.height
    canvas.getContext('2d')?.drawImage(base, 0, 0)
  }, [base])

  function empezar(evento: PointerEvent<HTMLElement>, modo: Arrastre['modo']) {
    if (evento.button !== 0) return
    evento.stopPropagation()
    evento.currentTarget.setPointerCapture(evento.pointerId)
    arrastre.current = { modo, x: evento.clientX, y: evento.clientY, inicio: rectangulo }
    setArrastrando(true)
  }

  function arrastrar(evento: PointerEvent<HTMLElement>) {
    const a = arrastre.current
    const caja = lienzo.current?.getBoundingClientRect()
    if (!a || !caja) return
    evento.stopPropagation()
    const dx = (evento.clientX - a.x) / caja.width
    const dy = (evento.clientY - a.y) / caja.height
    alCambiar(a.modo === 'mover' ? moverRectangulo(a.inicio, dx, dy) : redimensionarRectangulo(a.inicio, dx, dy))
  }

  function soltar() {
    arrastre.current = null
    setArrastrando(false)
  }

  function tocarFoto(evento: MouseEvent<HTMLCanvasElement>) {
    const caja = evento.currentTarget.getBoundingClientRect()
    alCambiar(
      centrarRectangulo(
        rectangulo,
        (evento.clientX - caja.left) / caja.width,
        (evento.clientY - caja.top) / caja.height,
      ),
    )
  }

  const eventos = (modo: Arrastre['modo']) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => empezar(e, modo),
    onPointerMove: arrastrar,
    onPointerUp: soltar,
    onPointerCancel: soltar,
    onLostPointerCapture: soltar,
  })

  return (
    <>
      <div className="tapar-foto">
        <canvas ref={lienzo} role="img" aria-label="Tu foto de la cédula" onClick={tocarFoto} />
        <div
          className={`tapar-rectangulo${arrastrando ? ' tapar-rectangulo-activo' : ''}`}
          aria-hidden="true"
          style={{
            left: `${rectangulo.x * 100}%`,
            top: `${rectangulo.y * 100}%`,
            width: `${rectangulo.ancho * 100}%`,
            height: `${rectangulo.alto * 100}%`,
          }}
          {...eventos('mover')}
        >
          <span className="tapar-esquina" {...eventos('tamano')} />
        </div>
      </div>

      <details className="tapar-botones">
        <summary>Ajustar con botones</summary>
        <div role="group" aria-label="Mover el rectángulo">
          {MOVER.map((b) => (
            <button
              key={b.texto}
              type="button"
              className="boton boton-fantasma"
              onClick={() => alCambiar(moverRectangulo(rectangulo, b.dx, b.dy))}
            >
              {b.texto}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Cambiar el tamaño del rectángulo">
          {TAMANO.map((b) => (
            <button
              key={b.texto}
              type="button"
              className="boton boton-fantasma"
              onClick={() => alCambiar(redimensionarRectangulo(rectangulo, b.dAncho, b.dAlto))}
            >
              {b.texto}
            </button>
          ))}
        </div>
      </details>
    </>
  )
}
