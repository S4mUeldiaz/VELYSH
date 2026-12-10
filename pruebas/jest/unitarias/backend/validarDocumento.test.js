// Nivel 1 – Pruebas unitarias (backend)
// Función: validarNumeroDocumento (velyshBackend/src/utils/validarDocumento.js)
// Se prueba la función aislada: sin servidor, sin base de datos.
import { validarNumeroDocumento } from '../../../../velyshBackend/src/utils/validarDocumento.js'

const CC = 1 // cédula de ciudadanía: solo números, de 6 a 10 dígitos

describe('Nivel 1: Unitarias backend – validarNumeroDocumento', () => {
  test('UT-01 Acepta una cédula en los valores límite válidos (6 y 10 dígitos)', () => {
    expect(validarNumeroDocumento('123456', CC)).toEqual({ valido: true, mensaje: '' })
    expect(validarNumeroDocumento('1234567890', CC)).toEqual({ valido: true, mensaje: '' })
  })

  test('UT-02 Rechaza una cédula con letras', () => {
    const r = validarNumeroDocumento('12ab5678', CC)
    expect(r.valido).toBe(false)
    expect(r.mensaje).toBe('La cédula de ciudadanía solo puede contener números')
  })

  test('UT-03 Rechaza una cédula fuera de los límites (5 y 11 dígitos)', () => {
    const esperado = 'La cédula de ciudadanía debe tener entre 6 y 10 dígitos'
    expect(validarNumeroDocumento('12345', CC).mensaje).toBe(esperado)
    expect(validarNumeroDocumento('12345678901', CC).mensaje).toBe(esperado)
  })

  test('UT-04 Rechaza un tipo de documento inexistente y un número vacío', () => {
    expect(validarNumeroDocumento('123456', 99).mensaje).toBe('Selecciona un tipo de documento válido')
    expect(validarNumeroDocumento('', CC).mensaje).toBe('El número de documento es obligatorio')
  })
})
