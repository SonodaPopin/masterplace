import { test, expect } from '@playwright/test'
import { crearClienteLocal } from '../helpers/supabase-local'

test('TA-12: rechazar un RUT registrado en otra cuenta', async ({ page }) => {
  test.setTimeout(90_000)

  const propietario = crearClienteLocal()

  const acceso = await propietario.auth.signInWithPassword({
    email: 'maestro17@masterplace.test',
    password: 'Masterplace-dev-2026',
  })

  expect(acceso.error).toBeNull()

  const propietarioId = acceso.data.user!.id

  const original = await propietario
    .from('maestros_privado')
    .select('rut')
    .eq('id', propietarioId)
    .single()

  expect(original.error).toBeNull()
  expect(original.data?.rut).toBeTruthy()

  const rutDuplicado = original.data!.rut
  const correo = `maestro.ta12.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'

  const mensajeEsperado =
    'Este RUT ya está registrado en otra cuenta. Si es tuyo, inicia sesión con esa cuenta.'

  const subidas: string[] = []

  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      request.url().includes('/storage/v1/object/cedulas/')
    ) {
      subidas.push(request.url())
    }
  })

  await test.step('Registrar un segundo maestro', async () => {
    await page.goto('/registro/maestro')

    await page.getByRole('button', {
      name: 'Empezar registro',
      exact: true,
    }).click()

    await page.locator('#nombre').fill('Maestro TA12')
    await page.locator('#correo').fill(correo)
    await page.locator('#comunaId').selectOption('8112')
    await page.locator('#contrasena').fill(contrasena)
    await page.locator('#confirmacion').fill(contrasena)

    await page.getByRole('button', {
      name: 'Crear cuenta y continuar',
      exact: true,
    }).click()

    await expect(page.getByRole('heading', {
      name: 'Tu oficio y dónde trabajas',
    })).toBeVisible()

    await page.locator('#oficioId').selectOption('1')
    await page.locator('#aniosExperiencia').fill('5')

    await page.locator('#descripcion').fill(
      'Perfil ficticio para comprobar el rechazo de RUT duplicados.',
    )

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(page.getByRole('heading', {
      name: 'Verifica tu identidad',
    })).toBeVisible()
  })

  await test.step('Completar el formulario con el RUT duplicado', async () => {
    await page.locator('#rut').fill(rutDuplicado)

    await page.locator('#cedula').setInputFiles(
      'public/carnet_prueba.png',
    )

    const manual = page.locator('#cedula-tapar')
    const cancelarOCR = page.locator('#cedula-a-mano')
    const revisada = page.locator('#cedula-revisada')

    await expect(
      manual.or(cancelarOCR).or(revisada).first(),
    ).toBeVisible({ timeout: 25_000 })

    if (await cancelarOCR.isVisible()) {
      await cancelarOCR.click()
    }

    await expect(
      manual.or(revisada).first(),
    ).toBeVisible({ timeout: 25_000 })

    if (await manual.isVisible()) {
      await page.getByText('Ajustar con botones', {
        exact: true,
      }).click()

      await page.getByRole('button', {
        name: 'Derecha',
        exact: true,
      }).click()

      await manual.click()
    }

    await expect(revisada).toBeVisible()
    await revisada.check()
    await page.locator('#acepta').check()
  })

  await test.step('Comprobar el rechazo del RUT duplicado', async () => {
    const respuesta = page.waitForResponse((response) =>
      response.url().includes('/rest/v1/maestros_privado') &&
      response.request().method() === 'POST',
    )

    await page.getByRole('button', {
      name: 'Enviar a verificación',
      exact: true,
    }).click()

    const rechazo = await respuesta

    expect(rechazo.status()).toBe(409)
    expect((await rechazo.json()).code).toBe('23505')

    await expect(page.locator('#rut-error')).toHaveText(
      mensajeEsperado,
    )

    await expect(page.locator('#rut')).toBeFocused()

    await expect(page.getByRole('heading', {
      name: 'Verifica tu identidad',
    })).toBeVisible()

    expect(subidas).toHaveLength(0)
  })

  await test.step('Comprobar la integridad de los datos', async () => {
    const actual = await propietario
      .from('maestros_privado')
      .select('rut')
      .eq('id', propietarioId)
      .single()

    expect(actual.error).toBeNull()
    expect(actual.data?.rut).toBe(rutDuplicado)

    const segundo = crearClienteLocal()

    const accesoSegundo = await segundo.auth.signInWithPassword({
      email: correo,
      password: contrasena,
    })

    expect(accesoSegundo.error).toBeNull()

    const segundoId = accesoSegundo.data.user!.id

    expect(segundoId).not.toBe(propietarioId)

    const datosPrivados = await segundo
      .from('maestros_privado')
      .select('rut')
      .eq('id', segundoId)

    expect(datosPrivados.error).toBeNull()
    expect(datosPrivados.data).toEqual([])

    const documentos = await segundo
      .from('documentos')
      .select('id')
      .eq('maestro_id', segundoId)

    expect(documentos.error).toBeNull()
    expect(documentos.data).toEqual([])

    expect(subidas).toHaveLength(0)
  })

  await test.step('Comprobar que el error persiste al salir del campo', async () => {
    await page.locator('#rut').press('Tab')

    await expect(page.locator('#rut-error')).toHaveText(
      mensajeEsperado,
    )
  })
})
