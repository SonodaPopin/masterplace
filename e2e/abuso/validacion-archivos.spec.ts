import { test, expect } from '@playwright/test'
import { writeFile, unlink } from 'node:fs/promises'

test('TA-07: rechazo de archivos de identidad invalidos', async ({ page }) => {
  test.setTimeout(60_000)

  const correo = `maestro.ta07.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'
  const subidas: string[] = []

  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      request.url().includes('/storage/v1/object/cedulas/')
    ) {
      subidas.push(request.url())
    }
  })

  await test.step('Registrar un maestro ficticio', async () => {
    await page.goto('/registro/maestro')

    await page.getByRole('button', {
      name: 'Empezar registro',
    }).click()

    await page.locator('#nombre').fill('Maestro TA07')
    await page.locator('#correo').fill(correo)
    await page.locator('#comunaId').selectOption('8112')
    await page.locator('#contrasena').fill(contrasena)
    await page.locator('#confirmacion').fill(contrasena)

    await page.getByRole('button', {
      name: 'Crear cuenta y continuar',
    }).click()

    await expect(page.getByRole('heading', {
      name: 'Tu oficio y dónde trabajas',
    })).toBeVisible()
  })

  await test.step('Completar el perfil del maestro', async () => {
    await expect(page.locator('#oficioId')).toBeEnabled()
    await page.locator('#oficioId').selectOption('1')
    await page.locator('#aniosExperiencia').fill('5')
        // TA-09: comprobar el limite de longitud de la descripcion.
    await page.locator('#descripcion').fill('a'.repeat(10_000))

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(page.locator('#descripcion-error')).toHaveText(
      'La descripción no puede superar 600 caracteres.',
    )

    await expect(page.getByRole('heading', {
      name: 'Tu oficio y dónde trabajas',
    })).toBeVisible()
    await page.locator('#descripcion').fill(
      'Perfil ficticio para pruebas de archivos.',
    )

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(page.getByRole('heading', {
      name: 'Verifica tu identidad',
    })).toBeVisible()

    await expect(page.locator('#cedula')).toBeAttached()
  })

  await test.step('Rechazar un tipo MIME no permitido', async () => {
    await page.locator('#cedula').setInputFiles({
      name: 'archivo.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Archivo ficticio TA-07'),
    })

    await expect(page.locator('#cedula-error')).toHaveText(
      'El archivo debe ser una imagen JPG o PNG.',
    )

    await expect(page.locator('#cedula-tapar')).toHaveCount(0)
    await expect(page.locator('#cedula-revisada')).toHaveCount(0)
  })

  await test.step('Rechazar un archivo disfrazado de JPG', async () => {
    await page.locator('#cedula').setInputFiles({
      name: 'imagen-falsa.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('Este archivo no es una imagen.'),
    })

    await expect(page.locator('#cedula-error')).toHaveText(
      'No pudimos abrir esa foto. Prueba con otra en JPG o PNG.',
    )

    await expect(page.locator('#cedula-tapar')).toHaveCount(0)
    await expect(page.locator('#cedula-revisada')).toHaveCount(0)
  })

    await test.step('Rechazar un archivo de 50 MiB', async () => {
    const ruta = test.info().outputPath('imagen-grande.jpg')

    await writeFile(ruta, Buffer.alloc(50 * 1024 * 1024))

    try {
      await page.locator('#cedula').setInputFiles(ruta)

      await expect(page.locator('#cedula-error')).toHaveText(
        'El archivo pesa más de 5 MB. Prueba con una foto más liviana.',
      )

      await expect(page.locator('#cedula-tapar')).toHaveCount(0)
      await expect(page.locator('#cedula-revisada')).toHaveCount(0)
    } finally {
      await unlink(ruta)
    }
  })

  await test.step('Impedir el envio de una cedula invalida', async () => {
    await expect(page.locator('#rut')).toBeEnabled()
    await page.locator('#rut').fill('12.345.678-5')
    await page.locator('#acepta').check()

    await page.getByRole('button', {
      name: 'Enviar a verificación',
    }).click()

    await expect(page.locator('#cedula-error')).toHaveText(
      'Elige la foto de tu cédula.',
    )

    await expect(page.getByRole('heading', {
      name: 'Verifica tu identidad',
    })).toBeVisible()

    expect(subidas).toEqual([])
  })
})
