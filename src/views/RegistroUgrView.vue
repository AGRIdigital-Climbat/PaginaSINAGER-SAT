<template>
  <div class="register-ugr-page">
    <div class="register-card">
      <div v-if="!success">
        <div class="card-header">
          <div class="logo-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="M12 8v4M12 16h.01"/>
            </svg>
          </div>
          <h1>Registro de usuarios</h1>
          <p class="subtitle">SINAGER-SAT</p>
        </div>

        <div class="info-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          <span>La información registrada debe ser verídica y actualizada. Los datos proporcionados serán objeto de verificación por las instancias competentes para la validación y aprobación de la cuenta de usuario.</span>
        </div>

        <div v-if="errorMessage" class="alert alert-error">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          {{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="form-section">
            <h3>Datos de Acceso</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Usuario</label>
                <input v-model="form.usuario" type="text" class="input" :class="{ error: errors.usuario }" placeholder="Nombre de usuario" required />
                <span v-if="errors.usuario" class="error-text">{{ errors.usuario }}</span>
              </div>
              <div class="input-group">
                <label class="required">Contraseña</label>
                <input v-model="form.contrasena" type="password" class="input" :class="{ error: errors.contrasena }" placeholder="Minimo 6 caracteres" required />
                <span v-if="errors.contrasena" class="error-text">{{ errors.contrasena }}</span>
              </div>
              <div class="input-group">
                <label class="required">Confirmar Contraseña</label>
                <input v-model="form.confirmarContrasena" type="password" class="input" :class="{ error: errors.confirmarContrasena }" placeholder="Repita la contrasena" required />
                <span v-if="errors.confirmarContrasena" class="error-text">{{ errors.confirmarContrasena }}</span>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Datos Personales</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Nombre completo</label>
                <input v-model="form.nombre" type="text" class="input" :class="{ error: errors.nombre }" placeholder="Nombre y apellidos" required />
                <span v-if="errors.nombre" class="error-text">{{ errors.nombre }}</span>
              </div>
              <div class="input-group">
                <label class="required">Carnet de identidad</label>
                <input v-model="form.carnet" type="text" class="input" :class="{ error: errors.carnet }" placeholder="Numero de carnet" required />
                <span v-if="errors.carnet" class="error-text">{{ errors.carnet }}</span>
              </div>
              <div class="input-group">
                <label class="required">Celular</label>
                <input v-model="form.celular" type="tel" class="input" :class="{ error: errors.celular }" placeholder="Numero de celular" required />
                <span v-if="errors.celular" class="error-text">{{ errors.celular }}</span>
              </div>
              <div class="input-group">
                <label class="required">Correo electrónico</label>
                <input v-model="form.correo" type="email" class="input" :class="{ error: errors.correo }" placeholder="correo@ejemplo.com" required />
                <span v-if="errors.correo" class="error-text">{{ errors.correo }}</span>
              </div>
              <div class="input-group">
                <label class="required">Cargo</label>
                <input v-model="form.cargo" type="text" class="input" :class="{ error: errors.cargo }" placeholder="Cargo que desempena" required />
                <span v-if="errors.cargo" class="error-text">{{ errors.cargo }}</span>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Ubicacion geografica</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Departamento</label>
                <select v-model="form.id_departamento" class="input" :class="{ error: errors.id_departamento }" required @change="onDepartamentoChange">
                  <option value="" disabled>Seleccione departamento</option>
                  <option v-for="d in departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                </select>
                <span v-if="errors.id_departamento" class="error-text">{{ errors.id_departamento }}</span>
              </div>
              <div class="input-group">
                <label class="required">Provincia</label>
                <select v-model="form.id_provincia" class="input" :class="{ error: errors.id_provincia }" required :disabled="!form.id_departamento" @change="onProvinciaChange">
                  <option value="" disabled>Seleccione provincia</option>
                  <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
                <span v-if="errors.id_provincia" class="error-text">{{ errors.id_provincia }}</span>
              </div>
              <div class="input-group">
                <label class="required">Municipio</label>
                <select v-model="form.id_municipio" class="input" :class="{ error: errors.id_municipio }" required :disabled="!form.id_provincia">
                  <option value="" disabled>Seleccione municipio</option>
                  <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
                <span v-if="errors.id_municipio" class="error-text">{{ errors.id_municipio }}</span>
              </div>
              <div class="input-group">
                <label class="required">Comunidad</label>
                <input v-model="form.comunidad" type="text" class="input" :class="{ error: errors.comunidad }" placeholder="Nombre de la comunidad" required />
                <span v-if="errors.comunidad" class="error-text">{{ errors.comunidad }}</span>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <a href="/login" class="btn btn-secondary">Cancelar</a>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              <span v-if="submitting" class="loading-spinner"></span>
              {{ submitting ? 'Registrando...' : 'Registrarse' }}
            </button>
          </div>
        </form>
      </div>

      <div v-else class="success-screen">
        <div class="success-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        </div>
        <h2>Registro Exitoso</h2>
        <p class="success-msg">Tu cuenta ha sido creada correctamente.</p>

        <div class="credentials-box">
          <p class="credentials-label">Tus credenciales de acceso:</p>
          <div class="credential-item">
            <span class="credential-key">Usuario:</span>
            <span class="credential-value">{{ savedUsuario }}</span>
          </div>
          <div class="credential-item">
            <span class="credential-key">Contrasena:</span>
            <span class="credential-value">{{ savedContrasena }}</span>
          </div>
        </div>

        <div class="success-instructions">
          <p>Sigue estos pasos para acceder:</p>
          <ol>
            <li>Descarga la aplicacion SINAGER-SAT</li>
            <li>Abre la aplicacion e inicia sesion con tus credenciales</li>
          </ol>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { publicApi } from '../api/config'

const departamentos = ref<any[]>([])
const provincias = ref<any[]>([])
const municipios = ref<any[]>([])

const form = reactive({
  usuario: '',
  contrasena: '',
  confirmarContrasena: '',
  nombre: '',
  carnet: '',
  celular: '',
  correo: '',
  cargo: '',
  id_departamento: '' as string | number,
  id_provincia: '' as string | number,
  id_municipio: '' as string | number,
  comunidad: ''
})

const errors = reactive<Record<string, string>>({})
const submitting = ref(false)
const errorMessage = ref('')
const success = ref(false)
const savedUsuario = ref('')
const savedContrasena = ref('')

onMounted(async () => {
  try {
    const { data } = await publicApi.get('/shared/departamentos')
    departamentos.value = (data.data || data).sort((a: any, b: any) => (a.nombre || '').localeCompare(b.nombre || '', 'es'))
  } catch {
    departamentos.value = []
  }
})

function validate(): boolean {
  const e: Record<string, string> = {}

  if (!form.usuario.trim()) e.usuario = 'El usuario es obligatorio'
  if (!form.contrasena) e.contrasena = 'La contrasena es obligatoria'
  else if (form.contrasena.length < 6) e.contrasena = 'Minimo 6 caracteres'
  if (form.contrasena !== form.confirmarContrasena) e.confirmarContrasena = 'Las contrasenas no coinciden'
  if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio'
  if (!form.carnet.trim()) e.carnet = 'El carnet es obligatorio'
  if (!form.celular.trim()) e.celular = 'El celular es obligatorio'
  if (!form.correo.trim()) e.correo = 'El correo es obligatorio'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo)) e.correo = 'Correo invalido'
  if (!form.cargo.trim()) e.cargo = 'El cargo es obligatorio'
  if (!form.id_departamento) e.id_departamento = 'Seleccione un departamento'
  if (!form.id_provincia) e.id_provincia = 'Seleccione una provincia'
  if (!form.id_municipio) e.id_municipio = 'Seleccione un municipio'
  if (!form.comunidad.trim()) e.comunidad = 'La comunidad es obligatoria'

  Object.keys(errors).forEach(k => delete errors[k])
  Object.assign(errors, e)
  return Object.keys(e).length === 0
}

async function onDepartamentoChange() {
  form.id_provincia = ''
  form.id_municipio = ''
  provincias.value = []
  municipios.value = []
  if (form.id_departamento) {
    try {
      const { data } = await publicApi.get('/shared/provincias', { params: { id_departamento: form.id_departamento } })
      provincias.value = (data.data || data).sort((a: any, b: any) => (a.nombre || '').localeCompare(b.nombre || '', 'es'))
    } catch {
      provincias.value = []
    }
  }
}

async function onProvinciaChange() {
  form.id_municipio = ''
  municipios.value = []
  if (form.id_provincia) {
    try {
      const { data } = await publicApi.get('/shared/municipios', { params: { id_provincia: form.id_provincia, id_departamento: form.id_departamento } })
      municipios.value = (data.data || data).sort((a: any, b: any) => (a.nombre || '').localeCompare(b.nombre || '', 'es'))
    } catch {
      municipios.value = []
    }
  }
}

async function handleSubmit() {
  errorMessage.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const usuario = form.usuario.trim()
    await publicApi.post('/auth/register', {
      usuario,
      contrasena: form.contrasena,
      nombre: form.nombre.trim(),
      celular: form.celular.trim(),
      carnet: form.carnet.trim(),
      comunidad: form.comunidad.trim(),
      correo: form.correo.trim(),
      cargo: form.cargo.trim(),
      id_departamento: Number(form.id_departamento),
      id_provincia: Number(form.id_provincia),
      id_municipio: Number(form.id_municipio),
      id_rol: 4,
      activo: true
    })

    savedUsuario.value = usuario
    savedContrasena.value = form.contrasena
    success.value = true
  } catch (e: any) {
    errorMessage.value = e.response?.data?.detail || e.response?.data?.message || 'Error al registrar usuario'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.register-ugr-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%);
  padding: 24px;
}

.register-card {
  background: var(--white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  width: 100%;
  max-width: 640px;
  padding: 32px;
}

.card-header {
  text-align: center;
  margin-bottom: 24px;
}

.card-header .logo-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background: var(--primary-50);
  color: var(--primary);
  border-radius: 50%;
  margin-bottom: 12px;
}

.card-header h1 {
  font-size: 22px;
  font-weight: 800;
  color: var(--gray-900);
  margin: 0;
}

.card-header .subtitle {
  font-size: 13px;
  color: var(--gray-500);
  margin: 4px 0 0;
}

.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 14px;
  background: var(--primary-50);
  border: 1px solid var(--primary-200);
  border-radius: var(--radius);
  margin-bottom: 20px;
  font-size: 12px;
  color: var(--primary);
  line-height: 1.5;
}

.info-banner svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.alert {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: var(--radius);
  margin-bottom: 20px;
  font-size: 13px;
  line-height: 1.4;
}

.alert-error {
  background: var(--danger-light);
  color: var(--danger);
  border: 1px solid var(--danger);
}

.form-section {
  margin-bottom: 20px;
}

.form-section h3 {
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-700);
  margin: 0 0 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--gray-100);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.form-grid .input-group:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--gray-100);
}

.loading-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  vertical-align: middle;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.success-screen {
  text-align: center;
  padding: 20px 0;
}

.success-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  background: var(--success-light);
  color: var(--success);
  border-radius: 50%;
  margin-bottom: 16px;
}

.success-screen h2 {
  font-size: 20px;
  font-weight: 800;
  color: var(--gray-900);
  margin: 0 0 8px;
}

.success-msg {
  font-size: 14px;
  color: var(--gray-500);
  margin: 0 0 20px;
}

.credentials-box {
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 16px;
  margin-bottom: 20px;
  text-align: left;
}

.credentials-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 0 0 10px;
}

.credential-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid var(--gray-100);
}

.credential-item:last-child {
  border-bottom: none;
}

.credential-key {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-600);
  min-width: 100px;
}

.credential-value {
  font-size: 14px;
  font-weight: 700;
  color: var(--primary);
  font-family: monospace;
}

.success-instructions {
  background: var(--success-light);
  border: 1px solid var(--success);
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 20px;
  text-align: left;
}

.success-instructions p {
  font-size: 13px;
  font-weight: 600;
  color: var(--success-dark);
  margin: 0 0 8px;
}

.success-instructions ol {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: var(--gray-700);
  line-height: 1.8;
}

.btn-block {
  display: block;
  width: 100%;
  text-align: center;
}

@media (max-width: 640px) {
  .register-ugr-page {
    padding: 12px;
    align-items: flex-start;
    padding-top: 24px;
  }

  .register-card {
    padding: 16px;
    border-radius: 12px;
  }

  .card-header .logo-icon {
    width: 48px;
    height: 48px;
  }

  .card-header .logo-icon svg {
    width: 28px;
    height: 28px;
  }

  .card-header h1 {
    font-size: 18px;
  }

  .card-header .subtitle {
    font-size: 12px;
  }

  .info-banner {
    font-size: 11px;
    padding: 8px 10px;
    margin-bottom: 16px;
  }

  .form-section {
    margin-bottom: 16px;
  }

  .form-section h3 {
    font-size: 13px;
    margin-bottom: 10px;
  }

  .form-grid {
    gap: 12px;
  }

  .input {
    min-height: 48px;
    font-size: 16px;
  }

  select.input {
    min-height: 48px;
    font-size: 16px;
  }

  .form-actions {
    flex-direction: column-reverse;
    gap: 8px;
    margin-top: 20px;
    padding-top: 16px;
  }

  .form-actions .btn {
    width: 100%;
    min-height: 48px;
    font-size: 15px;
  }

  .alert {
    font-size: 12px;
    padding: 8px 12px;
  }

  .success-screen {
    padding: 16px 0;
  }

  .success-icon {
    width: 56px;
    height: 56px;
  }

  .success-icon svg {
    width: 32px;
    height: 32px;
  }

  .success-screen h2 {
    font-size: 18px;
  }

  .success-msg {
    font-size: 13px;
  }

  .credentials-box {
    padding: 12px;
  }

  .credential-key {
    font-size: 12px;
    min-width: 90px;
  }

  .credential-value {
    font-size: 13px;
    word-break: break-all;
  }

  .success-instructions {
    padding: 12px;
  }

  .success-instructions p {
    font-size: 12px;
  }

  .success-instructions ol {
    font-size: 12px;
  }
}
</style>
