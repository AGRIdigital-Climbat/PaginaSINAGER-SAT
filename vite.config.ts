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
      // Firma Digital: reenvía /api/* a Jacobitus Escritorio (ADSIB)
      // OJO: el axios de la API (https://api.climbat.net) usa URLs absolutas,
      // por lo que este proxy solo afecta a las peticiones de firma digital.
      '/api': {
        target: 'https://localhost:9000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  preview: {
    // Mismo proxy para servir el build en la estación de firma (npm run preview).
    proxy: {
      '/api': {
        target: 'https://localhost:9000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})