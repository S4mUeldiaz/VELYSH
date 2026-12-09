import { useMemo } from "react"
import { obtenerImagenPrincipal } from "./imagenes"

const INTERVALOS_BANNER = [10, 8, 12]
export function useCategoriasConImagen(categorias, productos) {
  return useMemo(() => {
    return categorias
      .map(categoria => {
        const productoConImagen = productos.find(
          p => p.id_categoria === categoria.id_categoria && p.imagenes_producto?.length > 0
        )
        return productoConImagen
          ? { categoria, imagen: obtenerImagenPrincipal(productoConImagen) }
          : null
      })
      .filter(Boolean)
  }, [categorias, productos])
}

export function useProductosConBanners(productos, categoriasConImagen) {
  return useMemo(() => {
    if (categoriasConImagen.length === 0) {
      return productos.map(producto => ({ tipo: 'producto', producto }))
    }

    const resultado = []
    let intervaloIdx = 0
    let desdeBanner = 0

    productos.forEach(producto => {
      resultado.push({ tipo: 'producto', producto })
      desdeBanner++

      const umbral = INTERVALOS_BANNER[intervaloIdx % INTERVALOS_BANNER.length]
      if (desdeBanner >= umbral) {
        const { categoria, imagen } = categoriasConImagen[intervaloIdx % categoriasConImagen.length]
        resultado.push({ tipo: 'bannerCategoria', id: `banner-${resultado.length}`, categoria, imagen })
        desdeBanner = 0
        intervaloIdx++
      }
    })

    return resultado
  }, [productos, categoriasConImagen])
}
