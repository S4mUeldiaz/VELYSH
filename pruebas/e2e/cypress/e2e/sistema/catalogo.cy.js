// Nivel 4 – Pruebas de sistema (Cypress, E2E)

describe('Nivel 4: Sistema – Catálogo', () => {
  it('ST-05 (CP-RF09-02) El catálogo carga los productos desde la base de datos', () => {
    cy.visit('/catalogo')
    cy.get('.catalogo-title').should('contain', 'Catálogo')
    // should(...) reintenta hasta que lleguen los datos (al inicio el texto dice "0 productos")
    cy.get('.catalogo-sub').should(($p) => {
      const cantidad = parseInt($p.text(), 10) // "12 productos encontrados" → 12
      expect(cantidad, 'productos encontrados').to.be.greaterThan(0)
    })
  })
})
