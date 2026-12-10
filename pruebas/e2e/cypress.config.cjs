// Configuración de Cypress para VELYSH (pruebas de sistema y aceptación).
// Basada en la guía del profesor (pasos 04 y 11), con dos cambios:
//  - video: true  → Cypress graba un .mp4 por cada archivo de prueba (evidencia).
//  - vive en pruebas/e2e, así no se toca el package.json de velyshFrontend.
const { defineConfig } = require('cypress')
const fs = require('fs')
const path = require('path')
const { merge } = require('mochawesome-merge')
const marge = require('mochawesome-report-generator')

const carpetaJson = path.join(__dirname, '..', 'reportes', 'cypress', 'json')
const carpetaHtml = path.join(__dirname, '..', 'reportes', 'cypress')

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173', // frontend con "npm run dev" en velyshFrontend
    specPattern: 'cypress/e2e/**/*.cy.js',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 10000,
    retries: { runMode: 1, openMode: 0 },

    // Evidencia: video de cada archivo de prueba y captura si algo falla
    video: true,
    videosFolder: 'cypress/videos',
    screenshotOnRunFailure: true,
    screenshotsFolder: 'cypress/screenshots',

    // Reporte HTML (mochawesome): un JSON por archivo y al final se unen en un HTML
    reporter: 'mochawesome',
    reporterOptions: { reportDir: carpetaJson, overwrite: false, html: false, json: true },

    setupNodeEvents(on, config) {
      on('before:run', () => {
        fs.rmSync(carpetaJson, { recursive: true, force: true }) // limpia reportes anteriores
      })
      on('after:run', async () => {
        const archivos = fs.existsSync(carpetaJson) ? fs.readdirSync(carpetaJson).filter((f) => f.endsWith('.json')) : []
        if (archivos.length === 0) return
        // El patrón glob necesita "/" (en Windows path.join usa "\", que glob toma como escape)
        const patron = path.join(carpetaJson, '*.json').split(path.sep).join('/')
        const reporte = await merge({ files: [patron] })
        await marge.create(reporte, {
          reportDir: carpetaHtml,
          reportFilename: 'reporte-cypress.html',
          reportTitle: 'VELYSH – Pruebas de sistema y aceptación (Cypress)',
          inline: true,
        })
        console.log('Reporte HTML de Cypress: pruebas/reportes/cypress/reporte-cypress.html')
      })
      return config
    },
  },
})
