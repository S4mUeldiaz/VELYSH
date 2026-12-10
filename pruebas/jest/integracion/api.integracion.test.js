// Nivel 2 – Pruebas de integración (Jest + Supertest)
// Prueban que la ruta, el middleware, el controlador y Supabase funcionen JUNTOS.
// Solo hacen lecturas e inicio de sesión: no crean ni borran datos en la base real.
import { api, credencialesCliente } from '../apoyo.js'

describe('Nivel 2: Integración – Rutas + Controladores + Supabase', () => {
  let producto
  let cookie

  test('IT-01 GET /api/productos devuelve el catálogo desde Supabase', async () => {
    const res = await api().get('/api/productos')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    producto = res.body[0]
    expect(producto).toHaveProperty('id_producto')
    expect(producto).toHaveProperty('nombre')
    expect(producto).toHaveProperty('precio')
  })

  test('IT-02 GET /api/productos/:id devuelve el mismo producto', async () => {
    const res = await api().get(`/api/productos/${producto.id_producto}`)

    expect(res.status).toBe(200)
    expect(res.body.id_producto).toBe(producto.id_producto)
    expect(res.body.nombre).toBe(producto.nombre)
  })

  test('IT-03 GET /api/stock/producto/:id devuelve el stock con su id_talla', async () => {
    const res = await api().get(`/api/stock/producto/${producto.id_producto}`)

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    for (const fila of res.body) expect(fila).toHaveProperty('id_talla')
  })

  test('IT-04 POST /api/auth/login (Supabase Auth + JWT) crea la cookie httpOnly', async () => {
    const res = await api().post('/api/auth/login').send(credencialesCliente())

    expect(res.status).toBe(200)
    expect(res.body.usuario.correo).toBe(credencialesCliente().correo)
    cookie = res.headers['set-cookie']
    expect(cookie.join(';')).toMatch(/token=.+/)
    expect(cookie.join(';')).toMatch(/HttpOnly/i)
  })

  test('IT-05 GET /api/auth/yo con la cookie devuelve el usuario de la sesión', async () => {
    const res = await api().get('/api/auth/yo').set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body.usuario.correo).toBe(credencialesCliente().correo)
    expect(res.body.usuario.roles.nombre_rol).toBe('cliente')
  })
})
