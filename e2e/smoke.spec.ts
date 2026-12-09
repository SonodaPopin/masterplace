
import { test, expect } from '@playwright/test'

test('La aplicación inicia correctamente', async ({ page }) => {
  const response = await page.goto('/')

  expect(response?.ok()).toBe(true)
  await expect(page.locator('#root')).not.toBeEmpty()
})
