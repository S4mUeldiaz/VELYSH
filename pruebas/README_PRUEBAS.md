# Pruebas por niveles de VELYSH (Jest + Supertest + Cypress)

Basadas en la guía del profesor (`resources/steps/05_testing`), adaptadas a VELYSH.
**No modifican ningún archivo de `velyshBackend` ni de `velyshFrontend`:** todo vive en la carpeta `pruebas/`,
con sus propias dependencias. El despliegue a Azure no se dispara por cambios en esta carpeta.

| Nivel | Herramienta | Carpeta | Casos |
|---|---|---|---|
| 1. Unitarias | Jest (+ Testing Library para React) | `pruebas/jest/unitarias` | UT-01 a UT-14 |
| 2. Integración | Jest + Supertest | `pruebas/jest/integracion` | IT-01 a IT-05 |
| 3. Funcionales | Jest + Supertest | `pruebas/jest/funcionales` | FT-01 a FT-05 |
| 4. Sistema | Cypress | `pruebas/e2e/cypress/e2e/sistema` | ST-01 a ST-05 |
| 5. Aceptación | Cypress | `pruebas/e2e/cypress/e2e/aceptacion` | AT-01 a AT-05 |

Las pruebas usan la base de datos real de Supabase **casi solo en lectura**: consultan, inician sesión
y envían peticiones que el sistema debe rechazar. No crean productos, pedidos ni usuarios.

## Antes de empezar

1. Instala las dependencias del proyecto si no lo has hecho (`npm install` en `velyshBackend` y en `velyshFrontend`): las pruebas unitarias leen el código y sus librerías desde ahí.
2. Ten dos cuentas de prueba que ya existan en VELYSH: un **cliente** y un **administrador**.
3. Crea los archivos de credenciales (no se suben a GitHub):
   - `pruebas/jest/.env.test` a partir de `pruebas/jest/.env.test.example`
   - `pruebas/e2e/cypress.env.json` a partir de `pruebas/e2e/cypress.env.example.json`

## Cómo ejecutarlas (3 terminales)

**Terminal 1 – backend**
```bash
cd velyshBackend
npm run dev
```

**Terminal 2 – frontend** (solo para Cypress)
```bash
cd velyshFrontend
npm run dev
```

**Terminal 3 – pruebas con Jest** (niveles 1, 2 y 3)
```bash
cd pruebas/jest
npm install
npm test                    # todas
npm run test:unitarias      # solo nivel 1 (no necesita el backend encendido)
npm run test:integracion    # solo nivel 2
npm run test:funcionales    # solo nivel 3
```
Reporte HTML: `pruebas/reportes/jest/reporte-jest.html`

**Terminal 3 – pruebas con Cypress** (niveles 4 y 5)
```bash
cd pruebas/e2e
npm install                 # la primera vez descarga Cypress (puede tardar varios minutos)
npm run cy:run              # todas, sin ventana, graba los videos
npm run cy:run:sistema      # solo nivel 4
npm run cy:run:aceptacion   # solo nivel 5
npm run cy:open             # abre la ventana de Cypress para verlas paso a paso
```
- Videos (evidencia): `pruebas/e2e/cypress/videos/` (un `.mp4` por archivo de prueba)
- Capturas si algo falla: `pruebas/e2e/cypress/screenshots/`
- Reporte HTML: `pruebas/reportes/cypress/reporte-cypress.html`

## Diferencias con la guía del profesor (y por qué)

| Guía del profesor | VELYSH | Por qué |
|---|---|---|
| Jest y Cypress se instalan dentro del backend y del frontend | Se instalan en `pruebas/jest` y `pruebas/e2e` | No tocar el `package.json` ni el código de la app que ya funciona |
| Supertest importa la app (`require('../../server')`) | Supertest apunta a la URL del backend encendido | Nuestro `index.js` no exporta la app y no queríamos modificarlo |
| Base de datos MySQL de pruebas (`db_node_test`) | Supabase real, solo lecturas y peticiones rechazadas | Decisión del equipo: no hay base de pruebas separada |
| `video: false` | `video: true` | El video sirve como evidencia de cada prueba |
| Jest lee ESM con la configuración por defecto | Babel traduce el código ESM y JSX del proyecto | Backend y frontend usan `import`/`export` |
