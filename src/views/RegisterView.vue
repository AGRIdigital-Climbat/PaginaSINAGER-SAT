<template>
  <div class="login-page">
    <div class="login-bg">
      <div class="bg-pattern"></div>
    </div>
    <div class="login-container">
      <div class="login-card register-card">
        <div class="login-header">
          <div class="login-logo">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="var(--primary)"/>
              <path d="M12 24C12 17.4 17.4 12 24 12s12 5.4 12 12-5.4 12-12 12" stroke="white" stroke-width="3" stroke-linecap="round"/>
              <path d="M24 18v12M18 24h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
            </svg>
          </div>
          <h1>Crear Cuenta</h1>
          <p class="login-subtitle">Complete sus datos para registrarse</p>
        </div>

        <div class="info-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          Toda la informacion proporcionada sera verificada por las autoridades correspondientes.
        </div>

        <form @submit.prevent="handleRegister" class="login-form">
          <div v-if="auth.error" class="alert alert-error">
            {{ auth.error }}
          </div>

          <div class="input-group">
            <label class="required">Nombre Completo</label>
            <input v-model="form.nombre" type="text" class="input" :class="{ error: errors.nombre }" placeholder="Nombre y apellidos" />
            <span v-if="errors.nombre" class="error-text">{{ errors.nombre }}</span>
          </div>

          <div class="grid-2">
            <div class="input-group">
              <label class="required">Carnet de Identidad</label>
              <input v-model="form.carnet" type="text" class="input" :class="{ error: errors.carnet }" placeholder="Numero de carnet" />
              <span v-if="errors.carnet" class="error-text">{{ errors.carnet }}</span>
            </div>
            <div class="input-group">
              <label>Celular</label>
              <input v-model="form.celular" type="tel" class="input" placeholder="Telefono" />
            </div>
          </div>

          <div class="grid-2">
            <div class="input-group">
              <label class="required">Contrasena</label>
              <input v-model="form.contrasena" type="password" class="input" :class="{ error: errors.contrasena }" placeholder="Minimo 6 caracteres" />
              <span v-if="errors.contrasena" class="error-text">{{ errors.contrasena }}</span>
            </div>
            <div class="input-group">
              <label class="required">Confirmar Contrasena</label>
              <input v-model="form.confirmarContrasena" type="password" class="input" :class="{ error: errors.confirmarContrasena }" placeholder="Repita la contrasena" />
              <span v-if="errors.confirmarContrasena" class="error-text">{{ errors.confirmarContrasena }}</span>
            </div>
          </div>

          <div class="section-divider">
            <span>Ubicacion Geografica</span>
          </div>

          <div class="grid-2">
            <div class="input-group">
              <label class="required">Departamento</label>
              <select v-model="form.id_departamento" class="input" :class="{ error: errors.id_departamento }" @change="onDepartamentoChange">
                <option :value="null">Seleccione...</option>
                <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
              </select>
              <span v-if="errors.id_departamento" class="error-text">{{ errors.id_departamento }}</span>
            </div>
            <div class="input-group">
              <label class="required">Provincia</label>
              <select v-model="form.id_provincia" class="input" :class="{ error: errors.id_provincia }" :disabled="!form.id_departamento" @change="onProvinciaChange">
                <option :value="null">Seleccione...</option>
                <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
              </select>
              <span v-if="errors.id_provincia" class="error-text">{{ errors.id_provincia }}</span>
            </div>
          </div>

          <div class="grid-2">
            <div class="input-group">
              <label class="required">Municipio</label>
              <select v-model="form.id_municipio" class="input" :class="{ error: errors.id_municipio }" :disabled="!form.id_provincia">
                <option :value="null">Seleccione...</option>
                <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
              </select>
              <span v-if="errors.id_municipio" class="error-text">{{ errors.id_municipio }}</span>
            </div>
            <div class="input-group">
              <label>Comunidad</label>
              <input v-model="form.comunidad" type="text" class="input" placeholder="Nombre de comunidad" />
            </div>
          </div>

          <div class="form-actions">
            <router-link to="/login" class="btn btn-secondary">Cancelar</router-link>
            <button type="submit" class="btn btn-primary btn-lg" :disabled="auth.isLoading">
              <span v-if="auth.isLoading" class="loading-spinner"></span>
              <span v-else>Registrarse</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const router = useRouter()

const form = reactive({
  nombre: '',
  carnet: '',
  celular: '',
  contrasena: '',
  confirmarContrasena: '',
  id_departamento: null as number | null,
  id_provincia: null as number | null,
  id_municipio: null as number | null,
  comunidad: ''
})

const errors = reactive<Record<string, string>>({})

onMounted(() => {
  catalogos.fetchDepartamentos()
})

function onDepartamentoChange() {
  form.id_provincia = null
  form.id_municipio = null
  if (form.id_departamento) {
    catalogos.fetchProvincias(form.id_departamento)
  }
}

function onProvinciaChange() {
  form.id_municipio = null
  if (form.id_provincia && form.id_departamento) {
    catalogos.fetchMunicipios(form.id_provincia, form.id_departamento)
  }
}

function validate(): boolean {
  const e: Record<string, string> = {}
  if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio'
  if (!form.carnet.trim()) e.carnet = 'El carnet es obligatorio'
  if (!form.contrasena) e.contrasena = 'La contrasena es obligatoria'
  else if (form.contrasena.length < 6) e.contrasena = 'Minimo 6 caracteres'
  if (form.contrasena !== form.confirmarContrasena) e.confirmarContrasena = 'Las contrasenas no coinciden'
  if (!form.id_departamento) e.id_departamento = 'Seleccione un departamento'
  if (!form.id_provincia) e.id_provincia = 'Seleccione una provincia'
  if (!form.id_municipio) e.id_municipio = 'Seleccione un municipio'

  Object.keys(errors).forEach(k => delete errors[k])
  Object.assign(errors, e)
  return Object.keys(e).length === 0
}

async function handleRegister() {
  if (!validate()) return
  const ok = await auth.register({
    usuario: form.carnet.trim(),
    contrasena: form.contrasena,
    nombre: form.nombre.trim(),
    celular: form.celular || undefined,
    carnet: form.carnet.trim(),
    comunidad: form.comunidad || undefined,
    id_departamento: form.id_departamento || undefined,
    id_provincia: form.id_provincia || undefined,
    id_municipio: form.id_municipio || undefined
  })
  if (ok) router.push('/sinagersat/edanlocal/historial')
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 40%, var(--primary-dark) 100%);
  position: relative;
  overflow: hidden;
  padding: 20px;
}

.login-bg {
  position: absolute;
  inset: 0;
  opacity: 0.08;
}

.bg-pattern {
  width: 100%;
  height: 100%;
  background-image: radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                     radial-gradient(circle at 75% 75%, white 1px, transparent 1px);
  background-size: 60px 60px;
}

.login-container {
  width: 100%;
  max-width: 600px;
  position: relative;
  z-index: 1;
}

.login-card {
  background: var(--white);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  padding: 40px 36px;
}

.register-card {
  padding-bottom: 32px;
}

.login-header {
  text-align: center;
  margin-bottom: 24px;
}

.login-logo {
  display: inline-block;
  margin-bottom: 16px;
}

.login-header h1 {
  font-size: 28px;
  font-weight: 800;
  color: var(--gray-900);
  letter-spacing: -0.03em;
}

.login-subtitle {
  font-size: 14px;
  color: var(--gray-500);
  margin-top: 4px;
}

.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 14px;
  background: var(--info-light);
  border: 1px solid var(--primary-200);
  border-radius: var(--radius);
  font-size: 12px;
  color: var(--info);
  margin-bottom: 20px;
  line-height: 1.5;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.section-divider::before,
.section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--gray-200);
}

.section-divider span {
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

.alert {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
}

.alert-error {
  background: var(--danger-light);
  color: var(--danger);
  border: 1px solid var(--danger);
}

@media (max-width: 480px) {
  .login-card { padding: 28px 20px; }
  .grid-2 { grid-template-columns: 1fr; }
  .form-actions { flex-direction: column-reverse; }
}
</style>
