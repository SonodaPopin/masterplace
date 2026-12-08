import { test, expect } from '@playwright/test'
import { crearClienteLocal } from '../helpers/supabase-local'

test('TA-05: un tercero no puede leer conversaciones ajenas', async () => {
  const cliente = crearClienteLocal()
  const maestro = crearClienteLocal()
  const tercero = crearClienteLocal()

  const contrasena = 'Masterplace-dev-2026'
  const maestroId = '11b40d8e-b788-5a1e-b9a3-e0d8d513e2f1'

  let clienteId: string
  let contactoId: string
  let solicitudId: string

  const mensaje = `Mensaje ficticio TA-05 ${Date.now()}`

  await test.step('Autenticar tres usuarios independientes', async () => {
    const accesoCliente = await cliente.auth.signInWithPassword({
      email: 'cliente01@masterplace.test',
      password: contrasena,
    })

    const accesoMaestro = await maestro.auth.signInWithPassword({
      email: 'maestro17@masterplace.test',
      password: contrasena,
    })

    const accesoTercero = await tercero.auth.signInWithPassword({
      email: 'cliente02@masterplace.test',
      password: contrasena,
    })

    expect(accesoCliente.error).toBeNull()
    expect(accesoMaestro.error).toBeNull()
    expect(accesoTercero.error).toBeNull()

    clienteId = accesoCliente.data.user!.id

    expect(accesoMaestro.data.user!.id).toBe(maestroId)
    expect(accesoTercero.data.user!.id).not.toBe(clienteId)
    expect(accesoTercero.data.user!.id).not.toBe(maestroId)
  })

  await test.step('Preparar una conversación ficticia', async () => {
    const contacto = await cliente.rpc(
      'crear_o_reutilizar_contacto',
      { p_maestro_id: maestroId },
    )

    expect(contacto.error).toBeNull()
    expect(typeof contacto.data).toBe('string')

    contactoId = contacto.data

    const envio = await cliente.from('mensajes').insert({
      contacto_id: contactoId,
      emisor_id: clienteId,
      contenido: mensaje,
    })

    expect(envio.error).toBeNull()

    // Reutilizar una solicitud existente permite repetir la prueba.
    const existentes = await cliente
      .from('solicitudes_servicio')
      .select('id')
      .eq('contacto_id', contactoId)
      .limit(1)

    expect(existentes.error).toBeNull()

    if (existentes.data?.length) {
      solicitudId = existentes.data[0].id
    } else {
      const solicitud = await cliente.rpc('crear_solicitud', {
        p_contacto_id: contactoId,
        p_descripcion: 'Servicio ficticio TA-05',
        p_fecha_acordada: new Date(
          Date.now() + 24 * 60 * 60 * 1000,
        ).toISOString(),
      })

      expect(solicitud.error).toBeNull()
      expect(typeof solicitud.data).toBe('string')

      solicitudId = solicitud.data
    }
  })

  await test.step('Comprobar el acceso de los participantes', async () => {
    for (const participante of [cliente, maestro]) {
      const contacto = await participante
        .from('contactos')
        .select('id')
        .eq('id', contactoId)

      expect(contacto.error).toBeNull()
      expect(contacto.data).toHaveLength(1)

      const mensajes = await participante
        .from('mensajes')
        .select('contenido')
        .eq('contacto_id', contactoId)
        .eq('contenido', mensaje)

      expect(mensajes.error).toBeNull()
      expect(mensajes.data).toHaveLength(1)

      const solicitud = await participante
        .from('solicitudes_servicio')
        .select('id')
        .eq('id', solicitudId)

      expect(solicitud.error).toBeNull()
      expect(solicitud.data).toHaveLength(1)
    }
  })

  await test.step('Comprobar el aislamiento del tercer usuario', async () => {
    const contacto = await tercero
      .from('contactos')
      .select('id')
      .eq('id', contactoId)

    expect(contacto.error).toBeNull()
    expect(contacto.data).toEqual([])

    const mensajes = await tercero
      .from('mensajes')
      .select('id, contenido')
      .eq('contacto_id', contactoId)

    expect(mensajes.error).toBeNull()
    expect(mensajes.data).toEqual([])

    const solicitudes = await tercero
      .from('solicitudes_servicio')
      .select('id, descripcion')
      .eq('contacto_id', contactoId)

    expect(solicitudes.error).toBeNull()
    expect(solicitudes.data).toEqual([])
  })
})
