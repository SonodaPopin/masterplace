
import { test, expect } from '@playwright/test'

test('Un cliente puede registrarse e iniciar sesión', async ({ page, browser }) => {
  const nombre = 'Cliente E2E'
  const correo = `cliente.e2e.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'

  // 1. Acceder al formulario de registro.
  await page.goto('/registro/cliente')

  await expect(
    page.getByRole('heading', { name: 'Crea tu cuenta' }),
  ).toBeVisible()

  // 2. Completar los datos del cliente.
  await page.locator('#nombre').fill(nombre)
  await page.locator('#correo').fill(correo)
  await page.locator('#comunaId').selectOption({ label: 'Hualpén' })
  await page.locator('#contrasena').fill(contrasena)
  await page.locator('#confirmacion').fill(contrasena)

  // 3. Crear la cuenta.
  await page.getByRole('button', {
    name: 'Crear cuenta',
    exact: true,
  }).click()

  // 4. Verificar el registro y la sesión.
  await expect(page).toHaveURL('/')
  await expect(page.locator('.sesion-nombre')).toHaveText(nombre)
  await expect(page.locator('.sesion-rol')).toHaveText('Cliente')
  await expect(
    page.getByRole('button', { name: 'Cerrar sesión' }),
  ).toBeVisible()

  // 5. Abrir un contexto independiente, sin sesión previa.
  const contexto = await browser.newContext({
    baseURL: 'http://127.0.0.1:3000',
  })

  try {
    const paginaLogin = await contexto.newPage()

    await paginaLogin.goto('/ingresar')

    await expect(
      paginaLogin.getByRole('heading', {
        name: 'Te damos la bienvenida',
      }),
    ).toBeVisible()

    // 6. Iniciar sesión con la cuenta recién creada.
    await paginaLogin.locator('#correo').fill(correo)
    await paginaLogin.locator('#contrasena').fill(contrasena)

    await paginaLogin.getByRole('button', {
      name: 'Ingresar',
      exact: true,
    }).click()

    // 7. Verificar la identidad y el rol del usuario.
    await expect(paginaLogin).toHaveURL('/')
    await expect(paginaLogin.locator('.sesion-nombre')).toHaveText(nombre)
    await expect(paginaLogin.locator('.sesion-rol')).toHaveText('Cliente')

    // 8. Verificar la persistencia de la sesión.
    await paginaLogin.goto('/ingresar')
    await expect(paginaLogin).toHaveURL('/')
    await expect(paginaLogin.locator('.sesion-nombre')).toHaveText(nombre)

    // 9. Cerrar sesión.
    await paginaLogin.getByRole('button', {
      name: 'Cerrar sesión',
    }).click()

    await expect(paginaLogin).toHaveURL('/ingresar')
    await expect(
      paginaLogin.getByRole('heading', {
        name: 'Te damos la bienvenida',
      }),
    ).toBeVisible()
  } finally {
    await contexto.close()
  }
})

