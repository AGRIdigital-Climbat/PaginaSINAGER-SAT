import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { API_HOST } from './src/api/apiEnv.ts'

// https://vite.dev/config/
// Entorno central: src/api/apiEnv.ts (API_ENV). Cambia ahí para prod/dev.
// Opcional: VITE_DEV_API_TARGET en .env.development sobreescribe el proxy dev.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const target = env.VITE_DEV_API_TARGET || API_HOST

  const proxy = {
    // API SINAGER-SAT: en desarrollo el frontend llama a /api-proxy/*
    // (mismo origen) para que el navegador no aplique CORS y los errores
    // reales del servidor (502/504 de openresty) se puedan leer en Network.
    '/api-proxy': {
      target,
      changeOrigin: true,
      rewrite: (p: string) => p.replace(/^[/]api-proxy/, '')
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
