// Nivel 1 – Pruebas unitarias (backend)
// Middlewares: verificarToken y verificarRol (velyshBackend/src/middlewares/auth.middleware.js)
// Se simulan los objetos req, res y next de Express; no se levanta el servidor.
import jwt from 'jsonwebtoken'
import { verificarToken, verificarRol } from '../../../../velyshBackend/src/middlewares/auth.middleware.js'

process.env.JWT_SECRET = 'secreto_solo_para_pruebas'

// res falso: guarda el código y el JSON que el middleware intente enviar
function crearRes() {
  const res = {}
  res.status = jest.fn(() => res)
  res.json = jest.fn(() => res)
  return res
}

describe('Nivel 1: Unitarias backend – middlewares de autenticación', () => {
  test('UT-05 verificarToken rechaza una petición sin token (401)', () => {
    const req = { headers: {}, cookies: {} }
    const res = crearRes()
    const next = jest.fn()

    verificarToken(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: 'Token requerido' })
    expect(next).not.toHaveBeenCalled()
  })

  test('UT-06 verificarToken acepta un token válido de la cookie y deja pasar (next)', () => {
    const token = jwt.sign({ numero_documento: '1012345678', rol: 'cliente' }, process.env.JWT_SECRET, { expiresIn: '1h' })
    const req = { headers: {}, cookies: { token } }
    const res = crearRes()
    const next = jest.fn()

    verificarToken(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(req.usuario.rol).toBe('cliente')
    expect(res.status).not.toHaveBeenCalled()
  })

  test('UT-07 verificarToken rechaza un token falsificado o vencido (403)', () => {
    const falso = jwt.sign({ rol: 'admin' }, 'otra_clave')
    const vencido = jwt.sign({ rol: 'cliente', exp: Math.floor(Date.now() / 1000) - 3600 }, process.env.JWT_SECRET)

    for (const token of [falso, vencido]) {
      const res = crearRes()
      const next = jest.fn()
      verificarToken({ headers: { authorization: `Bearer ${token}` }, cookies: {} }, res, next)
      expect(res.status).toHaveBeenCalledWith(403)
      expect(next).not.toHaveBeenCalled()
    }
  })

  test('UT-08 verificarRol("admin") bloquea a un cliente (403) y deja pasar a un admin', () => {
    const soloAdmin = verificarRol('admin')

    const resCliente = crearRes()
    const nextCliente = jest.fn()
    soloAdmin({ usuario: { rol: 'cliente' } }, resCliente, nextCliente)
    expect(resCliente.status).toHaveBeenCalledWith(403)
    expect(nextCliente).not.toHaveBeenCalled()

    const nextAdmin = jest.fn()
    soloAdmin({ usuario: { rol: 'admin' } }, crearRes(), nextAdmin)
    expect(nextAdmin).toHaveBeenCalledTimes(1)
  })
})
