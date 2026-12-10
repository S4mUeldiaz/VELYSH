// Nivel 1 – Pruebas unitarias (frontend)
// Componentes de React aislados: EstadoVacio y BadgeAcento (velyshFrontend/src/components/shared)
import { render, screen, fireEvent } from '@testing-library/react'
import EstadoVacio from '../../../../velyshFrontend/src/components/shared/EstadoVacio.jsx'
import BadgeAcento from '../../../../velyshFrontend/src/components/shared/BadgeAcento.jsx'

describe('Nivel 1: Unitarias frontend – componentes', () => {
  test('UT-12 EstadoVacio muestra el mensaje y el botón "Limpiar filtros" ejecuta la acción', () => {
    const onLimpiar = jest.fn()
    render(<EstadoVacio titulo="Sin resultados" subtitulo="Prueba otro filtro" onLimpiar={onLimpiar} />)

    expect(screen.getByText('Sin resultados')).toBeInTheDocument()
    expect(screen.getByText('Prueba otro filtro')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(onLimpiar).toHaveBeenCalledTimes(1)
  })

  test('UT-13 EstadoVacio no muestra el botón si no recibe la acción', () => {
    render(<EstadoVacio titulo="Sin resultados" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('UT-14 BadgeAcento muestra el texto con su clase', () => {
    render(<BadgeAcento texto="Stock bajo" />)
    const badge = screen.getByText('Stock bajo')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass('badge-acento')
  })
})
