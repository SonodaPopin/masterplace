import { esComunaPiloto } from '../catalogos/comunas'
import type { ErroresFormulario } from '../auth/validacion'

// Validación del registro de maestro (RF-1), pasos 2 y 3. Funciones puras para probarlas sin Supabase.

export type DatosPerfilMaestro = {
  oficioId: string
  aniosExperiencia: string
  descripcion: string
  coberturas: number[]
}

// Mismos límites que los check de la tabla maestros.
export const LARGO_MAXIMO_DESCRIPCION = 600
export const ANIOS_MAXIMOS = 70

export function validarPerfilMaestro(d: DatosPerfilMaestro): ErroresFormulario<DatosPerfilMaestro> {
  const errores: ErroresFormulario<DatosPerfilMaestro> = {}

  if (!d.oficioId) errores.oficioId = 'Elige tu oficio.'

  const anios = d.aniosExperiencia.trim()
  if (anios) {
    const n = Number(anios)
    if (!Number.isInteger(n) || n < 0 || n > ANIOS_MAXIMOS)
      errores.aniosExperiencia = `Escribe un número entero entre 0 y ${ANIOS_MAXIMOS}.`
  }

  if (d.descripcion.trim().length > LARGO_MAXIMO_DESCRIPCION)
    errores.descripcion = `La descripción no puede superar ${LARGO_MAXIMO_DESCRIPCION} caracteres.`

  if (d.coberturas.length === 0) errores.coberturas = 'Marca al menos una comuna donde trabajas.'
  else if (!d.coberturas.every(esComunaPiloto)) errores.coberturas = 'Hay una comuna que no está en el piloto.'

  return errores
}

// Tipos que se pueden elegir. Sin PDF: no se puede tapar en el navegador (#63). El bucket «cedulas» todavía lo
// acepta (migración de políticas de Ignacio); el tamaño máximo es el mismo en los dos lados.
export const TIPOS_CEDULA = ['image/jpeg', 'image/png'] as const
export const TAMANO_MAXIMO_CEDULA = 5 * 1024 * 1024

export function validarArchivoCedula(archivo: { size: number; type: string } | null): string | undefined {
  if (!archivo) return 'Elige la foto de tu cédula.'
  if (!(TIPOS_CEDULA as readonly string[]).includes(archivo.type))
    return 'El archivo debe ser una imagen JPG o PNG.'
  if (archivo.size > TAMANO_MAXIMO_CEDULA) return 'El archivo pesa más de 5 MB. Prueba con una foto más liviana.'
  return undefined
}

/** En qué va la cédula en el formulario. Solo «lista» se puede enviar, y su imagen ya tiene el número tapado. */
export type EstadoCedula =
  | { tipo: 'vacia' | 'buscando' | 'sin_tapar' | 'sin_revisar' }
  | { tipo: 'lista'; imagen: Blob }

const FALTA_EN_CEDULA: Record<Exclude<EstadoCedula['tipo'], 'lista'>, { error: string; campo: string }> = {
  vacia: { error: 'Elige la foto de tu cédula.', campo: 'cedula' },
  buscando: { error: 'Espera a que busquemos el número de documento, o tápalo a mano.', campo: 'cedula-a-mano' },
  sin_tapar: { error: 'Tapa el número de documento antes de enviar.', campo: 'cedula-tapar' },
  sin_revisar: { error: 'Revisa la imagen y marca que el número de documento no se lee.', campo: 'cedula-revisada' },
}

/** Qué falta para enviar la cédula y a qué campo (id) llevar el foco; `null` si está lista. */
export function faltaEnCedula(estado: EstadoCedula): { error: string; campo: string } | null {
  return estado.tipo === 'lista' ? null : FALTA_EN_CEDULA[estado.tipo]
}

// Ruta en el bucket: la primera carpeta debe ser el id del dueño (lo exige la política de Storage).
// Siempre es .jpg: se sube la imagen tapada, no el archivo original.
export function rutaCedula(maestroId: string, ahora = Date.now()): string {
  return `${maestroId}/cedula-${ahora}.jpg`
}

// Punto declarado del maestro. Se redondea a 3 decimales (unos 100 m) para no guardar su dirección exacta.
export function redondearCoordenada(valor: number, decimales = 3): number {
  const factor = 10 ** decimales
  return Math.round(valor * factor) / factor
}

// Formato EWKT que Postgres acepta para una columna geography(point, 4326). Ojo: primero longitud.
export function puntoEWKT(lat: number, lng: number): string {
  return `SRID=4326;POINT(${lng} ${lat})`
}

// Traduce errores de la base de datos o de Storage a un texto entendible.
export function mensajeErrorDatos(mensaje: string): string {
  const m = mensaje.toLowerCase()
  if (m.includes('row-level security') || m.includes('permission denied'))
    return 'Tu cuenta no tiene permiso para esta acción. Cierra sesión, vuelve a ingresar e inténtalo de nuevo.'
  if (m.includes('mime') || m.includes('invalid_mime_type')) return 'El archivo debe ser una imagen JPG o PNG.'
  if (m.includes('exceeded') || m.includes('too large') || m.includes('payload'))
    return 'El archivo pesa más de 5 MB. Prueba con una foto más liviana.'
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'
  return 'No pudimos guardar los datos. Inténtalo de nuevo en un momento.'
}
