// D-01: Supabase (PostgREST) devuelve una relación «a uno» (maestros → perfiles, maestros → oficios) como objeto, no
// como lista. El perfil público leía `perfiles[0].nombre` y por eso mostraba «Maestro verificado» y «Oficio no
// disponible». Esta función acepta las dos formas, para no depender de cómo infiera la relación PostgREST.
export type Relacion = { nombre: string | null } | { nombre: string | null }[] | null | undefined

export function nombreDeRelacion(relacion: Relacion): string | null {
  const fila = Array.isArray(relacion) ? relacion[0] : relacion
  const nombre = fila?.nombre?.trim()
  return nombre ? nombre : null
}

// Nombre de una persona que se puede mostrar en público (búsqueda, mapa y perfil). Un nombre vacío o con «@» (un
// correo escrito como nombre) no se muestra: quien lo usa pone «Maestro verificado». Límite: si alguien se registró
// sin nombre, el trigger de 20261110120000 guarda la parte del correo antes de la arroba, y eso no se puede
// distinguir de un nombre real desde aquí.
export function nombrePublico(nombre: string | null | undefined): string | null {
  const limpio = nombre?.trim()
  if (!limpio || limpio.includes('@')) return null
  return limpio
}
