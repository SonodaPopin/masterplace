import { test, expect } from '@playwright/test'

test('TA-09: la busqueda controla parametros invalidos', async ({ page }) => {
  const errores: string[] = []

  page.on('pageerror', (error) => {
    errores.push(error.message)
  })

  await test.step('Comprobar una busqueda valida', async () => {
    await page.goto('/?oficio=1&comuna=8112')

    await expect(
      page.locator('.resultados-lista > li'),
    ).toHaveCount(2)
  })

  await test.step('Procesar parametros con caracteres especiales', async () => {
    const parametros = new URLSearchParams({
      oficio: "texto'\";",
      comuna: '8112',
      orden: 'invalido',
    })

    await page.goto(`/?${parametros.toString()}`)

    await expect(page.locator('#filtro-oficio')).toHaveValue('')
    await expect(page.locator('#filtro-comuna')).toHaveValue('8112')
    await expect(page.locator('#filtro-orden')).toHaveValue('distancia')

    await expect(
      page.locator('.resultados-resumen'),
    ).toContainText(/maestros? en Hualpén/)

    await expect(
      page.locator('.sello-chip-identidad').first(),
    ).toBeVisible()

    await expect(page.getByText(
      'No pudimos completar la búsqueda.',
    )).toHaveCount(0)
  })

  await test.step('Procesar un parametro de 10000 caracteres', async () => {
    const parametros = new URLSearchParams({
      oficio: 'a'.repeat(10_000),
      comuna: '8112',
    })

    await page.goto(`/?${parametros.toString()}`)

    await expect(page.locator('#filtro-oficio')).toHaveValue('')
    await expect(page.locator('#filtro-comuna')).toHaveValue('8112')

    await expect(
      page.locator('.resultados-resumen'),
    ).toContainText(/maestros? en Hualpén/)

    await expect(page.getByText(
      'No pudimos completar la búsqueda.',
    )).toHaveCount(0)
  })

  await test.step('Recuperar una busqueda normal', async () => {
    await page.goto('/?oficio=1&comuna=8112')

    await expect(page.locator('#filtro-oficio')).toHaveValue('1')

    await expect(
      page.locator('.resultados-lista > li'),
    ).toHaveCount(2)

    await expect(
      page.locator('#resultado-11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'),
    ).toBeVisible()

    await expect(
      page.locator('#resultado-9a1498a7-f0a4-5cfd-883b-5286a10ca2af'),
    ).toBeVisible()

    expect(errores).toEqual([])
  })
})
