// Utilidades compartidas por las pruebas de integración y funcionales.
// Las pruebas le hablan al backend ENCENDIDO (API_URL), así no hay que modificar
// velyshBackend/src/index.js para exportar la app.
import request from 'supertest'

export const API_URL = process.env.API_URL || 'http://localhost:3001'
export const api = () => request(API_URL)

export function credencialesCliente() {
  const correo = process.env.TEST_CLIENTE_CORREO
  const password = process.env.TEST_CLIENTE_PASSWORD
  if (!correo || !password) {
    throw new Error('Faltan TEST_CLIENTE_CORREO y TEST_CLIENTE_PASSWORD en pruebas/jest/.env.test')
  }
  return { correo, password }
}

// Inicia sesión con la cuenta de cliente de prueba y devuelve la cookie del token
export async function cookieCliente() {
  const res = await api().post('/api/auth/login').send(credencialesCliente())
  if (res.status !== 200) throw new Error(`No se pudo iniciar sesión con la cuenta de prueba (HTTP ${res.status})`)
  return res.headers['set-cookie']
}
