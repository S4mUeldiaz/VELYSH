// Nivel 5 – Pruebas de aceptación (Cypress)
// Verifican los criterios de aceptación tal como los espera el cliente (la tienda).
// No crean pedidos ni usuarios: el carrito se arma en el navegador y no se paga.

const CARRITO = [
  { id_stock: 900001, id_producto: 1, nombre: 'Producto de prueba A', precio: 100000, color: 'negro', talla: '40', cantidad: 2, imagen: '' },
  { id_stock: 900002, id_producto: 2, nombre: 'Producto de prueba B', precio: 80000, color: 'blanco', talla: '38', cantidad: 1, imagen: '' },
]
const soloNumeros = (texto) => texto.replace(/\D/g, '') // "$280.000" o "$280,000" → "280000"

describe('Nivel 5: Aceptación – Criterios de las historias de usuario', () => {
  it('AT-01 (CP-RF08-14) Un cliente que escribe /admin/dashboard no ve el panel de administrador', () => {
    cy.iniciarSesion('cliente')
    cy.url().should('include', '/home')

    cy.visit('/admin/dashboard')
    cy.url().should('include', '/home')
    cy.get('.navbar-admin-logout').should('not.exist')
  })

  it('AT-02 (CP-RF14.4-01) El subtotal del carrito es la suma exacta: 2 × 100.000 + 1 × 80.000 = 280.000', () => {
    cy.visit('/carrito', {
      onBeforeLoad(win) { win.sessionStorage.setItem('carrito', JSON.stringify(CARRITO)) },
    })
    cy.get('.carrito-item').should('have.length', 2)
    cy.get('.carrito-resumen-row').first().should('contain', '2 producto(s)')
    cy.get('.carrito-total span').last().invoke('text').then((t) => expect(soloNumeros(t)).to.eq('280000'))
  })

  it('AT-03 (RF15) Un visitante con productos en el carrito debe iniciar sesión o registrarse para comprar', () => {
    cy.visit('/carrito', {
      onBeforeLoad(win) { win.sessionStorage.setItem('carrito', JSON.stringify(CARRITO)) },
    })
    cy.get('.carrito-cta-invitado').should('be.visible').and('contain', 'Inicia sesión o regístrate para continuar')
    cy.get('.carrito-btn-login').should('have.attr', 'href', '/login')
    cy.get('.carrito-btn-registro').should('have.attr', 'href', '/register')
  })

  it('AT-04 (RF03) La sesión del administrador se mantiene al recargar la página', () => {
    cy.iniciarSesion('admin')
    cy.url().should('include', '/admin/dashboard')

    cy.visit('/admin/productos')
    cy.contains('h1', 'PRODUCTOS').should('be.visible')
    cy.reload()
    cy.url().should('include', '/admin/productos')
    cy.contains('h1', 'PRODUCTOS').should('be.visible')
  })

  it('AT-05 (CP-RF05-04) Al cerrar sesión, el panel de administrador deja de estar disponible', () => {
    cy.intercept('POST', '**/auth/logout').as('logout')
    cy.iniciarSesion('admin')
    cy.url().should('include', '/admin/dashboard')

    cy.get('.navbar-admin-logout').click()
    cy.wait('@logout').its('response.statusCode').should('eq', 200)
    cy.url().should('include', '/login')

    cy.visit('/admin/dashboard')
    cy.url().should('include', '/login')
    cy.window().then((win) => expect(win.sessionStorage.getItem('usuario')).to.be.null)
  })
})
