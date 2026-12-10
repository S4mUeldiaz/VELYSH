import './commands.js'

// Un error de JavaScript de la app no debe detener la prueba (igual que en la guía del profesor)
Cypress.on('uncaught:exception', () => false)
