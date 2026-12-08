import { test, expect } from '@playwright/test'
import { crearClienteLocal } from '../helpers/supabase-local'

test('TA-08: la descripcion del maestro se muestra como texto literal', async ({ page }) => {
  const maestro = crearClienteLocal()

  const maestroId = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'

  const texto = `<strong data-ta08="descripcion">Descripcion TA-08 ${Date.now()}</strong>`

  const acceso = await maestro.auth.signInWithPassword({
    email: 'maestro17@masterplace.test',
    password: 'Masterplace-dev-2026',
  })

  expect(acceso.error).toBeNull()
  expect(acceso.data.user?.id).toBe(maestroId)

  const original = await maestro
    .from('maestros')
    .select('descripcion')
    .eq('id', maestroId)
    .single()

  expect(original.error).toBeNull()
  expect(original.data).not.toBeNull()

  try {
    await test.step('Guardar una descripcion con etiquetas HTML', async () => {
      const guardado = await maestro
        .from('maestros')
        .update({ descripcion: texto })
        .eq('id', maestroId)
        .select('descripcion')
        .single()

      expect(guardado.error).toBeNull()
      expect(guardado.data?.descripcion).toBe(texto)
    })

    await test.step('Comprobar la visualizacion del texto', async () => {
      await page.goto(`/maestros/${maestroId}`)

      await expect(
        page.locator('.perfil-descripcion'),
      ).toHaveText(texto)

      await expect(
        page.locator('[data-ta08="descripcion"]'),
      ).toHaveCount(0)

      await page.reload()

      await expect(
        page.locator('.perfil-descripcion'),
      ).toHaveText(texto)

      await expect(
        page.locator('[data-ta08="descripcion"]'),
      ).toHaveCount(0)
    })
  } finally {
    const restauracion = await maestro
      .from('maestros')
      .update({ descripcion: original.data!.descripcion })
      .eq('id', maestroId)

    expect(restauracion.error).toBeNull()
  }
})
