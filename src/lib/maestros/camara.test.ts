import { describe, expect, it } from 'vitest'
import { camaraBloqueada, MENSAJES_CAMARA, problemaCamara, PROPORCION_CEDULA, recorteDelMarco } from './camara'

describe('recorteDelMarco', () => {
  it('sin margen y con el video del mismo tamaño que la vista, recorta justo el marco', () => {
    const video = { ancho: 1000, alto: 800 }
    const marco = { x: 100, y: 200, ancho: 600, alto: 300 }
    expect(recorteDelMarco(video, video, marco, 0)).toEqual(marco)
  })

  it('convierte a píxeles del video cuando se muestra más chico', () => {
    // Video 1920 × 1080 mostrado en 960 × 540: todo se multiplica por 2.
    const recorte = recorteDelMarco({ ancho: 1920, alto: 1080 }, { ancho: 960, alto: 540 }, { x: 100, y: 50, ancho: 400, alto: 250 }, 0)
    expect(recorte).toEqual({ x: 200, y: 100, ancho: 800, alto: 500 })
  })

  it('celular vertical: el video llena el alto y se cortan los costados', () => {
    // Video vertical 1080 × 1920 en una pantalla de 375 × 812: escala 812/1920 y se cortan unos 0,9 px por lado.
    const video = { ancho: 1080, alto: 1920 }
    const vista = { ancho: 375, alto: 812 }
    const marco = { x: 22.5, y: 300, ancho: 330, alto: 330 / PROPORCION_CEDULA }
    const recorte = recorteDelMarco(video, vista, marco, 0)
    const escala = 812 / 1920
    const corte = (375 - 1080 * escala) / 2
    expect(recorte.x).toBe(Math.floor((22.5 - corte) / escala))
    expect(recorte.y).toBe(Math.floor(300 / escala))
    // La cédula sale de unos 780 px de ancho: suficiente para leer el nombre y el RUN.
    expect(recorte.ancho).toBeGreaterThan(775)
    expect(recorte.ancho / recorte.alto).toBeCloseTo(PROPORCION_CEDULA, 1)
  })

  it('el margen agranda por igual cada lado y mantiene la proporción', () => {
    const video = { ancho: 1000, alto: 1000 }
    const sin = recorteDelMarco(video, video, { x: 200, y: 300, ancho: 500, alto: 300 }, 0)
    const con = recorteDelMarco(video, video, { x: 200, y: 300, ancho: 500, alto: 300 }, 0.1)
    expect(con).toEqual({ x: 150, y: 270, ancho: 600, alto: 360 })
    expect(con.ancho / con.alto).toBeCloseTo(sin.ancho / sin.alto, 5)
  })

  it('nunca se sale del video', () => {
    const video = { ancho: 640, alto: 480 }
    const recorte = recorteDelMarco(video, video, { x: -50, y: -20, ancho: 800, alto: 600 })
    expect(recorte).toEqual({ x: 0, y: 0, ancho: 640, alto: 480 })
  })

  it('redondea hacia afuera: no pierde bordes de la cédula', () => {
    const recorte = recorteDelMarco({ ancho: 300, alto: 300 }, { ancho: 200, alto: 200 }, { x: 10.2, y: 10.2, ancho: 50.3, alto: 30.3 }, 0)
    expect(recorte.x).toBe(15)
    expect(recorte.y).toBe(15)
    expect(recorte.x + recorte.ancho).toBe(Math.ceil((10.2 + 50.3) * 1.5))
  })
})

describe('problemaCamara', () => {
  it('reconoce los errores de getUserMedia', () => {
    const casos: [string, ReturnType<typeof problemaCamara>][] = [
      ['NotAllowedError', 'sin_permiso'],
      ['SecurityError', 'sin_permiso'],
      ['NotFoundError', 'sin_camara'],
      ['OverconstrainedError', 'sin_camara'],
      ['NotReadableError', 'ocupada'],
      ['AbortError', 'ocupada'],
      ['TypeError', 'no_disponible'],
    ]
    for (const [nombre, problema] of casos) expect(problemaCamara(new DOMException('x', nombre))).toBe(problema)
    expect(problemaCamara(new TypeError('mediaDevices is undefined'))).toBe('no_disponible')
  })

  it('cualquier otra cosa es un problema genérico', () => {
    for (const error of [new Error('x'), 'texto', null, undefined, { name: 42 }]) expect(problemaCamara(error)).toBe('otro')
  })

  it('cada problema tiene un mensaje que ofrece elegir una foto', () => {
    for (const mensaje of Object.values(MENSAJES_CAMARA)) expect(mensaje).toMatch(/foto/)
  })

  it('esconde la cámara solo cuando volver a intentarlo no serviría', () => {
    expect(camaraBloqueada('sin_permiso')).toBe(true)
    expect(camaraBloqueada('sin_camara')).toBe(true)
    expect(camaraBloqueada('no_disponible')).toBe(true)
    expect(camaraBloqueada('ocupada')).toBe(false)
    expect(camaraBloqueada('otro')).toBe(false)
  })
})
