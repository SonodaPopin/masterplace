import { test, expect } from '@playwright/test'
import {
  llegarConTab,
  escribirConTeclado,
  activarConTeclado,
} from '../helpers/teclado'

test('TA-11: navegacion del cliente mediante teclado', async ({ page, browser }) => {
  test.setTimeout(120_000)

  const correo = `cliente.ta11.${Date.now()}@example.com`
  const contrasena = 'PruebaE2E2026'
  const mensaje = `Mensaje mediante teclado TA-11 ${Date.now()}`

  const maestroId = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'

  await test.step('Comprobar el enlace para saltar al contenido', async () => {
    await page.goto('/')

    const enlace = page.locator('.saltar-contenido')

    await page.keyboard.press('Tab')
    await expect(enlace).toBeFocused()
    await expect(enlace).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(page.locator('#contenido')).toBeFocused()
  })

  await test.step('Registrar una cuenta mediante teclado', async () => {
    await page.goto('/registro/cliente')

    await escribirConTeclado(
      page, page.locator('#nombre'), 'Cliente TA11',
    )

    await escribirConTeclado(
      page, page.locator('#correo'), correo,
    )

    const comuna = page.locator('#comunaId')

    await llegarConTab(page, comuna)
    await page.keyboard.press('H')
    await expect(comuna).toHaveValue('8112')

    await escribirConTeclado(
      page, page.locator('#contrasena'), contrasena,
    )

    await escribirConTeclado(
      page, page.locator('#confirmacion'), contrasena,
    )

    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Crear cuenta',
        exact: true,
      }),
    )

    await expect(page.locator('.sesion-rol')).toHaveText('Cliente')
  })

  await test.step('Cerrar sesion e ingresar mediante teclado', async () => {
    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Cerrar sesión',
        exact: true,
      }),
    )

    await expect(page).toHaveURL(/\/ingresar/)

    await escribirConTeclado(
      page, page.locator('#correo'), correo,
    )

    await escribirConTeclado(
      page, page.locator('#contrasena'), contrasena,
    )

    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Ingresar',
        exact: true,
      }),
    )

    await expect(page.locator('.sesion-rol')).toHaveText('Cliente')
  })

  await test.step('Seleccionar filtros mediante teclado', async () => {
    await expect(page.getByRole('heading', {
      name: 'Encuentra un maestro cerca de ti',
    })).toBeVisible()

    const oficio = page.locator('#filtro-oficio')

    await expect(oficio).toBeEnabled()
    await llegarConTab(page, oficio)

    await page.keyboard.press('G')
    await expect(oficio).toHaveValue('1')

    const comuna = page.locator('#filtro-comuna')

    await llegarConTab(page, comuna)
    await page.keyboard.press('H')
    await expect(comuna).toHaveValue('8112')

    await expect(
      page.locator('.resultados-lista > li'),
    ).toHaveCount(2)
  })

  await test.step('Acceder al perfil mediante teclado', async () => {
    const resultado = page.locator(`#resultado-${maestroId}`)

    await activarConTeclado(
      page,
      resultado.getByRole('link', {
        name: 'Ver perfil',
        exact: true,
      }),
    )

    await expect(page).toHaveURL(
      new RegExp(`/maestros/${maestroId}$`),
    )
  })

    await test.step('Contactar al maestro mediante teclado', async () => {
    const perfil = page.locator('.perfil-maestro')

    await expect(perfil.getByRole('heading', {
      name: 'Cristián Navarro Ortiz',
      exact: true,
      level: 1,
    })).toBeVisible()

    const botonContactar = perfil.locator('.perfil-contactar')
      .getByRole('button', {
        name: 'Contactar',
        exact: true,
      })

    await expect(botonContactar).toBeEnabled()

    await activarConTeclado(page, botonContactar)

    await expect(page).toHaveURL(/\/contactos\/[^/]+$/)

    await expect(page.getByRole('heading', {
      name: 'Conversación con Cristián Navarro Ortiz',
      exact: true,
    })).toBeVisible()
  })

  await test.step('Enviar un mensaje mediante teclado', async () => {
    await escribirConTeclado(
      page,
      page.locator('#mensaje-contenido'),
      mensaje,
    )

    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Enviar mensaje',
        exact: true,
      }),
    )

    await expect(
      page.locator('.conversacion-mensajes').getByText(
        mensaje, { exact: true },
      ),
    ).toBeVisible()
  })
    const descripcion = `Solicitud mediante teclado TA-11 ${Date.now()}`
  const comentario = `Excelente servicio. TA-11 ${Date.now()}`
  const rutaContacto = new URL(page.url()).pathname

  await test.step('Solicitar un servicio mediante teclado', async () => {
    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Solicitar servicio',
        exact: true,
      }),
    )

    await escribirConTeclado(
      page,
      page.getByLabel('¿Qué necesitas?'),
      descripcion,
    )

    const fechaLocal = await page.evaluate(() => {
      const fecha = new Date(Date.now() - 3 * 60 * 60 * 1000)
      const ajustar = (n: number) => String(n).padStart(2, '0')

      return `${fecha.getFullYear()}-${ajustar(fecha.getMonth() + 1)}-${ajustar(fecha.getDate())}T${ajustar(fecha.getHours())}:${ajustar(fecha.getMinutes())}`
    })

    const campoFecha = page.getByLabel('Fecha y hora acordadas')

    await llegarConTab(page, campoFecha)
    await expect(campoFecha).toBeFocused()

    await campoFecha.fill(fechaLocal)

    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Enviar solicitud',
        exact: true,
      }),
    )

    await expect(
      page.locator('article.solicitud').filter({
        hasText: descripcion,
      }),
    ).toHaveClass(/solicitud-pendiente/)
  })
    const contextoMaestro = await browser.newContext({
    baseURL: 'http://127.0.0.1:3000',
  })

  const maestro = await contextoMaestro.newPage()

  try {
    await test.step('Preparar el servicio realizado', async () => {
      await maestro.goto('/ingresar')

      await maestro.locator('#correo').fill(
        'maestro17@masterplace.test',
      )

      await maestro.locator('#contrasena').fill(
        'Masterplace-dev-2026',
      )

      await maestro.getByRole('button', {
        name: 'Ingresar',
        exact: true,
      }).click()

      await expect(
        maestro.locator('.sesion-rol'),
      ).toHaveText('Maestro')

      await maestro.goto(rutaContacto)

      const solicitud = maestro.locator('article.solicitud').filter({
        hasText: descripcion,
      })

      await expect(solicitud).toHaveClass(/solicitud-pendiente/)

      await solicitud.getByRole('button', {
        name: 'Aceptar',
        exact: true,
      }).click()

      await expect(solicitud).toHaveClass(/solicitud-aceptada/)

      await solicitud.getByRole('button', {
        name: 'Marcar como realizado',
        exact: true,
      }).click()

      await expect(solicitud).toHaveClass(/solicitud-realizada/)
    })
  } finally {
    await contextoMaestro.close()
  }
    await test.step('Publicar una resena mediante teclado', async () => {
    await page.reload()

    const solicitud = page.locator('article.solicitud').filter({
      hasText: descripcion,
    })

    await expect(solicitud).toHaveClass(/solicitud-realizada/)

    await activarConTeclado(
      page,
      solicitud.getByRole('link', {
        name: 'Dejar reseña',
        exact: true,
      }),
    )

    await expect(page).toHaveURL(/\/resena\?solicitud=/)

    await expect(page.getByRole('heading', {
      name: 'Evalúa a Cristián Navarro Ortiz',
      exact: true,
    })).toBeVisible()

    const primeraEstrella = page.locator('#calificacion-1')
    const ultimaEstrella = page.locator('#calificacion-5')

    await llegarConTab(page, primeraEstrella)

    await page.keyboard.press('Space')

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('ArrowRight')
    }

    await expect(ultimaEstrella).toBeFocused()
    await expect(ultimaEstrella).toBeChecked()

    await escribirConTeclado(
      page,
      page.locator('#resena-comentario'),
      comentario,
    )

    await activarConTeclado(
      page,
      page.getByRole('button', {
        name: 'Publicar reseña',
        exact: true,
      }),
    )

    await expect(page.getByRole('heading', {
      name: '¡Gracias! Publicamos tu reseña',
      exact: true,
    })).toBeVisible()

    await expect(page.getByText(comentario, {
      exact: true,
    })).toBeVisible()
  })
})
