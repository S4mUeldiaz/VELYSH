// Babel solo se usa en las pruebas: traduce import/export y JSX para que Jest
// pueda leer el código de velyshBackend y velyshFrontend sin modificarlo.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
}
