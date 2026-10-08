import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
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
      '/api/v1': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
      },
      '/api/v2': {
        target: 'https://api.climbat.net',
        changeOrigin: true,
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
      }
    }
  }
})
