import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { spawn } from 'child_process'
import { existsSync } from 'fs'

// Ruta del ejecutable de Jacobitus (sobreescribir con JACOBITUS_EXE si difiere).
const jacobitusExe =
  process.env.JACOBITUS_EXE ?? 'C:\\Program Files\\Jacobitus Escritorio\\Jacobitus Escritorio.exe'

// Expone GET /__jacobitus-launch (solo en dev/preview) para abrir Jacobitus Escritorio.
function jacobitusLaunch(): Plugin {
  const handle = (
    req: { url?: string; method?: string },
    res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (s: string) => void },
    next: () => void,
  ) => {
    const url = (req.url ?? '').split('?')[0]
    if (url !== '/__jacobitus-launch' || (req.method ?? 'GET') !== 'GET') {
      next()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    if (!existsSync(jacobitusExe)) {
      res.statusCode = 404
      res.end(JSON.stringify({ ok: false, error: 'no_exe' }))
      return
    }
    const child = spawn(jacobitusExe, [], { detached: true, stdio: 'ignore' })
    child.unref()
    res.statusCode = 200
    res.end(JSON.stringify({ ok: true }))
  }
  return {
    name: 'jacobitus-launch',
    configureServer(server) {
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), jacobitusLaunch()],
  server: {
    proxy: {
      // API SINAGER-SAT: en desarrollo el frontend llama a /api-climbat/*
      // (mismo origen) para que el navegador no aplique CORS y los errores
      // reales del servidor (502/504 de openresty) se puedan leer en Network.
      '/api-climbat': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^[/]api-climbat/, '')
      },
      // Build de producción servido localmente: el bundle llama a /api/v1 y
      // /api/v2 pelados (API_PREFIX ''). Deben ir al backend ANTES que la
      // regla '/api' de Jacobitus, si no caen en el fallback SPA (index.html).
      '/api/v1': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
      },
      '/api/v2': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
      },
      // Firma Digital: reenvÃ­a /api/* a Jacobitus Escritorio (ADSIB)
      '/api': {
        target: 'https://localhost:9000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  preview: {
    proxy: {
      '/api-climbat': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^[/]api-climbat/, '')
      },
      '/api/v1': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
      },
      '/api/v2': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
      },
      // Mismo proxy para servir el build en la estaciÃ³n de firma (npm run preview).
      '/api': {
        target: 'https://localhost:9000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})