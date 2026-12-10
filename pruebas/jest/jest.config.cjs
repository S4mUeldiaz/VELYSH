// Configuración de Jest para VELYSH. Hay cuatro "proyectos", uno por nivel de prueba.
// Todo vive en pruebas/jest: no se modifica ningún archivo de velyshBackend ni de velyshFrontend.
const path = require('path')

const babel = ['babel-jest', { configFile: path.join(__dirname, 'babel.config.cjs') }]
const aqui = (m) => path.join(__dirname, 'node_modules', m)

module.exports = {
  verbose: true,
  reporters: [
    'default',
    ['jest-html-reporters', {
      publicPath: path.join(__dirname, '..', 'reportes', 'jest'),
      filename: 'reporte-jest.html',
      pageTitle: 'VELYSH – Pruebas con Jest',
      expand: true,
      openReport: false,
    }],
  ],
  projects: [
    {
      displayName: 'unitarias-backend',
      testEnvironment: 'node',
      roots: ['<rootDir>/unitarias/backend'],
      transform: { '^.+\\.[jt]sx?$': babel },
    },
    {
      displayName: 'unitarias-frontend',
      testEnvironment: 'jsdom',
      roots: ['<rootDir>/unitarias/frontend'],
      setupFilesAfterEnv: ['<rootDir>/setupFrontend.js'],
      transform: { '^.+\\.[jt]sx?$': babel },
      moduleNameMapper: {
        '\\.(css|less|scss|sass)$': aqui('identity-obj-proxy'),
        // Una sola copia de React para el componente y para la prueba
        '^react$': aqui('react'),
        '^react/(.*)$': aqui('react') + '/$1',
        '^react-dom$': aqui('react-dom'),
        '^react-dom/(.*)$': aqui('react-dom') + '/$1',
      },
    },
    {
      displayName: 'integracion',
      testEnvironment: 'node',
      roots: ['<rootDir>/integracion'],
      setupFiles: ['<rootDir>/setupApi.js'],
      transform: { '^.+\\.[jt]sx?$': babel },
    },
    {
      displayName: 'funcionales',
      testEnvironment: 'node',
      roots: ['<rootDir>/funcionales'],
      setupFiles: ['<rootDir>/setupApi.js'],
      transform: { '^.+\\.[jt]sx?$': babel },
    },
  ],
}
