import './estrellas.css'

const TRAZO = 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z'

export function Estrella({ llena, tamano }: { llena: boolean; tamano: number }) {
  return (
    <svg
      className={`estrella${llena ? ' estrella-llena' : ''}`}
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRAZO} />
    </svg>
  )
}

/**
 * Cinco estrellas dibujadas; con decimales, la última se llena en parte (4,6 → 4 estrellas y un 60 %). Son
 * decorativas: el valor siempre va también como texto, visible o solo para el lector de pantalla.
 */
export default function Estrellas({ valor, tamano = 18 }: { valor: number; tamano?: number }) {
  return (
    <span className="estrellas" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="estrellas-una">
          <Estrella llena={false} tamano={tamano} />
          <span className="estrellas-relleno" style={{ width: `${Math.min(Math.max(valor - i, 0), 1) * 100}%` }}>
            <Estrella llena tamano={tamano} />
          </span>
        </span>
      ))}
    </span>
  )
}
