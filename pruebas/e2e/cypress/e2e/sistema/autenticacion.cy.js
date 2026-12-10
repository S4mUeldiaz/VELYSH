// Nivel 4 – Pruebas de sistema (Cypress, E2E)
// El frontend (React), el backend (Express) y Supabase funcionando juntos, como los usa una persona.

describe('Nivel 4: Sistema – Autenticación y rutas protegidas', () => {
  it('ST-01 (CP-RF03-10) Un administrador inicia sesión y llega al panel', () => {
    cy.iniciarSesion('admin')
    cy.url().should('include', '/admin/dashboard')
    cy.get('.navbar-admin-logout').should('be.visible')
  })

  it('ST-02 (CP-RF03-10) Un cliente inicia sesión y llega al inicio de la tienda', () => {
    cy.iniciarSesion('cliente')
    cy.url().should('include', '/home')
    cy.get('.navbar-admin-logout').should('not.exist')
  })

  it('ST-03 (RF03) Con una contraseña incorrecta se muestra el error y no entra', () => {
    cy.visit('/login')
    cy.get('#correo').type(Cypress.env('CLIENTE_CORREO'))
    cy.get('#password').type('ContraseñaIncorrecta999')
    cy.get('button[type="submit"]').click()

    cy.get('.login-error').should('be.visible').and('contain', 'Credenciales incorrectas')
    cy.url().should('include', '/login')
  })

  it('ST-04 (RF08) Un visitante sin sesión que abre /admin/productos es enviado al login', () => {
    cy.visit('/admin/productos')
    cy.url().should('include', '/login')
  })
})
