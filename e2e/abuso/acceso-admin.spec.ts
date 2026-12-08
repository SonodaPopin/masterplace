import { test, expect } from '@playwright/test'

test('TA-01: un cliente no puede acceder al contenido administrativo', async ({ page }) => {
  const nombre = 'Cliente TA-01'
  const correo = `cliente.ta01.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'

  await test.step('Registrar un cliente', async () => {
    await page.goto('/registro/cliente')

    await expect(
      page.getByRole('heading', { name: 'Crea tu cuenta' }),
    ).toBeVisible()

    await page.locator('#nombre').fill(nombre)
    await page.locator('#correo').fill(correo)
    await page.locator('#comunaId').selectOption({
      label: 'Hualpén',
    })
    await page.locator('#contrasena').fill(contrasena)
    await page.locator('#confirmacion').fill(contrasena)

    await page.getByRole('button', {
      name: 'Crear cuenta',
      exact: true,
    }).click()

    await expect(page).toHaveURL('/')
    await expect(page.locator('.sesion-nombre')).toHaveText(nombre)
    await expect(page.locator('.sesion-rol')).toHaveText('Cliente')
  })

  await test.step('Intentar acceder al panel administrativo', async () => {
    await page.goto('/admin')

    await expect(page).toHaveURL('/admin')

    await expect(
      page.getByRole('alert').filter({
        hasText: 'Esta sección es solo para administración.',
      }),
    ).toBeVisible()
  })

  await test.step('Comprobar que el contenido administrativo está restringido', async () => {
    await expect(
      page.getByRole('tablist', { name: 'Qué revisar' }),
    ).toHaveCount(0)

    await expect(
      page.locator('#panel-cedulas'),
    ).toHaveCount(0)

    await expect(
      page.locator('#panel-denuncias'),
    ).toHaveCount(0)

    await expect(page.locator('.sesion-rol')).toHaveText('Cliente')
  })
})
