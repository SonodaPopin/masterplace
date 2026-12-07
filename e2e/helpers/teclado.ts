import { expect, type Locator, type Page } from '@playwright/test'

export async function llegarConTab(
  page: Page,
  destino: Locator,
  maxIntentos = 100,
) {
  await expect(destino).toBeVisible()

  for (let i = 0; i < maxIntentos; i++) {
    const enfocado = await destino.evaluate(
      (elemento) => document.activeElement === elemento,
    )

    if (enfocado) {
      await expect(destino).toBeFocused()
      return
    }

    await page.keyboard.press('Tab')
  }

  throw new Error(
    `No se pudo alcanzar el elemento mediante ${maxIntentos} pulsaciones de Tab.`,
  )
}

export async function escribirConTeclado(
  page: Page,
  destino: Locator,
  texto: string,
) {
  await llegarConTab(page, destino)
  await page.keyboard.type(texto)
  await expect(destino).toHaveValue(texto)
}

export async function activarConTeclado(
  page: Page,
  destino: Locator,
) {
  await llegarConTab(page, destino)
  await page.keyboard.press('Enter')
}
