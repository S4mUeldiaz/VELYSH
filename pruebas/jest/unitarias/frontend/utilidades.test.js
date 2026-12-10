// Nivel 1 – Pruebas unitarias (frontend)
// Funciones de velyshFrontend/src/utils: colores, imágenes y productos nuevos.
import { getColorHex } from '../../../../velyshFrontend/src/utils/colores.js'
import { obtenerImagenPrincipal, PLACEHOLDER_PRODUCTO } from '../../../../velyshFrontend/src/utils/imagenes.js'
import { esProductoNuevo } from '../../../../velyshFrontend/src/utils/producto.js'

const DIA = 24 * 60 * 60 * 1000

describe('Nivel 1: Unitarias frontend – utilidades', () => {
  test('UT-09 getColorHex traduce el nombre del color sin importar mayúsculas ni espacios', () => {
    expect(getColorHex('Rojo ')).toBe('#e63946')
    expect(getColorHex('NEGRO')).toBe('#111111')
    expect(getColorHex(null)).toBe('#9a9a9a') // sin color: gris por defecto
  })

  test('UT-10 obtenerImagenPrincipal elige la imagen de menor orden o el placeholder', () => {
    const producto = { imagenes_producto: [
      { url_imagen: 'b.jpg', orden: 2 },
      { url_imagen: 'a.jpg', orden: 1 },
    ] }
    expect(obtenerImagenPrincipal(producto)).toBe('a.jpg')
    expect(obtenerImagenPrincipal({ imagenes_producto: [] })).toBe(PLACEHOLDER_PRODUCTO)
  })

  test('UT-11 esProductoNuevo marca como nuevo solo lo creado en los últimos 30 días', () => {
    expect(esProductoNuevo(new Date(Date.now() - 10 * DIA).toISOString())).toBe(true)
    expect(esProductoNuevo(new Date(Date.now() - 40 * DIA).toISOString())).toBe(false)
    expect(esProductoNuevo(null)).toBe(false)
  })
})
