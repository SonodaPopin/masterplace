
import { test, expect } from '@playwright/test'

test('La búsqueda muestra los gásfiters verificados de Hualpén', async ({ page }) => {
  const maestro16 = '9a1498a7-f0a4-5cfd-883b-5286a10ca2af'
  const maestro17 = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'

  // 1. Acceder a la página principal.
  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      name: 'Encuentra un maestro cerca de ti',
    }),
  ).toBeVisible()

  // 2. Seleccionar el oficio y la comuna.
  const oficio = page.getByLabel('Oficio', { exact: true })
  const comuna = page.getByLabel('Comuna', { exact: true })

  await expect(oficio).toBeEnabled()

  await oficio.selectOption({ label: 'Gasfitería sanitaria' })
  
  // Esperar a que se aplique el primer filtro.
  await expect(page).toHaveURL(/[?&]oficio=1(?:&|$)/)
  await expect(oficio).toHaveValue('1')

  await comuna.selectOption({ label: 'Hualpén' })

  // 3. Verificar que ambos filtros se conservan.
  await expect(page).toHaveURL(/[?&]comuna=8112(?:&|$)/)
  await expect(page).toHaveURL(/[?&]oficio=1(?:&|$)/)
  await expect(oficio).toHaveValue('1')
  await expect(comuna).toHaveValue('8112')

  // 4. Verificar los resultados esperados.
  const resultados = page.locator('.resultados-lista > li')

  await expect(page.locator('.resultados-resumen')).toContainText(
    '2 maestros de gasfitería sanitaria en Hualpén',
  )

  await expect(resultados).toHaveCount(2)

  // 5. Verificar los maestros y su orden por distancia.
  await expect(resultados.nth(0)).toHaveAttribute(
    'id',
    `resultado-${maestro17}`,
  )

  await expect(resultados.nth(1)).toHaveAttribute(
    'id',
    `resultado-${maestro16}`,
  )

  // 6. Verificar oficio, identidad y disponibilidad.
  for (const resultado of await resultados.all()) {
    await expect(resultado.locator('.resultado-oficio'))
      .toContainText('Gasfitería sanitaria')

    await expect(resultado.locator('.sello-chip-identidad'))
      .toBeVisible()

    await expect(resultado.locator('.sello-chip-disponible'))
      .toBeVisible()

    await expect(resultado.locator('.resultado-distancia'))
      .toBeVisible()
  }

  // 7. Verificar los certificados según la semilla.
  await expect(
    page.locator(`#resultado-${maestro16} .sello-chip-certificado`),
  ).toBeVisible()

  await expect(
    page.locator(`#resultado-${maestro17} .sello-chip-certificado`),
  ).toHaveCount(0)

  // 8. Comprobar que no se utilizó la búsqueda de respaldo.
  await expect(page.locator('.resultados-origen')).toHaveCount(0)

  // 9. Recargar y comprobar la persistencia de los filtros.
  await page.reload()

  await expect(oficio).toHaveValue('1')
  await expect(comuna).toHaveValue('8112')

  await expect(resultados).toHaveCount(2)

  await expect(resultados.nth(0)).toHaveAttribute(
    'id',
    `resultado-${maestro17}`,
  )

  await expect(resultados.nth(1)).toHaveAttribute(
    'id',
    `resultado-${maestro16}`,
  )
})
