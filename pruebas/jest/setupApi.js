// Carga las variables de pruebas (URL de la API y cuentas de prueba) desde .env.test
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env.test'), quiet: true })
jest.setTimeout(30000) // Supabase puede tardar en responder
