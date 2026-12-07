
import { test, expect } from '@playwright/test'

test('Un cliente puede contactar, solicitar un servicio y publicar una reseña', async ({
  page: cliente,
  browser,
}) => {
  test.setTimeout(90_000)

  const identificador = Date.now()
  const nombreCliente = `Cliente E2E ${identificador}`
  const correoCliente = `cliente.flujo.${identificador}@example.com`
  const contrasenaCliente = 'PruebaE2E2026'

  const maestroId = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'
  const nombreMaestro = 'Cristián Navarro Ortiz'
  const correoMaestro = 'maestro17@masterplace.test'
  const contrasenaMaestro = 'Masterplace-dev-2026'

  const mensaje = `<strong data-ta08="mensaje">Mensaje E2E ${identificador}</strong>`
  const descripcion = `Reparación de llave de agua. E2E ${identificador}`
  const comentario = `<strong data-ta08="resena">Excelente servicio. E2E ${identificador}</strong>`

  const contextoMaestro = await browser.newContext({
    baseURL: 'http://127.0.0.1:3000',
  })

  const maestro = await contextoMaestro.newPage()

  try {
    await test.step('Registrar una cuenta de cliente', async () => {
      await cliente.goto('/registro/cliente')

      await cliente.locator('#nombre').fill(nombreCliente)
      await cliente.locator('#correo').fill(correoCliente)

      await cliente.locator('#comunaId').selectOption({
        label: 'Hualpén',
      })

      await cliente.locator('#contrasena').fill(contrasenaCliente)
      await cliente.locator('#confirmacion').fill(contrasenaCliente)

      await cliente.getByRole('button', {
        name: 'Crear cuenta',
        exact: true,
      }).click()

      await expect(cliente).toHaveURL('/')
      await expect(cliente.locator('.sesion-rol')).toHaveText('Cliente')
      await expect(cliente.locator('.sesion-nombre')).toHaveText(nombreCliente)
    })

    await test.step('Buscar y contactar al maestro', async () => {
      const oficio = cliente.locator('#filtro-oficio')
      const comuna = cliente.locator('#filtro-comuna')

      await expect(oficio).toBeEnabled()

      await oficio.selectOption({
        label: 'Gasfitería sanitaria',
      })

      await expect(cliente).toHaveURL(/[?&]oficio=1(?:&|$)/)
      await expect(oficio).toHaveValue('1')

      await comuna.selectOption({
        label: 'Hualpén',
      })

      await expect(comuna).toHaveValue('8112')

      const resultado = cliente.locator(`#resultado-${maestroId}`)

      await expect(resultado).toBeVisible()

      await resultado.getByRole('button', {
        name: 'Contactar',
        exact: true,
      }).click()

      await expect(cliente).toHaveURL(/\/contactos\/[^/?]+$/)

      await expect(cliente.getByRole('heading', {
        name: `Conversación con ${nombreMaestro}`,
      })).toBeVisible()
    })

    const rutaContacto = new URL(cliente.url()).pathname

    await test.step('Iniciar sesión como maestro', async () => {
      await maestro.goto('/ingresar')

      await maestro.locator('#correo').fill(correoMaestro)
      await maestro.locator('#contrasena').fill(contrasenaMaestro)

      await maestro.getByRole('button', {
        name: 'Ingresar',
        exact: true,
      }).click()

      await expect(maestro.locator('.sesion-rol')).toHaveText('Maestro')
      await expect(maestro.locator('.sesion-nombre')).toHaveText(nombreMaestro)

      await maestro.goto('/contactos')

      await maestro.locator(
        `.bandeja-item[href="${rutaContacto}"]`,
      ).click()

      await expect(maestro.getByRole('heading', {
        name: `Conversación con ${nombreCliente}`,
      })).toBeVisible()
    })

    await test.step('Enviar y recibir un mensaje', async () => {
      await expect(cliente.getByText(
        'Actualización en tiempo real conectada.',
        { exact: true },
      )).toBeVisible()

      await expect(maestro.getByText(
        'Actualización en tiempo real conectada.',
        { exact: true },
      )).toBeVisible()
      // TA-09: limite de longitud del mensaje.
      const campoMensaje = cliente.locator('#mensaje-contenido')

      await campoMensaje.fill('a'.repeat(10_000))
      await expect(campoMensaje).toHaveValue('a'.repeat(2000))
      await cliente.getByLabel('Escribe un mensaje').fill(mensaje)

      await cliente.getByRole('button', {
        name: 'Enviar mensaje',
        exact: true,
      }).click()

      const burbuja = cliente.locator('.conversacion-burbuja').filter({
        hasText: mensaje,
      })

      await expect(burbuja).toContainText('Enviado')

      await expect(maestro.getByText(mensaje, {
        exact: true,
      })).toBeVisible()

      await expect(maestro.getByText(mensaje, {
        exact: true,
      })).toHaveCount(1)
            // TA-08: el mensaje debe mostrarse como texto literal.
      await expect(
        cliente.locator('[data-ta08="mensaje"]'),
      ).toHaveCount(0)

      await expect(
        maestro.locator('[data-ta08="mensaje"]'),
      ).toHaveCount(0)

      await maestro.reload()

      await expect(maestro.getByText(mensaje, {
        exact: true,
      })).toBeVisible()

      await expect(
        maestro.locator('[data-ta08="mensaje"]'),
      ).toHaveCount(0)
    })

    await test.step('Crear una solicitud de servicio', async () => {
      await cliente.getByRole('button', {
        name: 'Solicitar servicio',
        exact: true,
      }).click()

      await cliente.getByLabel('¿Qué necesitas?').fill(descripcion)

      // Fecha de hace 3 horas, expresada en la hora local del navegador.
      const fechaLocal = await cliente.evaluate(() => {
        const fecha = new Date(Date.now() - 3 * 60 * 60 * 1000)
        const ajustar = (n: number) => String(n).padStart(2, '0')

        return `${fecha.getFullYear()}-${ajustar(fecha.getMonth() + 1)}-${ajustar(fecha.getDate())}T${ajustar(fecha.getHours())}:${ajustar(fecha.getMinutes())}`
      })

      await cliente.getByLabel('Fecha y hora acordadas').fill(fechaLocal)

      await cliente.getByRole('button', {
        name: 'Enviar solicitud',
        exact: true,
      }).click()

      const solicitud = cliente.locator('article.solicitud').filter({
        hasText: descripcion,
      })

      await expect(solicitud).toHaveClass(/solicitud-pendiente/)
      await expect(solicitud).toBeVisible()
    })

    await test.step('Aceptar la solicitud como maestro', async () => {
      await maestro.reload()

      const solicitud = maestro.locator('article.solicitud').filter({
        hasText: descripcion,
      })

      await expect(solicitud).toHaveClass(/solicitud-pendiente/)

      await solicitud.getByRole('button', {
        name: 'Aceptar',
        exact: true,
      }).click()

      await expect(solicitud).toHaveClass(/solicitud-aceptada/)
    })

    await test.step('Marcar el servicio como realizado', async () => {
      const solicitud = maestro.locator('article.solicitud').filter({
        hasText: descripcion,
      })

      await solicitud.getByRole('button', {
        name: 'Marcar como realizado',
        exact: true,
      }).click()

      await expect(solicitud).toHaveClass(/solicitud-realizada/)
    })
        await test.step('Publicar una reseña como cliente', async () => {
      await cliente.reload()

      const solicitud = cliente.locator('article.solicitud').filter({
        hasText: descripcion,
      })

      await expect(solicitud).toHaveClass(/solicitud-realizada/)

      await solicitud.getByRole('link', {
        name: 'Dejar reseña',
        exact: true,
      }).click()

      await expect(cliente).toHaveURL(/\/resena\?solicitud=/)

      await expect(cliente.getByRole('heading', {
        name: 'Evalúa a Cristián Navarro Ortiz',
        exact: true,
      })).toBeVisible()

      await expect(cliente.getByText(descripcion, {
        exact: true,
      })).toBeVisible()

      const calificacion = cliente.getByRole('radio', {
        name: '5 estrellas: Excelente',
        exact: true,
      })

      await calificacion.check()
      await expect(calificacion).toBeChecked()
      // TA-09: limite de longitud de la resena.
      const campoComentario = cliente.locator('#resena-comentario')

      const limite = Number(
        await campoComentario.getAttribute('maxlength'),
      )

      expect(limite).toBeGreaterThan(0)
      expect(limite).toBeLessThanOrEqual(1000)

      await campoComentario.fill('a'.repeat(10_000))
      await expect(campoComentario).toHaveValue('a'.repeat(limite))
      await cliente.locator('#resena-comentario').fill(comentario)

      await cliente.getByRole('button', {
        name: 'Publicar reseña',
        exact: true,
      }).click()

      await expect(cliente.getByRole('heading', {
        name: '¡Gracias! Publicamos tu reseña',
        exact: true,
      })).toBeVisible()

      await expect(cliente.getByText(comentario, {
        exact: true,
      })).toBeVisible()
    })

    await test.step('Comprobar que la reseña quedó registrada', async () => {
      await cliente.reload()

      await expect(cliente.getByText(
        'Ya dejaste una reseña para este servicio. ¡Gracias!',
        { exact: true },
      )).toBeVisible()

      await expect(cliente.getByRole('button', {
        name: 'Publicar reseña',
        exact: true,
      })).toHaveCount(0)
    })
        await test.step('TA-08: comprobar el comentario en el perfil público', async () => {
      await cliente.goto(`/maestros/${maestroId}`)

      const textoResena = cliente.locator('.resena-texto').filter({
        hasText: comentario,
      })

      await expect(textoResena).toHaveText(comentario)

      await expect(
        cliente.locator('[data-ta08="resena"]'),
      ).toHaveCount(0)

      await cliente.reload()

      await expect(textoResena).toHaveText(comentario)

      await expect(
        cliente.locator('[data-ta08="resena"]'),
      ).toHaveCount(0)
    })
  } finally {
    await contextoMaestro.close()
  }
})
