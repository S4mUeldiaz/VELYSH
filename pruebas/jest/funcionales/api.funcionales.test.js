// Nivel 3 – Pruebas funcionales (caja negra, Jest + Supertest)
// Se prueba el requisito desde afuera: se envía la petición y se revisa la respuesta.
// Todas son peticiones que el sistema debe RECHAZAR, así que no escriben nada en la base real.
import { api, credencialesCliente, cookieCliente } from '../apoyo.js'

describe('Nivel 3: Funcionales – reglas de negocio y seguridad', () => {
  test('FT-01 (RF03) El login con contraseña incorrecta se rechaza con 401', async () => {
    const res = await api().post('/api/auth/login')
      .send({ correo: credencialesCliente().correo, password: 'ContraseñaIncorrecta999' })

    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Credenciales incorrectas')
    expect(res.headers['set-cookie']).toBeUndefined()
  })

  test('FT-02 (RF01) El registro rechaza una cédula de 5 dígitos con 400', async () => {
    const res = await api().post('/api/auth/registro').send({
      numero_documento: '12345', id_tipo_documento: 1, nombre: 'Prueba', apellido: 'Funcional',
      correo: 'no.se.crea@prueba.com', telefono: '3001234567', password: 'Clave12345',
    })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('La cédula de ciudadanía debe tener entre 6 y 10 dígitos')
  })

  test('FT-03 (RF08) Crear una talla sin iniciar sesión se rechaza con 401', async () => {
    const res = await api().post('/api/tallas').send({ talla: '99', orden: 99 })

    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token requerido')
  })

  test('FT-04 (RF08) Un cliente no puede crear tallas: 403 por rol', async () => {
    const cookie = await cookieCliente()
    const res = await api().post('/api/tallas').set('Cookie', cookie).send({ talla: '99', orden: 99 })

    expect(res.status).toBe(403)
    expect(res.body.error).toBe('No tienes permisos para esta acción')
  })

  test('FT-05 (RF08) Un token falsificado no da acceso: 403', async () => {
    const res = await api().get('/api/auth/yo').set('Authorization', 'Bearer token.falso.123')

    expect(res.status).toBe(403)
    expect(res.body.error).toBe('Token inválido o expirado')
  })
})
