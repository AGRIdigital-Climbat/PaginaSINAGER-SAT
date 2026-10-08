// ═══════════════════════════════════════════════════════════════════════
//  SINAGER-SAT — Estación de Firma (servidor compañero de Jacobitus)
//
//  Sirve el build de producción (dist/) + proxy /api/* → Jacobitus
//  Escritorio (https://localhost:9000) + endpoint /__jacobitus-launch.
//
//  Es el modelo robusto de firma digital: corre EN LA MISMA PC que tiene
//  el token USB/Jacobitus, por lo que puede auto-lanzar la app local y
//  reenviar a su servicio local sin problemas de CORS ni certificados.
//
//  Uso:
//    node server.js                       (puerto 8080, escucha en 0.0.0.0)
//    PORT=9001 node server.js             (otro puerto)
//    HOST=127.0.0.1 node server.js        (solo localhost)
//    JACOBITUS_EXE="C:\\...\\Jacobitus Escritorio.exe" node server.js
//    JACOBITUS_URL=https://localhost:9000 node server.js
// ═══════════════════════════════════════════════════════════════════════

import { createServer } from 'node:http'
import http from 'node:http'
import https from 'node:https'
import { readFile, existsSync } from 'node:fs'
import { join, normalize, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import os from 'node:os'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const DIST_DIR = join(__dirname, 'dist')

const PORT = Number(process.env.PORT || 8080)
const HOST = process.env.HOST || '0.0.0.0'

// Servicio local de Jacobitus Escritorio (ADSIB).
const JACOBITUS_URL = process.env.JACOBITUS_URL || 'https://localhost:9000'

// Backend real de SINAGER-SAT: /api/v1 y /api/v2 del build servido aquí.
const BACKEND_URL = process.env.BACKEND_URL || 'https://api.climbat.net'

// Candidatos de ejecutable de Jacobitus (se usan para el auto-lanzamiento).
const EXE_CANDIDATES = [
  process.env.JACOBITUS_EXE,
  'C:\\Program Files\\Jacobitus Escritorio\\Jacobitus Escritorio.exe',
  'C:\\Program Files (x86)\\Jacobitus Escritorio\\Jacobitus Escritorio.exe',
  process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, 'Programs', 'Jacobitus Escritorio', 'Jacobitus Escritorio.exe')
    : null,
  process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, 'Jacobitus Escritorio', 'Jacobitus Escritorio.exe')
    : null,
].filter(Boolean)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
}

function contentType(filePath) {
  return MIME[extname(filePath).toLowerCase()] || 'application/octet-stream'
}

function findJacobitusExe() {
  for (const candidate of EXE_CANDIDATES) {
    try {
      if (existsSync(candidate)) return candidate
    } catch {
      // ignorar rutas inválidas
    }
  }
  return null
}

// Cabeceras hop-by-hop que no deben reenviarse del upstream al cliente.
const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
])

function cleanHeaders(headers) {
  const out = {}
  for (const [key, value] of Object.entries(headers)) {
    if (!HOP_BY_HOP.has(key.toLowerCase())) out[key] = value
  }
  return out
}

// Proxy genérico: reenvía la petición a `targetUrl` (Jacobitus o backend).
function proxyRequest(req, res, targetUrl, { insecure = false, etiqueta = 'jacobitus_offline' } = {}) {
  const target = new URL(targetUrl)
  const headers = { ...req.headers, host: target.host }
  const isHttps = target.protocol === 'https:'

  const forwardOptions = {
    hostname: target.hostname,
    port: target.port || (isHttps ? 443 : 80),
    path: req.url,
    method: req.method,
    headers,
    ...(isHttps && insecure ? { rejectUnauthorized: false } : {}),
  }

  const transport = isHttps ? https : http

  const forward = transport.request(forwardOptions, (upstream) => {
    res.writeHead(upstream.statusCode || 502, cleanHeaders(upstream.headers))
    upstream.pipe(res)
  })

  forward.on('error', (err) => {
    // Jacobitus no instalado / no corriendo, o backend inaccesible.
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          finalizado: false,
          error: etiqueta,
          detail: err.message,
        }),
      )
    } else {
      res.end()
    }
  })

  req.pipe(forward)
}

// Proxy /api/* (firma) → Jacobitus Escritorio local (https://localhost:9000)
function proxyApi(req, res) {
  proxyRequest(req, res, JACOBITUS_URL, { insecure: true, etiqueta: 'jacobitus_offline' })
}

// Proxy /api/v1|/api/v2 → backend SINAGER-SAT (https://api.climbat.net)
function proxyBackend(req, res) {
  proxyRequest(req, res, BACKEND_URL, { etiqueta: 'backend_offline' })
}

// GET /__jacobitus-launch → lanza Jacobitus Escritorio en esta PC.
function launchJacobitus(res) {
  const exe = findJacobitusExe()
  if (!exe) {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: false, error: 'no_exe' }))
    return
  }
  try {
    const child = spawn(exe, [], { detached: true, stdio: 'ignore' })
    child.unref()
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true }))
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: false, error: err.message }))
  }
}

// Sirve archivos estáticos de dist/ con fallback SPA (index.html).
function serveStatic(req, res) {
  const requestPath = req.url || '/'
  let pathname
  try {
    pathname = decodeURIComponent(new URL(requestPath, 'http://localhost').pathname)
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' })
    res.end('Bad Request')
    return
  }

  let filePath
  if (pathname.endsWith('/')) {
    filePath = join(DIST_DIR, pathname, 'index.html')
  } else {
    filePath = join(DIST_DIR, pathname)
  }

  const normalized = normalize(filePath)
  if (!normalized.startsWith(DIST_DIR + sep) && normalized !== DIST_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain' })
    res.end('Forbidden')
    return
  }

  readFile(normalized, (err, data) => {
    if (!err) {
      res.writeHead(200, { 'Content-Type': contentType(normalized) })
      res.end(data)
      return
    }
    // Fallback SPA: cualquier ruta de la app (p. ej. /edan/localidades)
    // entrega index.html para que Vue Router maneje la navegación.
    readFile(join(DIST_DIR, 'index.html'), (err2, indexHtml) => {
      if (err2) {
        res.writeHead(500, { 'Content-Type': 'text/plain' })
        res.end('No se encontró el build. Ejecute primero: npm run build')
        return
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(indexHtml)
    })
  })
}

function sendNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain' })
  res.end('Not Found')
}

const server = createServer((req, res) => {
  const url = (req.url || '').split('?')[0]

  if (url === '/__jacobitus-launch') {
    if (req.method !== 'GET') {
      res.writeHead(405, { 'Content-Type': 'text/plain' })
      res.end('Method Not Allowed')
      return
    }
    launchJacobitus(res)
    return
  }

  if (url === '/api' || url.startsWith('/api/')) {
    // /api/v1 y /api/v2 son del backend SINAGER-SAT (el build de producción
    // llama a /api/v2/auth/login, etc.). El resto (/api/status, /api/token/*,
    // /api/validar*) va a Jacobitus Escritorio.
    if (url.startsWith('/api/v1') || url.startsWith('/api/v2')) {
      proxyBackend(req, res)
    } else {
      proxyApi(req, res)
    }
    return
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res)
    return
  }

  sendNotFound(res)
})

function lanAddresses() {
  const addresses = []
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ name, address: net.address })
      }
    }
  }
  return addresses
}

server.on('error', (err) => {
  console.error('[Estación de Firma] Error del servidor:', err.message)
  if (err.code === 'EADDRINUSE') {
    console.error(`[Estación de Firma] El puerto ${PORT} ya está en uso. Use: PORT=<otro> node server.js`)
  }
  process.exit(1)
})

server.listen(PORT, HOST, () => {
  if (!existsSync(join(DIST_DIR, 'index.html'))) {
    console.warn('[Estación de Firma] OJO: no existe dist/. Ejecute primero: npm run build')
  }
  const jacobitusExe = findJacobitusExe()
  console.log('')
  console.log('══════════════════════════════════════════════════════════')
  console.log('  SINAGER-SAT — Estación de Firma (Jacobitus)')
  console.log('══════════════════════════════════════════════════════════')
  console.log(`  Local:        http://localhost:${PORT}`)
  for (const addr of lanAddresses()) {
    console.log(`  Red LAN:      http://${addr.address}:${PORT}  (${addr.name})`)
  }
  console.log(`  Proxy /api/v1|/api/v2 → ${BACKEND_URL}`)
  console.log(`  Proxy /api (firma) →  ${JACOBITUS_URL}`)
  console.log(
    `  Jacobitus exe:  ${jacobitusExe ? 'encontrado (' + jacobitusExe + ')' : 'NO encontrado — instale Jacobitus o defina JACOBITUS_EXE'}`,
  )
  console.log('══════════════════════════════════════════════════════════')
  console.log('  Presione Ctrl+C para detener la estación.')
  console.log('')
})