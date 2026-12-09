
import { test, expect } from '@playwright/test'

test.use({
  viewport: { width: 375, height: 812 },
  isMobile: true,
  hasTouch: true,
})

test('La búsqueda funciona correctamente en dispositivos móviles', async ({ page }) => {
  const maestro16 = '9a1498a7-f0a4-5cfd-883b-5286a10ca2af'
  const maestro17 = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'

  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      name: 'Encuentra un maestro cerca de ti',
    }),
  ).toBeVisible()

  // 1. Seleccionar los filtros.
  const oficio = page.locator('#filtro-oficio')
  const comuna = page.locator('#filtro-comuna')

  await expect(oficio).toBeEnabled()

  await oficio.selectOption({ label: 'Gasfitería sanitaria' })
  await expect(page).toHaveURL(/[?&]oficio=1(?:&|$)/)
  await expect(oficio).toHaveValue('1')

  await comuna.selectOption({ label: 'Hualpén' })
  await expect(page).toHaveURL(/[?&]comuna=8112(?:&|$)/)
  await expect(page).toHaveURL(/[?&]oficio=1(?:&|$)/)

  // 2. Comprobar los resultados.
  const resultados = page.locator('.resultados-lista > li')

  await expect(resultados).toHaveCount(2)

  await expect(resultados.nth(0)).toHaveAttribute(
    'id',
    `resultado-${maestro17}`,
  )

  await expect(resultados.nth(1)).toHaveAttribute(
    'id',
    `resultado-${maestro16}`,
  )

  for (const resultado of await resultados.all()) {
    await expect(
      resultado.locator('.sello-chip-identidad'),
    ).toBeVisible()
  }

  // 3. Comprobar el selector de vistas.
  const lista = page.getByRole('button', {
    name: 'Lista',
    exact: true,
  })

  const mapa = page.getByRole('button', {
    name: 'Mapa',
    exact: true,
  })

  await expect(lista).toBeVisible()
  await expect(mapa).toBeVisible()
  await expect(lista).toHaveAttribute('aria-pressed', 'true')

  // 4. Cambiar a la vista de mapa.
  await mapa.click()

  await expect(mapa).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.panel-mapa')).toBeVisible()

  // 5. Regresar a la lista.
  await lista.click()

  await expect(lista).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.panel-lista')).toBeVisible()
  await expect(resultados).toHaveCount(2)

  // 6. Comprobar que no exista desbordamiento horizontal.
  const dimensiones = await page.evaluate(() => ({
    contenido: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }))

  expect(dimensiones.contenido).toBeLessThanOrEqual(
    dimensiones.viewport,
  )
})
