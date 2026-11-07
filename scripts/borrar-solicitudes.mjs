#!/usr/bin/env node
/*
 * TEMPORAL — Borra todas las solicitudes RIDA del backend.
 *
 * Al borrar una solicitud, la BD elimina en CASCADE su expediente de ayuda
 * humanitaria y todas las tablas de detalle (§2.3/§2.4 de
 * AYUDA_HUMANITARIA_BACKEND.md). Por eso basta con borrar las solicitudes.
 *
 * Uso (PowerShell):
 *   $env:REA_TOKEN = "<jwt-de-admin>"            # o $env:REA_USER/$env:REA_PASS
 *   node scripts/borrar-solicitudes.mjs          # DRY-RUN: solo lista y cuenta
 *   node scripts/borrar-solicitudes.mjs --yes    # BORRA de verdad
 *
 * Opciones:
 *   --base=https://api.climbat.net   (o REA_BASE)
 *   --token=<jwt>                    (o REA_TOKEN)
 *   --limit=200                      tamaño de página al listar
 *   --yes                            confirmar el borrado
 */

const args = process.argv.slice(2)
const flag = (n) => args.includes(n)
const opt = (n, def) => {
  const a = args.find((x) => x === n || x.startsWith(n + '='))
  if (!a) return def
  return a.includes('=') ? a.slice(a.indexOf('=') + 1) : def
}

const BASE = (opt('--base', process.env.REA_BASE || 'https://api.climbat.net') || '').replace(/\/+$/, '')
const TOKEN = opt('--token', process.env.REA_TOKEN || '')
const LIMIT = Math.max(1, Number(opt('--limit', '200')) || 200)
const CONFIRMAR = flag('--yes')

const V2 = `${BASE}/api/v2`

let token = TOKEN

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function req(method, url, body, { auth = true, intentos = 3 } = {}) {
  let ultimo
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      })
      const txt = await res.text()
      let data = null
      try {
        data = txt ? JSON.parse(txt) : null
      } catch {
        data = txt
      }
      if (!res.ok) {
        const err = new Error(`${method} ${url} -> HTTP ${res.status} ${typeof data === 'string' ? data.slice(0, 200) : JSON.stringify(data).slice(0, 200)}`)
        err.status = res.status
        err.data = data
        throw err
      }
      return data
    } catch (e) {
      ultimo = e
      if (e.status && e.status < 500) throw e
      if (i < intentos) await sleep(400 * i)
    }
  }
  throw ultimo
}

async function login() {
  const usuario = process.env.REA_USER
  const contrasena = process.env.REA_PASS
  if (!usuario || !contrasena) {
    throw new Error('Falta el token. Define REA_TOKEN, o bien REA_USER + REA_PASS para iniciar sesión.')
  }
  const data = await req('POST', `${V2}/auth/login`, { usuario, contrasena }, { auth: false })
  const body = data?.data ?? data
  const t = body?.access_token || body?.token || data?.access_token
  if (!t) throw new Error('El login no devolvió token.')
  return t
}

async function listarSolicitudes() {
  const todas = []
  let skip = 0
  for (;;) {
    const raw = await req('GET', `${V2}/rida/solicitudes?todos=1&skip=${skip}&limit=${LIMIT}`)
    const body = raw?.data ?? raw
    const items = Array.isArray(body) ? body : body ? [body] : []
    todas.push(...items)
    const total = Number(raw?.total ?? raw?.data?.total ?? NaN)
    if (items.length === 0) break
    if (Number.isFinite(total) && todas.length >= total) break
    if (items.length < LIMIT) break
    skip += items.length
  }
  return todas
}

async function contarExpedientes() {
  try {
    const raw = await req('GET', `${V2}/ayuda-humanitaria/expedientes?todos=1&skip=0&limit=1`)
    const total = Number(raw?.total ?? raw?.data?.total ?? NaN)
    if (Number.isFinite(total)) return total
    const body = raw?.data ?? raw
    return Array.isArray(body) ? body.length : 0
  } catch (e) {
    return `? (${e.status || 'err'})`
  }
}

const idDe = (s) => s?.id_solicitud ?? s?.idSolicitud ?? s?.id

async function main() {
  if (!TOKEN) token = await login()

  console.log(`Backend: ${BASE}`)
  console.log(`Modo:    ${CONFIRMAR ? 'BORRADO REAL (--yes)' : 'DRY-RUN (no borra nada)'}`)

  const expedientesAntes = await contarExpedientes()
  const solicitudes = await listarSolicitudes()

  console.log(`\nExpedientes de ayuda humanitaria (Work Queue): ${expedientesAntes}`)
  console.log(`Solicitudes RIDA encontradas: ${solicitudes.length}`)

  const ids = solicitudes.map(idDe).filter((x) => x !== undefined && x !== null)
  if (ids.length) {
    const muestra = ids.slice(0, 10).join(', ')
    console.log(`IDs (primeros ${Math.min(10, ids.length)}): ${muestra}${ids.length > 10 ? ' …' : ''}`)
  }

  if (!CONFIRMAR) {
    console.log('\nDRY-RUN: nada se ha borrado. Repite con --yes para borrar todo.')
    return
  }

  if (!ids.length) {
    console.log('\nNo hay solicitudes que borrar.')
    return
  }

  console.log(`\nBorrando ${ids.length} solicitudes…`)
  let ok = 0
  const errores = []
  for (const id of ids) {
    try {
      await req('DELETE', `${V2}/rida/solicitudes/${id}`)
      ok++
      if (ok % 25 === 0 || ok === ids.length) console.log(`  ${ok}/${ids.length}`)
    } catch (e) {
      errores.push({ id, mensaje: e.message })
      console.log(`  ERROR id=${id}: ${e.message}`)
    }
  }

  const expedientesDespues = await contarExpedientes()
  console.log('\nResultado')
  console.log(`  Borradas OK : ${ok}/${ids.length}`)
  console.log(`  Errores     : ${errores.length}`)
  console.log(`  Expedientes antes -> después: ${expedientesAntes} -> ${expedientesDespues}`)
  if (errores.length) {
    console.log('\nFallos:')
    for (const e of errores) console.log(`  id=${e.id}: ${e.mensaje}`)
    process.exitCode = 1
  }
}

main().catch((e) => {
  console.error(`\nFATAL: ${e.message}`)
  process.exit(1)
})
