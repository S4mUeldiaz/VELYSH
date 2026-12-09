// Pruebas de ESTRÉS, PICO y RESISTENCIA de VELYSH.
// A diferencia de k6-consultas.js (que comprueba una meta: 50 usuarios), estas pruebas buscan el LÍMITE:
// suben la carga por escalones hasta que el sistema se degrada o falla, y miden cuándo y cómo.
//
// Perfiles (--env PERFIL=...):
//   humo         5 usuarios, ~35 s: comprobar que el guion y la URL funcionan antes de lo pesado.
//   estres       escalones de 50, 100, 150, 200, 300, 400 y 500 usuarios (30 s de subida + 90 s sosteniendo
//                cada uno, ~15 min en total). Responde: ¿hasta cuántos usuarios aguanta y cómo se rompe?
//   pico         20 usuarios, salto brusco a 300 sostenido 2 min y vuelta a 20. Responde: ¿aguanta un golpe
//                repentino y se recupera sola?  (~5 min)
//   resistencia  40 usuarios durante 20 min en 4 tramos. Responde: ¿se degrada con el tiempo? (~22 min)
//
// Uso desde la raíz del repo (crea antes la carpeta: mkdir resultados-k6):
//   k6 run --env PERFIL=estres pruebas/carga/k6-estres.js
//   k6 run --env PERFIL=estres --env NIVELES=100,300,600,900 pruebas/carga/k6-estres.js   # otros escalones
//   (opcional) --env BASE_URL=https://otra-url   --env ESCALA_TIEMPO=0.1  (ensayo rápido: tiempos x0.1)
//
// Solo hace consultas públicas de lectura (como k6-consultas.js): no crea pedidos, no usa el login.
// Genera resultados-k6/reporte.html y resultados-k6/resumen.json.
//
// ADVERTENCIA: úsala solo contra TU propio despliegue y no durante una demostración o sustentación.

import http from 'k6/http'
import { check, sleep, group } from 'k6'
import exec from 'k6/execution'

const BASE_URL = (__ENV.BASE_URL || 'https://velysh-web-ara2fmbnddayfha6.canadacentral-01.azurewebsites.net').replace(/\/$/, '')
const PERFIL = __ENV.PERFIL || 'humo'
const ESCALA = Number(__ENV.ESCALA_TIEMPO || 1)
const NIVELES = (__ENV.NIVELES || '50,100,150,200,300,400,500').split(',').map((n) => Number(n.trim())).filter((n) => n > 0)

// Criterios para clasificar cada etapa (los de RNF 01 son los dos primeros).
const LIMITE_MS = 2000            // p95 por encima = degradado
const COLAPSO_MS = 5000           // p95 por encima = colapso
const ERR_DEGRADADO = 0.01        // 1 % de errores = degradado
const ERR_COLAPSO = 0.05          // 5 % de errores = colapso
const TIMEOUT = '15s'             // una petición sin respuesta en 15 s cuenta como error

// ---------- Perfiles: lista de etapas { seg, usuarios, etiqueta } ----------
const subida = (usuarios, seg) => ({ seg, usuarios, etiqueta: 'subida' })
const meseta = (usuarios, seg, etiqueta) => ({ seg, usuarios, etiqueta: etiqueta || String(usuarios) })

function etapasEstres() {
  const e = []
  for (const n of NIVELES) { e.push(subida(n, 30)); e.push(meseta(n, 90)) }
  e.push({ seg: 30, usuarios: 0, etiqueta: 'bajada' })
  return e
}

const PERFILES = {
  humo: [subida(5, 10), meseta(5, 20), { seg: 5, usuarios: 0, etiqueta: 'bajada' }],
  estres: etapasEstres(),
  pico: [
    subida(20, 10), meseta(20, 30, 'base'),
    subida(300, 10), meseta(300, 120, 'pico'),
    subida(20, 10), meseta(20, 90, 'recuperacion'),
    { seg: 10, usuarios: 0, etiqueta: 'bajada' },
  ],
  resistencia: [
    subida(40, 60),
    meseta(40, 300, 'tramo1'), meseta(40, 300, 'tramo2'), meseta(40, 300, 'tramo3'), meseta(40, 300, 'tramo4'),
    { seg: 30, usuarios: 0, etiqueta: 'bajada' },
  ],
}
const etapas = (PERFILES[PERFIL] || PERFILES.humo).map((e) => ({ ...e, seg: Math.max(1, Math.round(e.seg * ESCALA)) }))
const etapaFin = []
etapas.reduce((acc, e) => { etapaFin.push(acc + e.seg); return acc + e.seg }, 0)
const etiquetas = []
for (const e of etapas) if (!etiquetas.includes(e.etiqueta)) etiquetas.push(e.etiqueta)

const ENDPOINTS = {
  inicio: 'Página de inicio',
  categorias: 'Categorías',
  catalogo: 'Catálogo de productos',
  detalle: 'Detalle de producto',
  stock: 'Existencias por producto',
}

// Los umbrales "siempre verdaderos" solo sirven para que k6 calcule las métricas por etapa:
// una prueba de estrés no debe fallar por romper el sistema, ese es su objetivo.
const thresholds = {}
for (const l of etiquetas) {
  thresholds[`http_req_duration{nivel:${l}}`] = ['p(95)>=0']
  thresholds[`http_req_failed{nivel:${l}}`] = ['rate>=0']
  thresholds[`http_reqs{nivel:${l}}`] = ['count>=0']
}

export const options = {
  scenarios: {
    estres: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: etapas.map((e) => ({ duration: `${e.seg}s`, target: e.usuarios })),
      gracefulRampDown: '30s',
      gracefulStop: '30s',
    },
  },
  thresholds,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
}

export function setup() {
  const res = http.get(`${BASE_URL}/api/productos`, { timeout: TIMEOUT })
  let ids = []
  try { ids = res.json().map((p) => p.id_producto).filter((x) => x !== undefined && x !== null).slice(0, 30) } catch (e) { /* se valida abajo */ }
  if (ids.length === 0) throw new Error(`No se pudo leer el catálogo en ${BASE_URL}/api/productos (estado ${res.status})`)
  return { ids }
}

// Etapa en la que estamos según el tiempo transcurrido del escenario.
function etiquetaActual() {
  const t = (Date.now() - exec.scenario.startTime) / 1000
  for (let i = 0; i < etapas.length; i++) if (t < etapaFin[i]) return etapas[i].etiqueta
  return etapas[etapas.length - 1].etiqueta
}

function get(path, endpoint) {
  const res = http.get(`${BASE_URL}${path}`, { timeout: TIMEOUT, tags: { endpoint, name: endpoint, nivel: etiquetaActual() } })
  check(res, { [`${endpoint}: responde 200`]: (r) => r.status === 200 })
  return res
}
const pausa = () => sleep(1 + Math.random() * 2)   // el usuario "lee" 1–3 s entre acciones

export default function (data) {
  group('Inicio y catálogo', () => {
    get('/', 'inicio')
    get('/api/productos/categoria', 'categorias')
    get('/api/productos', 'catalogo')
  })
  pausa()
  group('Detalle de producto', () => {
    const id = data.ids[Math.floor(Math.random() * data.ids.length)]
    get(`/api/productos/${id}`, 'detalle')
    get(`/api/stock/producto/${id}`, 'stock')
  })
  pausa()
}

// ---------- Reporte ----------
const ms = (v) => (v === undefined || v === null ? '—' : `${Math.round(v)} ms`)
const pct = (v) => (v === undefined || v === null ? '—' : `${(v * 100).toFixed(2)} %`)
const valor = (data, name, key) => (data.metrics[name] && data.metrics[name].values ? data.metrics[name].values[key] : undefined)

function clasificar(p95, err, n) {
  if (!n) return 'Sin datos'
  if ((p95 !== undefined && p95 >= COLAPSO_MS) || err >= ERR_COLAPSO) return 'Colapso'
  if ((p95 !== undefined && p95 >= LIMITE_MS) || err >= ERR_DEGRADADO) return 'Degradado'
  return 'Estable'
}
const COLOR = { Estable: '#146c2e', Degradado: '#b26a00', Colapso: '#b00020', 'Sin datos': '#777777' }

function filasPorEtapa(data) {
  const filas = []
  for (const l of etiquetas) {
    if (l === 'subida' || l === 'bajada') continue
    const e = etapas.find((x) => x.etiqueta === l)
    const d = `http_req_duration{nivel:${l}}`
    const n = valor(data, `http_reqs{nivel:${l}}`, 'count') || 0
    const p95 = valor(data, d, 'p(95)')
    const err = valor(data, `http_req_failed{nivel:${l}}`, 'rate') || 0
    filas.push({ etiqueta: l, usuarios: e.usuarios, segundos: e.seg, n, media: valor(data, d, 'avg'), p95, p99: valor(data, d, 'p(99)'), max: valor(data, d, 'max'), err, estado: clasificar(p95, err, n) })
  }
  return filas
}

function conclusiones(filas) {
  const out = []
  const f = (l) => filas.find((x) => x.etiqueta === l)
  const detalle = (x) => `p95 ${ms(x.p95)}, ${pct(x.err)} de errores`
  if (PERFIL === 'pico') {
    const base = f('base'), pico = f('pico'), rec = f('recuperacion')
    if (pico) out.push(`Durante el pico (${pico.usuarios} usuarios de golpe): <b>${pico.estado}</b> (${detalle(pico)}).`)
    if (rec && base) out.push(`Después del pico, con la carga de vuelta a ${rec.usuarios} usuarios: <b>${rec.estado}</b> (${detalle(rec)}); antes del pico estaba en <b>${base.estado}</b> (${detalle(base)}). ${rec.estado === 'Estable' ? 'El sistema <b>se recuperó solo</b>.' : 'El sistema <b>no se recuperó por completo</b> tras el pico.'}`)
  } else if (PERFIL === 'resistencia') {
    const a = f('tramo1'), z = f('tramo4')
    if (a && z && a.p95 && z.p95) {
      const razon = z.p95 / a.p95
      out.push(`El percentil 95 pasó de ${ms(a.p95)} (primer tramo) a ${ms(z.p95)} (último tramo): ${razon > 1.5 ? '<b>se degrada con el tiempo</b> (+' + Math.round((razon - 1) * 100) + ' %). Sospecha de fugas de memoria o de saturación acumulada.' : '<b>sin degradación apreciable</b> con el tiempo.'}`)
    }
  } else {
    if (filas.every((x) => x.estado === 'Sin datos')) { out.push('<b>No hubo datos:</b> la prueba no pudo arrancar (revisa que la URL responda y que <code>/api/productos</code> devuelva el catálogo).'); return out }
    const iq = filas.findIndex((x) => x.estado !== 'Estable')
    if (iq === -1) {
      const ult = filas[filas.length - 1]
      out.push(`<b>No se encontró el límite:</b> el sistema se mantuvo estable hasta ${ult ? ult.usuarios : '—'} usuarios. Para llegar al límite hay que subir los escalones (por ejemplo <code>--env NIVELES=500,800,1200,1600</code>).`)
    } else {
      const quiebre = filas[iq]
      const estable = iq > 0 ? filas[iq - 1] : null
      out.push(estable ? `Capacidad máxima <b>estable</b>: <b>${estable.usuarios} usuarios</b> (${detalle(estable)}).` : 'Ningún escalón fue estable: el sistema ya estaba degradado en el primer nivel.')
      out.push(`Primer nivel con problemas: <b>${quiebre.usuarios} usuarios</b> → <b>${quiebre.estado}</b> (${detalle(quiebre)}).`)
      const colapso = filas.find((x) => x.estado === 'Colapso')
      if (colapso) out.push(`Colapso (p95 ≥ ${COLAPSO_MS} ms o ≥ ${ERR_COLAPSO * 100} % de errores) a partir de <b>${colapso.usuarios} usuarios</b>.`)
    }
  }
  return out
}

function svgBarras(filas) {
  if (filas.length === 0) return ''
  const W = 800, H = 300, mL = 60, mR = 10, mT = 20, mB = 50
  const maxV = Math.max(6000, ...filas.map((x) => x.p95 || 0)) * 1.05
  const y = (v) => mT + (H - mT - mB) * (1 - Math.min(v, maxV) / maxV)
  const paso = (W - mL - mR) / filas.length
  const ancho = Math.min(60, paso * 0.6)
  const guia = (v, texto, dash) => `<line x1="${mL}" x2="${W - mR}" y1="${y(v)}" y2="${y(v)}" stroke="#999" stroke-dasharray="${dash}"/><text x="${mL - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#555">${texto}</text>`
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Percentil 95 por etapa" style="max-width:800px">`
  s += `<line x1="${mL}" x2="${W - mR}" y1="${y(0)}" y2="${y(0)}" stroke="#333"/><text x="${mL - 6}" y="${y(0) + 4}" font-size="11" text-anchor="end" fill="#555">0</text>`
  s += guia(LIMITE_MS, '2 s', '4 4') + guia(COLAPSO_MS, '5 s', '2 4')
  filas.forEach((f, i) => {
    const cx = mL + paso * i + paso / 2
    const v = f.p95 || 0
    s += `<rect x="${cx - ancho / 2}" y="${y(v)}" width="${ancho}" height="${y(0) - y(v)}" fill="${COLOR[f.estado]}" opacity="0.85"/>`
    s += `<text x="${cx}" y="${y(v) - 5}" font-size="11" text-anchor="middle" fill="#222">${f.p95 === undefined ? '—' : Math.round(f.p95)}</text>`
    s += `<text x="${cx}" y="${H - mB + 16}" font-size="12" text-anchor="middle" fill="#222">${PERFIL === 'estres' || PERFIL === 'humo' ? f.usuarios : f.etiqueta}</text>`
  })
  s += `<text x="${(mL + W - mR) / 2}" y="${H - 8}" font-size="12" text-anchor="middle" fill="#555">${PERFIL === 'estres' || PERFIL === 'humo' ? 'Usuarios simultáneos' : 'Etapa'} (barras: percentil 95 en ms)</text></svg>`
  return s
}

const TITULOS = { humo: 'Ensayo (humo)', estres: 'Prueba de estrés', pico: 'Prueba de pico', resistencia: 'Prueba de resistencia' }

export function handleSummary(data) {
  const filas = filasPorEtapa(data)
  const dur = Math.round((data.state.testRunDurationMs || 0) / 1000)
  const fin = new Date(), inicio = new Date(fin.getTime() - dur * 1000)
  const col = (d) => new Date(d.getTime() - 5 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19)
  const ventana = `${col(inicio)} a ${col(fin)} (hora de Colombia) · en UTC: ${inicio.toISOString().slice(11, 19)} a ${fin.toISOString().slice(11, 19)}`
  const concl = conclusiones(filas)
  const totalReq = valor(data, 'http_reqs', 'count')
  const tr = (f) => `<tr><td>${f.etiqueta}</td><td class="n">${f.usuarios}</td><td class="n">${f.n}</td><td class="n">${ms(f.media)}</td><td class="n"><b>${ms(f.p95)}</b></td><td class="n">${ms(f.p99)}</td><td class="n">${ms(f.max)}</td><td class="n">${pct(f.err)}</td><td style="color:${COLOR[f.estado]};font-weight:600">${f.estado}</td></tr>`
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VELYSH – ${TITULOS[PERFIL] || PERFIL}</title>
<style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;color:#1a1a1a}
h1{font-size:1.5rem;margin-bottom:.2rem}.sub{color:#555;margin-top:0}table{border-collapse:collapse;width:100%;margin:1rem 0;font-size:.92rem}
th,td{border:1px solid #ddd;padding:.45rem .55rem;text-align:left}th{background:#f4f4f4}.n{text-align:right;font-variant-numeric:tabular-nums}
.v{padding:.8rem 1rem;border-radius:8px;margin:1rem 0;background:#eef3fb}.v p{margin:.3rem 0}ul{line-height:1.5}small{color:#555}code{background:#f1f1f1;padding:0 .25rem}</style></head><body>
<h1>VELYSH – ${TITULOS[PERFIL] || PERFIL}</h1>
<p class="sub">Perfil <b>${PERFIL}</b> · ${dur} s · ${BASE_URL}<br>Ventana de la prueba: ${ventana}</p>
<div class="v">${concl.map((c) => `<p>${c}</p>`).join('') || '<p>Sin datos suficientes.</p>'}</div>
${svgBarras(filas)}
<table><tr><th>Etapa</th><th>Usuarios</th><th>Peticiones</th><th>Media</th><th>p95</th><th>p99</th><th>Máximo</th><th>Errores</th><th>Estado</th></tr>${filas.map(tr).join('')}</table>
<ul><li>Peticiones totales: <b>${totalReq}</b> (${(valor(data, 'http_reqs', 'rate') || 0).toFixed(1)} por segundo) · usuarios simultáneos máximos: <b>${valor(data, 'vus_max', 'max')}</b></li>
<li>Criterios: <b>Estable</b> = p95 &lt; ${LIMITE_MS} ms y errores &lt; ${ERR_DEGRADADO * 100} % · <b>Degradado</b> = p95 ≥ ${LIMITE_MS} ms o errores ≥ ${ERR_DEGRADADO * 100} % · <b>Colapso</b> = p95 ≥ ${COLAPSO_MS} ms o errores ≥ ${ERR_COLAPSO * 100} %. Una petición sin respuesta en ${TIMEOUT} cuenta como error.</li></ul>
<h3>Cómo leer y qué limita esta prueba</h3>
<ul><li>Cruza esta tabla con las gráficas de la Web App en Azure para la misma ventana de tiempo (Monitoring → Metrics: CPU Percentage, Memory working set, Response Time y Http Server Errors 5xx): así se ve <b>qué recurso</b> se agotó primero, algo que k6 por sí solo no muestra.</li>
<li>Solo consultas públicas de lectura; no cubre login, historial ni compra. Cada usuario hace pausas de 1 a 3 s, como una persona navegando.</li>
<li>El generador de carga (agente de Azure DevOps) también tiene límites: si su CPU se satura, los tiempos medidos empeoran por culpa del agente y no de la app. Si el sistema aguanta toda la prueba, conviene repetirla con más usuarios.</li>
<li>El límite medido depende del plan de App Service (hoy Basic B1, 1 núcleo), de Supabase y de la distancia al servidor. Es una sola ejecución.</li></ul>
<small>Generado con k6 · pruebas/carga/k6-estres.js</small></body></html>`
  const texto = `\n  VELYSH – ${TITULOS[PERFIL] || PERFIL}\n` +
    filas.map((f) => `   ${f.estado.padEnd(9)} ${String(f.etiqueta).padEnd(13)} ${String(f.usuarios).padStart(4)} usuarios  p95 ${ms(f.p95).padStart(9)}  errores ${pct(f.err).padStart(8)}  peticiones ${f.n}`).join('\n') +
    '\n' + concl.map((c) => '   → ' + c.replace(/<[^>]+>/g, '')).join('\n') + '\n'
  return { stdout: texto, 'resultados-k6/reporte.html': html, 'resultados-k6/resumen.json': JSON.stringify(data, null, 2) }
}
