<template>
  <div class="tab-pane">
    <header class="tab-header">
      <div>
        <h3>Biblioteca de normas</h3>
        <div class="sub">{{ docs.length }} documento(s) en la base de conocimiento</div>
      </div>
      <div class="header-actions">
        <button class="btn-m btn-ghost" @click="loadDocumentos">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          Actualizar
        </button>
        <button class="btn-m btn-primary" @click="mostrarUpload = true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/></svg>
          Subir documento
        </button>
      </div>
    </header>

    <div v-if="cargando" class="loading-area"><div class="spinner"></div></div>

    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <div v-else-if="docs.length === 0" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="1.5"><path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/></svg>
      <p>No hay documentos cargados</p>
    </div>

    <div v-else class="docs-grid">
      <div v-for="d in docs" :key="d.id" class="doc-card">
        <div class="doc-card-header">
          <span class="doc-type-badge">{{ d.tipo_nombre || 'Documento' }}</span>
          <span class="doc-id">#{{ d.id }}</span>
        </div>
        <h4 class="doc-title">{{ d.titulo }}</h4>
        <div class="doc-meta">
          <span v-if="d.fecha_norma">{{ fechaCorta(d.fecha_norma) }}</span>
          <span v-if="d.num_chunks">{{ d.num_chunks }} secciones</span>
        </div>
        <div class="doc-actions">
          <a :href="descargarUrl(d.id)" target="_blank" class="btn-m btn-ghost btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            Ver PDF
          </a>
          <button class="btn-m btn-ghost btn-sm btn-danger" @click="eliminar(d.id, d.titulo)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            Eliminar
          </button>
        </div>
      </div>
    </div>

    <div v-if="mostrarUpload" class="modal-overlay" @click.self="mostrarUpload = false">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Subir documento PDF</h3>
          <button class="btn-close" @click="mostrarUpload = false">&times;</button>
        </div>
        <form @submit.prevent="subir" class="modal-body">
          <div class="input-group">
            <label class="required">Titulo</label>
            <input v-model="uploadForm.titulo" type="text" class="form-input" required />
          </div>
          <div class="input-group">
            <label class="required">Tipo de norma</label>
            <select v-model="uploadForm.tipo_id" class="form-input" required>
              <option value="" disabled>Seleccione...</option>
              <option v-for="t in tipos" :key="t.id" :value="t.id">{{ t.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Fecha de la norma</label>
            <input v-model="uploadForm.fecha_norma" type="date" class="form-input" />
          </div>
          <div class="input-group">
            <label class="required">Archivo PDF</label>
            <input type="file" accept=".pdf" @change="onFileChange" class="form-input" required />
          </div>
          <div v-if="uploadError" class="error-msg">{{ uploadError }}</div>
          <div class="modal-actions">
            <button type="button" class="btn-m btn-ghost" @click="mostrarUpload = false">Cancelar</button>
            <button type="submit" class="btn-m btn-primary" :disabled="subiendo">
              {{ subiendo ? 'Subiendo...' : 'Subir documento' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { fechaCorta } from '../../utils/motoria'

interface Tipo { id: number; nombre: string; activo?: boolean }
interface Doc { id: number; titulo: string; tipo_nombre?: string; fecha_norma?: string; num_chunks?: number }

const tipos = ref<Tipo[]>([])
const docs = ref<Doc[]>([])
const cargando = ref(false)
const error = ref('')
const mostrarUpload = ref(false)
const subiendo = ref(false)
const uploadError = ref('')
const uploadFile = ref<File | null>(null)
const uploadForm = reactive({ titulo: '', tipo_id: '', fecha_norma: '' })

async function loadTipos() {
  try {
    const r = await motoriaApi.tipos()
    const d = await r.json()
    tipos.value = (d.tipos || []).filter((t: Tipo) => t.activo !== false)
  } catch { tipos.value = [] }
}

async function loadDocumentos() {
  cargando.value = true
  error.value = ''
  try {
    const r = await motoriaApi.documentos()
    const d = await r.json()
    docs.value = d.documentos || []
  } catch { error.value = 'Error al cargar los documentos' }
  finally { cargando.value = false }
}

onMounted(async () => { await Promise.all([loadTipos(), loadDocumentos()]) })

function descargarUrl(id: number) { return motoriaApi.descargarDoc(id) + '?inline=1' }

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  uploadFile.value = input.files?.[0] || null
}

async function subir() {
  if (!uploadFile.value) return
  subiendo.value = true
  uploadError.value = ''
  try {
    const fd = new FormData()
    fd.append('archivo', uploadFile.value)
    fd.append('titulo', uploadForm.titulo)
    fd.append('tipo_id', uploadForm.tipo_id)
    if (uploadForm.fecha_norma) fd.append('fecha_norma', uploadForm.fecha_norma)

    const r = await motoriaApi.subir(fd)

    if (!r.ok) {
      let errMsg = `Error ${r.status}`
      try {
        const errData = await r.json()
        errMsg = errData.detail || errData.message || errData.error || errMsg
      } catch { /* ignore parse error */ }
      uploadError.value = errMsg
      return
    }

    const d = await r.json()
    if (d.error) { uploadError.value = d.error; return }

    mostrarUpload.value = false
    uploadForm.titulo = ''; uploadForm.tipo_id = ''; uploadForm.fecha_norma = ''
    uploadFile.value = null
    showToast('Documento subido correctamente')
    await loadDocumentos()
  } catch (err: any) { uploadError.value = 'Error al subir: ' + err.message }
  finally { subiendo.value = false }
}

function showToast(msg: string) {
  const toast = document.createElement('div')
  toast.className = 'motoria-toast'
  toast.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg><span>${msg}</span>`
  document.body.appendChild(toast)
  setTimeout(() => toast.remove(), 3000)
}

async function eliminar(id: number, titulo: string) {
  if (!confirm(`Eliminar "${titulo}" y todos sus secciones indexadas?`)) return
  try {
    const r = await motoriaApi.borrarDocumento(id)
    const d = await r.json()
    alert(d.mensaje || 'Documento eliminado')
    await loadDocumentos()
  } catch { alert('Error al eliminar el documento') }
}
</script>

<style scoped>
.tab-pane { max-width: 900px; margin: 0 auto; padding: 24px 0; }
.tab-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
.tab-header h3 { font-size: 20px; font-weight: 800; color: var(--gray-900); }
.tab-header .sub { font-size: 13px; color: var(--gray-500); margin-top: 4px; }
.header-actions { display: flex; gap: 8px; }

.btn-m { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; transition: all 0.15s; }
.btn-primary { background: var(--primary-light); color: #fff; }
.btn-primary:hover { background: var(--primary); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-ghost { background: transparent; color: var(--gray-500); border: 1px solid var(--gray-200); }
.btn-ghost:hover { background: var(--gray-50); color: var(--gray-900); }
.btn-sm { padding: 6px 10px; font-size: 12px; }
.btn-danger { color: var(--danger); }
.btn-danger:hover { background: rgba(225,29,72,0.09); }

.loading-area { display: flex; justify-content: center; padding: 60px; }
.spinner { width: 32px; height: 32px; border: 3px solid var(--gray-200); border-top-color: var(--primary-light); border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-msg { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: rgba(225,29,72,0.09); border: 1px solid rgba(225,29,72,0.3); border-radius: 10px; color: var(--danger); font-size: 13px; }

.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; text-align: center; }
.empty-state p { font-size: 14px; color: var(--gray-400); margin-top: 12px; }

.docs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
.doc-card { background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 16px; transition: box-shadow 0.15s; }
.doc-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
.doc-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.doc-type-badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; background: rgba(99,102,241,0.09); color: var(--primary-light); }
.doc-id { font-size: 11px; color: var(--gray-400); font-family: monospace; }
.doc-title { font-size: 14px; font-weight: 700; color: var(--gray-900); margin-bottom: 8px; line-height: 1.3; }
.doc-meta { display: flex; gap: 12px; font-size: 12px; color: var(--gray-400); margin-bottom: 12px; }
.doc-actions { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid var(--gray-200); }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; }
.modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 40px rgba(0,0,0,0.15); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--gray-200); }
.modal-header h3 { font-size: 18px; font-weight: 700; }
.btn-close { width: 32px; height: 32px; border: none; background: var(--gray-50); border-radius: 50%; font-size: 18px; cursor: pointer; color: var(--gray-500); display: flex; align-items: center; justify-content: center; }
.modal-body { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--gray-200); }

.input-group { display: flex; flex-direction: column; gap: 6px; }
.input-group label { font-size: 13px; font-weight: 600; color: var(--gray-500); }
.input-group .required::after { content: ' *'; color: var(--danger); }
.form-input { width: 100%; padding: 10px 14px; border: 1.5px solid var(--gray-200); border-radius: 8px; font-size: 14px; font-family: inherit; color: var(--gray-900); background: #fff; outline: none; transition: border-color 0.15s; }
.form-input:focus { border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }

:global(.motoria-toast) {
  position: fixed; bottom: 24px; right: 24px; z-index: 300;
  background: var(--success-dark); color: white; padding: 14px 20px; border-radius: 12px;
  display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600;
  box-shadow: 0 12px 32px rgba(0,0,0,0.2); border: 1px solid var(--success-dark);
  animation: toastSlide 0.3s ease;
}
@keyframes toastSlide { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
</style>
