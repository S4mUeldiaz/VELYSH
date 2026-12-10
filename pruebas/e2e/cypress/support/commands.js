// Comando personalizado: inicia sesión por la pantalla de login, como un usuario real.
// Las cuentas se leen de cypress.env.json (rol: 'admin' o 'cliente').
Cypress.Commands.add('iniciarSesion', (rol) => {
  const correo = Cypress.env(rol === 'admin' ? 'ADMIN_CORREO' : 'CLIENTE_CORREO')
  const password = Cypress.env(rol === 'admin' ? 'ADMIN_PASSWORD' : 'CLIENTE_PASSWORD')
  if (!correo || !password) throw new Error(`Faltan las credenciales de ${rol} en pruebas/e2e/cypress.env.json`)

  cy.visit('/login')
  cy.get('#correo').type(correo)
  cy.get('#password').type(password, { log: false }) // la contraseña no aparece en el video
  cy.get('button[type="submit"]').click()
})
