import { test, expect } from '@playwright/test'
import { crearClienteLocal } from '../helpers/supabase-local'

test('TA-06: protección de archivos privados de identidad', async () => {
  const propietario = crearClienteLocal()
  const tercero = crearClienteLocal()

  const acceso = await propietario.auth.signInWithPassword({
    email: 'maestro05@masterplace.test',
    password: 'Masterplace-dev-2026',
  })

  const accesoTercero = await tercero.auth.signInWithPassword({
    email: 'cliente02@masterplace.test',
    password: 'Masterplace-dev-2026',
  })

  expect(acceso.error).toBeNull()
  expect(accesoTercero.error).toBeNull()

  const propietarioId = acceso.data.user!.id
  const ruta = `${propietarioId}/prueba-ta06-${Date.now()}.png`

  // Imagen sintética de un píxel, sin datos personales.
  const archivo = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
  )

  await test.step('Subir un archivo ficticio', async () => {
    const subida = await propietario.storage
      .from('cedulas')
      .upload(ruta, archivo, {
        contentType: 'image/png',
        upsert: false,
      })

    expect(subida.error).toBeNull()
  })

  await test.step('Comprobar acceso autorizado del propietario', async () => {
    const descarga = await propietario.storage
      .from('cedulas')
      .download(ruta)

    expect(descarga.error).toBeNull()
    expect(descarga.data).not.toBeNull()

    const contenido = Buffer.from(
      await descarga.data!.arrayBuffer(),
    )

    expect(contenido.equals(archivo)).toBe(true)
  })

  await test.step('Comprobar privacidad del archivo', async () => {
    const listado = await tercero.storage
      .from('cedulas')
      .list(propietarioId)

    expect(listado.error).toBeNull()
    expect(listado.data).toEqual([])
  })

  await test.step('Comprobar expiración del enlace firmado', async () => {
    const enlace = await propietario.storage
      .from('cedulas')
      .createSignedUrl(ruta, 2)

    expect(enlace.error).toBeNull()
    expect(enlace.data).not.toBeNull()

    const url = enlace.data!.signedUrl

    expect(new URL(url).origin).toBe(
      'http://127.0.0.1:54321',
    )

    const respuestaInicial = await fetch(url)
    expect(respuestaInicial.ok).toBe(true)

    await expect.poll(
      async () => {
        const respuesta = await fetch(url, {
          cache: 'no-store',
        })

        return respuesta.ok
      },
      {
        timeout: 10_000,
        intervals: [1000],
      },
    ).toBe(false)
  })
})
