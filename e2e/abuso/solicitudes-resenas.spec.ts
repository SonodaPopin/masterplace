
import { test, expect } from '@playwright/test'

test('TA-02 y TA-04: restricciones de reseñas y realización de servicios', async ({
  page: cliente,
  browser,
}) => {
  test.setTimeout(90_000)

  const identificador = Date.now()
  const nombreCliente = `Cliente Abuso ${identificador}`
  const correoCliente = `cliente.abuso.${identificador}@example.com`
  const contrasenaCliente = 'PruebaE2E2026'

  const maestroId = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'
  const nombreMaestro = 'Cristián Navarro Ortiz'
  const descripcion = `Servicio de prueba TA-02 y TA-04 ${identificador}`

  const contextoMaestro = await browser.newContext({
    baseURL: 'http://127.0.0.1:3000',
  })

  const maestro = await contextoMaestro.newPage()

  try {
    await test.step('Registrar un cliente', async () => {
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

    await test.step('TA-02: comprobar restricción sin solicitud', async () => {
      await cliente.goto(`${rutaContacto}/resena`)

      await expect(cliente.getByRole('alert').filter({
        hasText: 'Para dejar una reseña, abre la conversación',
      })).toBeVisible()

      await expect(cliente.locator('.resena-formulario')).toHaveCount(0)

      await cliente.goto(rutaContacto)
    })

    await test.step('Crear una solicitud de hace una hora', async () => {
      await cliente.getByRole('button', {
        name: 'Solicitar servicio',
        exact: true,
      }).click()

      await cliente.getByLabel('¿Qué necesitas?').fill(descripcion)

      const fechaLocal = await cliente.evaluate(() => {
        const fecha = new Date(Date.now() - 60 * 60 * 1000)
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

      await expect(solicitud).toBeVisible()
      await expect(solicitud).toHaveClass(/solicitud-pendiente/)
    })

    const tarjetaCliente = cliente.locator('article.solicitud').filter({
      hasText: descripcion,
    })

    const idTarjeta = await tarjetaCliente.getAttribute('id')
    const solicitudId = idTarjeta?.split('-tarjeta-')[1]

    expect(solicitudId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )

    const rutaResena = `${rutaContacto}/resena?solicitud=${solicitudId}`

    await test.step('TA-02: comprobar restricción con solicitud pendiente', async () => {
      await expect(tarjetaCliente.getByRole('link', {
        name: 'Dejar reseña',
      })).toHaveCount(0)

      await cliente.goto(rutaResena)

      await expect(cliente.getByRole('alert').filter({
        hasText: 'Podrás dejar la reseña cuando el servicio esté marcado como realizado.',
      })).toBeVisible()

      await expect(cliente.locator('.resena-formulario')).toHaveCount(0)

      await cliente.goto(rutaContacto)
    })

    await test.step('Iniciar sesión como maestro y aceptar la solicitud', async () => {
      await maestro.goto('/ingresar')

      await maestro.locator('#correo').fill('maestro17@masterplace.test')
      await maestro.locator('#contrasena').fill('Masterplace-dev-2026')

      await maestro.getByRole('button', {
        name: 'Ingresar',
        exact: true,
      }).click()

      await expect(maestro.locator('.sesion-rol')).toHaveText('Maestro')

      await maestro.goto(rutaContacto)

      await expect(maestro.getByRole('heading', {
        name: `Conversación con ${nombreCliente}`,
      })).toBeVisible()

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

    await test.step('TA-04: comprobar la restricción de dos horas', async () => {
      await cliente.reload()

      for (const pagina of [cliente, maestro]) {
        const solicitud = pagina.locator('article.solicitud').filter({
          hasText: descripcion,
        })

        await expect(solicitud).toHaveClass(/solicitud-aceptada/)

        await expect(solicitud.getByText(
          /Podrás marcarlo como realizado desde/,
        )).toBeVisible()

        await expect(solicitud.getByRole('button', {
          name: 'Marcar como realizado',
          exact: true,
        })).toHaveCount(0)
      }
    })

    await test.step('TA-02: comprobar restricción con solicitud aceptada', async () => {
      await expect(tarjetaCliente.getByRole('link', {
        name: 'Dejar reseña',
      })).toHaveCount(0)

      await cliente.goto(rutaResena)

      await expect(cliente.getByRole('alert').filter({
        hasText: 'Podrás dejar la reseña cuando el servicio esté marcado como realizado.',
      })).toBeVisible()

      await expect(cliente.locator('.resena-formulario')).toHaveCount(0)

      await cliente.goto(rutaContacto)

      await expect(tarjetaCliente).toHaveClass(/solicitud-aceptada/)
    })
  } finally {
    await contextoMaestro.close()
  }
})
