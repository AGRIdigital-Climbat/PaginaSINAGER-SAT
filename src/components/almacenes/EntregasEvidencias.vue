<template>
  <div class="ee-page">
    <header class="ee-head">
      <h3>Entregas por familia + evidencia</h3>
    </header>

    <div class="ee-form">
      <div class="ee-row">
        <label>PECOSA</label>
        <select v-model="form.idEntrega">
          <option :value="null">Seleccionar…</option>
          <option v-for="p in pecosas" :key="p.idEntrega ?? p.id" :value="p.idEntrega ?? p.id">
            {{ p.nroOrden || p.numeroOrden || 'PECOSA #' + (p.idEntrega ?? p.id) }} ({{ p.estado || p.estadoDespacho }})
          </option>
        </select>
      </div>
      <div class="ee-row">
        <label>ID familia</label>
        <input v-model="form.idFamilia" type="number" />
      </div>
      <div class="ee-row">
        <label>Código familia</label>
        <input v-model="form.codigoFamilia" />
      </div>
      <div class="ee-row">
        <label>CI jefe</label>
        <input v-model="form.ciJefe" />
      </div>
      <div class="ee-row">
        <label>Nombre jefe</label>
        <input v-model="form.nombreJefe" />
      </div>
      <div class="ee-row">
        <label>Método verificación</label>
        <select v-model="form.metodo">
          <option value="CI_FISICO">CI físico</option>
          <option value="FOTO">Foto</option>
        </select>
      </div>
      <div class="ee-row">
        <label>Lat</label>
        <input v-model="form.lat" type="number" step="0.0001" />
      </div>
      <div class="ee-row">
        <label>Lon</label>
        <input v-model="form.lon" type="number" step="0.0001" />
      </div>
      <div class="ee-row">
        <label>Cantidad (artículo)</label>
        <input v-model="form.cantidad" type="number" />
      </div>
      <div class="ee-row">
        <label>ID artículo</label>
        <input v-model="form.idArticulo" type="number" />
      </div>
      <button class="btn" :disabled="enviando" @click="registrarEntrega">
        {{ enviando ? 'Registrando…' : 'Registrar entrega' }}
      </button>
      <p v-if="mensaje" class="ee-msg" :class="mensajeTipo">{{ mensaje }}</p>
    </div>

    <div class="ee-foto">
      <h4>Subir evidencia (foto)</h4>
      <input type="file" accept="image/*" @change="onFile" />
      <div class="ee-row">
        <label>local_uuid entrega</label>
        <input v-model="foto.localUuidEntrega" />
      </div>
      <div class="ee-row">
        <label>local_uuid evidencia</label>
        <input v-model="foto.localUuidEvidencia" />
      </div>
      <div class="ee-row">
        <label>Tipo evidencia</label>
        <select v-model="foto.tipo">
          <option value="FOTO_ENTREGA">FOTO_ENTREGA</option>
          <option value="FOTO_IDENTIFICACION">FOTO_IDENTIFICACION</option>
        </select>
      </div>
      <button class="btn" :disabled="subiendo || !foto.file" @click="subirFoto">
        {{ subiendo ? 'Subiendo…' : 'Subir foto' }}
      </button>
      <p v-if="fotoMsg" class="ee-msg" :class="fotoMsgTipo">{{ fotoMsg }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { almacenesService } from '../../api/almacenes'
import { almacenesPuedeGestionar } from '../../utils/almacenesPermisos'

/** When used from the PECOSA detail, preselect the order so the operator
 *  does not have to pick ids by hand. */
const props = defineProps<{ idEntrega?: number | null }>()
const emit = defineEmits<{ (e: 'cambio'): void }>()
const puedeGestionar = computed(() => almacenesPuedeGestionar())

const enviando = ref(false)
const subiendo = ref(false)
const mensaje = ref('')
const mensajeTipo = ref<'ok' | 'err'>('ok')
const fotoMsg = ref('')
const fotoMsgTipo = ref<'ok' | 'err'>('ok')

const pecosas = ref<any[]>([])

const form = ref({
  idEntrega: null as number | null,
  idFamilia: null as number | null,
  codigoFamilia: '',
  ciJefe: '',
  nombreJefe: '',
  metodo: 'CI_FISICO',
  lat: null as number | null,
  lon: null as number | null,
  cantidad: 1,
  idArticulo: null as number | null
})
watch(
  () => props.idEntrega,
  (v) => { if (v != null) form.value.idEntrega = Number(v) },
  { immediate: true }
)

const foto = ref({
  file: null as File | null,
  localUuidEntrega: '',
  localUuidEvidencia: '',
  tipo: 'FOTO_ENTREGA'
})

function onFile(e: any) {
  const f = e?.target?.files?.[0]
  foto.value.file = f || null
}

async function registrarEntrega() {
  if (!puedeGestionar.value) { mensaje.value = 'Tu rol tiene acceso de solo lectura.'; mensajeTipo.value = 'err'; return }
  if (!form.value.idEntrega) {
    mensaje.value = 'Falta id_entrega'
    mensajeTipo.value = 'err'
    return
  }
  enviando.value = true
  mensaje.value = ''
  try {
    const localUuid = crypto.randomUUID()
    await almacenesService.syncEntregas({
      dispositivoId: 'WEB',
      entregas: [{
        idEntrega: form.value.idEntrega,
        idFamilia: form.value.idFamilia,
        codigoFamilia: form.value.codigoFamilia,
        ciJefeFamilia: form.value.ciJefe,
        nombreJefeFamilia: form.value.nombreJefe,
        metodoVerificacion: form.value.metodo,
        localUuid,
        horaDispositivo: new Date().toISOString(),
        lat: form.value.lat,
        lon: form.value.lon,
        detalle: form.value.idArticulo ? [{ idArticulo: form.value.idArticulo, cantidad: form.value.cantidad }] : []
      }]
    })
    mensaje.value = 'Entrega registrada correctamente'
    mensajeTipo.value = 'ok'
    emit('cambio')
  } catch (e: any) {
    mensaje.value = e?.response?.data?.detail || e?.message || 'Error al registrar entrega'
    mensajeTipo.value = 'err'
  } finally {
    enviando.value = false
  }
}

async function subirFoto() {
  if (!puedeGestionar.value) { fotoMsg.value = 'Tu rol tiene acceso de solo lectura.'; fotoMsgTipo.value = 'err'; return }
  if (!foto.value.file) return
  subiendo.value = true
  fotoMsg.value = ''
  try {
    const fd = new FormData()
    fd.append('archivo', foto.value.file)
    fd.append('tipo_evidencia', foto.value.tipo)
    fd.append('local_uuid_evidencia', foto.value.localUuidEvidencia || crypto.randomUUID())
    fd.append('local_uuid_entrega', foto.value.localUuidEntrega)
    fd.append('id_entrega', String(form.value.idEntrega ?? ''))
    if (form.value.lat != null) fd.append('lat', String(form.value.lat))
    if (form.value.lon != null) fd.append('lon', String(form.value.lon))
    fd.append('hora_dispositivo', new Date().toISOString())
    await almacenesService.subirEvidenciaOffline(fd)
    fotoMsg.value = 'Foto subida correctamente'
    fotoMsgTipo.value = 'ok'
    emit('cambio')
  } catch (e: any) {
    fotoMsg.value = e?.response?.data?.detail || e?.message || 'Error al subir foto'
    fotoMsgTipo.value = 'err'
  } finally {
    subiendo.value = false
  }
}

onMounted(async () => {
  try {
    pecosas.value = await almacenesService.listarPecosas()
  } catch {
    pecosas.value = []
  }
})
</script>

<style scoped>
.ee-page { margin-top: 1.5rem; background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); padding: 1rem; }
.ee-head { margin-bottom: 0.75rem; }
.ee-head h3 { font-size: 1rem; font-weight: 700; color: var(--gray-800); margin: 0; }
.ee-form, .ee-foto { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.5rem; align-items: end; margin-bottom: 1rem; }
.ee-row { display: flex; flex-direction: column; gap: 0.25rem; }
.ee-row label { font-size: 0.75rem; color: var(--gray-600); font-weight: 600; }
.ee-row input, .ee-row select { padding: 0.4rem; border: 1px solid var(--gray-200); border-radius: var(--radius-md, 8px); font-size: 0.85rem; }
.ee-msg { grid-column: 1 / -1; font-size: 0.85rem; }
.ee-msg.ok { color: var(--success, #15803D); }
.ee-msg.err { color: var(--danger, #B91C1C); }
.ee-foto h4 { font-size: 0.9rem; font-weight: 700; color: var(--gray-800); margin: 0 0 0.5rem; }
.btn { padding: 0.4rem 0.8rem; border: none; background: var(--primary); color: var(--white); border-radius: var(--radius-md, 8px); cursor: pointer; font-size: 0.85rem; font-weight: 600; }
</style>