import { test, expect } from '@playwright/test'

test('TA-10: recuperar el progreso del registro de maestro', async ({ page }) => {
  test.setTimeout(60_000)

  const correo = `maestro.ta10.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'
  const descripcion = 'Perfil ficticio para comprobar la recuperacion del registro.'

  const tituloPerfil = page.getByRole('heading', {
    name: 'Tu oficio y dónde trabajas',
  })

  const tituloCedula = page.getByRole('heading', {
    name: 'Verifica tu identidad',
  })

  async function comprobarPerfil() {
    await expect(tituloPerfil).toBeVisible()
    await expect(page.locator('#oficioId')).toHaveValue('1')
    await expect(page.locator('#aniosExperiencia')).toHaveValue('7')
    await expect(page.locator('#descripcion')).toHaveValue(descripcion)

    await expect(
      page.locator('input[name="coberturas"][value="8112"]'),
    ).toBeChecked()
  }

  await test.step('Registrar un maestro ficticio', async () => {
    await page.goto('/registro/maestro')

    await page.getByRole('button', {
      name: 'Empezar registro',
    }).click()

    await page.locator('#nombre').fill('Maestro TA10')
    await page.locator('#correo').fill(correo)
    await page.locator('#comunaId').selectOption('8112')
    await page.locator('#contrasena').fill(contrasena)
    await page.locator('#confirmacion').fill(contrasena)

    await page.getByRole('button', {
      name: 'Crear cuenta y continuar',
    }).click()

    await expect(tituloPerfil).toBeVisible()
  })

  await test.step('Guardar los datos del perfil', async () => {
    await expect(page.locator('#oficioId')).toBeEnabled()

    await page.locator('#oficioId').selectOption('1')
    await page.locator('#aniosExperiencia').fill('7')
    await page.locator('#descripcion').fill(descripcion)

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(tituloCedula).toBeVisible()
  })

  await test.step('TA-10.1: recuperar el paso despues de recargar', async () => {
    await page.reload()

    await expect(tituloCedula).toBeVisible()
    await expect(page.locator('#cedula')).toBeAttached()
  })

  await test.step('TA-10.2: volver y recuperar los datos guardados', async () => {
    await page.getByRole('button', {
      name: 'Volver',
      exact: true,
    }).click()

    await comprobarPerfil()

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(tituloCedula).toBeVisible()
  })

  await test.step('TA-10.3: cerrar sesion durante el registro', async () => {
    await page.getByRole('button', {
      name: 'Cerrar sesión',
      exact: true,
    }).click()

    // La app navega a /ingresar después de cerrar la sesión: si se navega antes, la sesión puede seguir activa.
    await expect(page).toHaveURL(/\/ingresar/)

    await page.goto('/registro/maestro')

    await expect(page.getByRole('heading', {
      name: 'Ofrece tus servicios en MasterPlace',
    })).toBeVisible()

    await expect(page.locator('#cedula')).toHaveCount(0)
  })

  await test.step('Iniciar sesion y recuperar el progreso', async () => {
    await page.goto('/ingresar')

    await page.locator('#correo').fill(correo)
    await page.locator('#contrasena').fill(contrasena)

    await page.getByRole('button', {
      name: 'Ingresar',
      exact: true,
    }).click()

    await expect(page.locator('.sesion-rol')).toHaveText('Maestro')

    await page.goto('/registro/maestro')

    await expect(tituloCedula).toBeVisible()

    await page.getByRole('button', {
      name: 'Volver',
      exact: true,
    }).click()

    await comprobarPerfil()

    await page.getByRole('button', {
      name: 'Continuar',
      exact: true,
    }).click()

    await expect(tituloCedula).toBeVisible()
  })
    await test.step('TA-10.4: recuperar el registro tras perder la sesion', async () => {
    // Simular el vencimiento de la sesion almacenada.
    await page.evaluate(() => {
      const clave = Object.keys(localStorage).find(
        (k) => k.startsWith('sb-') && k.endsWith('-auth-token'),
      )

      if (!clave) {
        throw new Error('No se encontro la sesion almacenada.')
      }

      const sesion = JSON.parse(localStorage.getItem(clave)!)

      sesion.expires_at = Math.floor(Date.now() / 1000) - 60

      localStorage.setItem(clave, JSON.stringify(sesion))
    })

    // Simular el rechazo de la renovacion de sesion.
    await page.route(
      '**/auth/v1/token?grant_type=refresh_token',
      async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 400,
            error_code: 'refresh_token_not_found',
            msg: 'Invalid Refresh Token: Refresh Token Not Found',
          }),
        })
      },
    )

    await page.reload()

    await expect(page.getByRole('heading', {
      name: 'Ofrece tus servicios en MasterPlace',
    })).toBeVisible()

    await expect(page.locator('#cedula')).toHaveCount(0)

    await page.unroute(
      '**/auth/v1/token?grant_type=refresh_token',
    )

    await page.getByRole('link', {
      name: 'Ingresa',
      exact: true,
    }).click()

    await page.locator('#correo').fill(correo)
    await page.locator('#contrasena').fill(contrasena)

    await page.getByRole('button', {
      name: 'Ingresar',
      exact: true,
    }).click()

    await expect(tituloCedula).toBeVisible()

    await page.getByRole('button', {
      name: 'Volver',
      exact: true,
    }).click()

    await comprobarPerfil()
  })
})
