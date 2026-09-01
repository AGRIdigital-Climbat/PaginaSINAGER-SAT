import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import { useAuthStore } from './stores/auth'
import 'leaflet/dist/leaflet.css'
import './styles/global.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

app.config.errorHandler = (err, _vm, info) => {
  console.error('[Vue Error]', err, info)
}

if (typeof window !== 'undefined') {
  window.onerror = (msg, url, line) => {
    console.error('[Global Error]', msg, url, line)
  }
  window.onunhandledrejection = (e) => {
    console.error('[Unhandled Promise]', e.reason)
  }
}

const auth = useAuthStore()
auth.loadFromStorage()

app.mount('#app')
