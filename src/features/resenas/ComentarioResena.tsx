import { separarComentario } from '../../lib/resenas/etiquetas'
import './comentarioResena.css'

/** Comentario de una reseña: las frases marcadas se ven como etiquetas y lo escrito, como texto. */
export default function ComentarioResena({ comentario }: { comentario: string | null }) {
  const { etiquetas, texto } = separarComentario(comentario)
  return (
    <>
      {etiquetas.length > 0 && (
        <ul className="resena-etiquetas" aria-label="Lo que destacó el cliente">
          {etiquetas.map((etiqueta) => (
            <li key={etiqueta}>{etiqueta}</li>
          ))}
        </ul>
      )}
      {texto && <p className="resena-texto">{texto}</p>}
    </>
  )
}
