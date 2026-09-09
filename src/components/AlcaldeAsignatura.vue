<template>
  <div class="alcalde-banner" :class="{ 'alcalde-asignado': !!alcaldeSeleccionado, 'alcalde-pendiente': !alcaldeSeleccionado, expanded }">
    <div class="alcalde-header" @click="toggle">
      <span class="alcalde-icon-box">
        <svg v-if="alcaldeSeleccionado" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/><line x1="2" y1="2" x2="22" y2="22"/>
        </svg>
      </span>
      <div class="alcalde-text">
        <span class="alcalde-label">Alcalde</span>
        <span class="alcalde-nombre">{{ alcaldeSeleccionado?.nombre || 'Sin alcalde asignado' }}</span>
        <span v-if="alcaldeSeleccionado?.celular" class="alcalde-fono">{{ alcaldeSeleccionado.celular }}</span>
      </div>
      <span class="alcalde-chevron">
        <svg v-if="!expanded" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </span>
    </div>

    <div v-if="!alcaldeSeleccionado" class="alcalde-aviso">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      Debe seleccionar o asignar un alcalde para este EDAN
    </div>

    <div v-if="expanded" class="alcalde-body">
      <div v-if="errorGuardado" class="alcalde-error">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        {{ errorGuardado }}
      </div>      <div v-if="cargando" class="alcalde-loading">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
      </div>
      <div v-else-if="!alcaldes.length" class="alcalde-vacio">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
          <line x1="2" y1="2" x2="22" y2="22" stroke-width="2"/>
        </svg>
        <p>No hay alcalde registrado para este municipio</p>
      </div>
      <div v-else class="alcalde-lista">
        <div
          v-for="(u, i) in alcaldes"
          :key="u.id || i"
          class="alcalde-item"
          :class="{ selected: alcaldeSeleccionado?.id === u.id, saving: guardando }"
          @click="!guardando && seleccionar(u)"
        >
          <div class="alcalde-item-avatar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <div class="alcalde-item-info">
            <span class="alcalde-item-nombre">{{ u.nombre || 'Sin nombre' }}</span>
            <span v-if="u.celular" class="alcalde-item-meta">{{ u.celular }}</span>
            <span v-if="u.correo" class="alcalde-item-meta">{{ u.correo }}</span>
          </div>
          <svg v-if="alcaldeSeleccionado?.id === u.id" width="18" height="18" viewBox="0 0 24 24" fill="var(--primary)" stroke="var(--primary)" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        </div>
      </div>
    </div>

    <div v-if="exitoGuardado && !expanded" class="alcalde-exito">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      {{ exitoGuardado }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { usuariosService } from '../api/usuarios'
import { edanV2Service } from '../api/edanV2'

interface AlcaldeInfo {
  id: number
  nombre: string
  celular?: string
  correo?: string
}

const props = defineProps<{
  edanId: number
  idMunicipio: number | null
  idUsuarioActual: number | null
  nombreActual?: string | null
  fonoActual?: string | null
  readonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'asignado', payload: { idUsuario: number; nombre: string; fono: string }): void
}>()

const expanded = ref(false)
const cargando = ref(false)
const guardando = ref(false)
const errorGuardado = ref('')
const exitoGuardado = ref('')
const alcaldes = ref<AlcaldeInfo[]>([])
const alcaldeSeleccionado = ref<AlcaldeInfo | null>(null)

onMounted(() => {
  if (props.nombreActual) {
    alcaldeSeleccionado.value = {
      id: props.idUsuarioActual ?? 0,
      nombre: props.nombreActual,
      celular: props.fonoActual ?? undefined
    }
  }
})

watch(() => props.nombreActual, (v) => {
  if (v && !alcaldeSeleccionado.value) {
    alcaldeSeleccionado.value = {
      id: props.idUsuarioActual ?? 0,
      nombre: v,
      celular: props.fonoActual ?? undefined
    }
  }
})

function toggle() {
  if (props.readonly) return
  expanded.value = !expanded.value
  if (expanded.value && !alcaldes.value.length) {
    cargarAlcaldes()
  }
}

async function cargarAlcaldes() {
  if (!props.idMunicipio) return
  cargando.value = true
  try {
    const users = await usuariosService.getUsuarios({ id_municipio: Number(props.idMunicipio) })
    alcaldes.value = users
      .filter((u: any) => {
        const r = u?.id_rol ?? u?.idRol ?? u?.rol?.id
        return Number(r) === 8
      })
      .map((u: any) => ({
        id: u.id_usuario ?? u.id,
        nombre: u.nombre || '',
        celular: u.celular || '',
        correo: u.correo || ''
      }))
  } catch {
    alcaldes.value = []
  } finally {
    cargando.value = false
  }
}

async function seleccionar(u: AlcaldeInfo) {
  if (props.readonly) return
  errorGuardado.value = ''
  exitoGuardado.value = ''
  guardando.value = true
  try {
    await edanV2Service.updateEdan(props.edanId, {
      id_usuario_alcalde: u.id
    })
    alcaldeSeleccionado.value = u
    expanded.value = false
    exitoGuardado.value = `Alcalde asignado: ${u.nombre}`
    emit('asignado', { idUsuario: u.id, nombre: u.nombre, fono: u.celular || '' })
    setTimeout(() => { exitoGuardado.value = '' }, 4000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail || e?.message || 'Error al guardar'
    errorGuardado.value = String(detail)
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.alcalde-banner {
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  overflow: hidden;
  transition: all 0.2s;
}
.alcalde-banner.alcalde-asignado {
  border-color: #22c55e;
  background: rgba(34, 197, 94, 0.04);
}
.alcalde-banner.alcalde-pendiente {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.04);
}
.alcalde-aviso {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; font-size: 12px; font-weight: 600;
  color: #92400e; background: #fef3c7; border-top: 1px solid #fcd34d;
}
.alcalde-header {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; cursor: pointer;
}
.alcalde-header:hover { background: var(--gray-50); }
.alcalde-icon-box {
  width: 32px; height: 32px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  background: var(--gray-100); color: var(--gray-500);
}
.alcalde-asignado .alcalde-icon-box { background: #dcfce7; color: #16a34a; }
.alcalde-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.alcalde-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--gray-400); letter-spacing: 0.5px; }
.alcalde-nombre { font-size: 13px; font-weight: 700; color: var(--gray-800); }
.alcalde-fono { font-size: 11px; color: var(--gray-500); }
.alcalde-chevron { color: var(--gray-400); flex-shrink: 0; }

.alcalde-body {
  border-top: 1px solid var(--gray-100);
  padding: 12px 14px;
  max-height: 300px; overflow-y: auto;
}
.alcalde-loading { display: flex; justify-content: center; padding: 20px; }
.alcalde-error { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: var(--radius); background: #fef2f2; color: #dc2626; font-size: 12px; font-weight: 500; margin-bottom: 8px; }
.alcalde-exito { display: flex; align-items: center; gap: 6px; padding: 8px 12px; background: #f0fdf4; color: #16a34a; font-size: 12px; font-weight: 600; border-top: 1px solid #bbf7d0; animation: exito-fade 4s ease forwards; }
@keyframes exito-fade { 0%,70% { opacity: 1; max-height: 60px; } 100% { opacity: 0; max-height: 0; padding: 0 12px; } }
.alcalde-vacio { text-align: center; padding: 20px; color: var(--gray-400); }
.alcalde-vacio p { font-size: 12px; margin-top: 8px; }

.alcalde-lista { display: flex; flex-direction: column; gap: 4px; }
.alcalde-item {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px; border-radius: var(--radius); cursor: pointer;
  border: 1px solid transparent; transition: all 0.15s;
}
.alcalde-item:hover { background: var(--gray-50); border-color: var(--gray-100); }
.alcalde-item.selected { background: #eff6ff; border-color: #bfdbfe; }
.alcalde-item-avatar {
  width: 32px; height: 32px; border-radius: 50%;
  background: var(--gray-100); color: var(--gray-400);
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.alcalde-item.selected .alcalde-item-avatar { background: #dbeafe; color: #2563eb; }
.alcalde-item-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.alcalde-item-nombre { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.alcalde-item-meta { font-size: 11px; color: var(--gray-500); }
</style>
