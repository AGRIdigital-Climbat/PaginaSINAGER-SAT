import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
// El destino del proxy se define en `.env.development` (VITE_DEV_API_TARGET).
// Cambia esa única línea para apuntar al backend local (ej. http://10.10.0.28:8080)
// o al de producción (https://api.climbat.net). Sin .env, usa producción.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const target = env.VITE_DEV_API_TARGET || 'https://api.climbat.net'

  const proxy = {
    // API SINAGER-SAT: en desarrollo el frontend llama a /api-climbat/*
    // (mismo origen) para que el navegador no aplique CORS y los errores
    // reales del servidor (502/504 de openresty) se puedan leer en Network.
    '/api-climbat': {
      target,
      changeOrigin: true,
      rewrite: (p: string) => p.replace(/^[/]api-climbat/, '')
    },
    '/api/v1': {
      target,
      changeOrigin: true,
    },
    '/api/v2': {
      target,
      changeOrigin: true,
    },
    // Archivos estáticos (fotos/adjuntos) servidos por el backend.
    '/uploads': {
      target,
      changeOrigin: true,
    }
  }

  return {
    plugins: [vue()],
    server: { proxy },
    preview: { proxy }
  }
})
