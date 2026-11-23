<template>
  <!--
    Aviso de estado de un catálogo.

    Por qué existe: cada `fetch*` del store hacía `catch { lista = [] }`, así que
    un 502 del gateway (o un envoltorio inesperado) se veía idéntico a "el
    catálogo no tiene datos": select VACÍO Y MUDO. El store ahora registra la
    causa (`fallas`) y dice de dónde salieron los datos (`origen`:
    api | cache | respaldo | vacio), y esto lo muestra.

    Es la versión web de la cascada de la app:
      API → SQLite → `kTiposLocalidadId`  (edan_page01.dart:394-396)
    donde el escalón del medio es localStorage, porque en la web no hay SQLite.
  -->
  <div v-if="mensaje" class="ca-aviso" :class="`es-${tono}`" role="status">
    <span class="ca-icono" aria-hidden="true">
      <svg v-if="tono === 'ok'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    </span>

    <span class="ca-cuerpo">
      <strong class="ca-titulo">{{ titulo }}</strong>
      <span class="ca-mensaje">{{ mensaje }}</span>
    </span>

    <button v-if="puedeReintentar" type="button" class="ca-btn" :disabled="reintentando" @click="onClick">
      <svg v-if="!reintentando" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="23 4 23 10 17 10" />
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
      </svg>
      {{ reintentando ? 'Reintentando…' : 'Reintentar' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogosStore } from '../../stores/catalogos'
import { edadLegible } from '../../utils/catalogoCache'

/**
 * `clave` es el nombre exacto dentro de `catalogos.fallas` / `catalogos.origen`
 * (tiposLocalidad, tiposEvento, gruposEtarios, gruposVulnerables, cultivos,
 * pecuario, departamentos…).
 */
const props = withDefaults(
  defineProps<{
    clave: string
    /** Nombre del catálogo para el usuario. */
    titulo?: string
    /** Lista ya cargada: con datos, el aviso pasa a ser informativo. */
    lista?: unknown[]
  }>(),
  { titulo: 'Catálogo', lista: undefined }
)

const catalogos = useCatalogosStore()
const reintentando = ref(false)

const tieneDatos = computed(() => Array.isArray(props.lista) && props.lista.length > 0)
const falla = computed(() => catalogos.fallas[props.clave] || '')
const deDonde = computed(() => catalogos.origen[props.clave] || '')

/**
 * Con datos NO se ofrece reintento: no estorba. Con lista vacía y falla
 * registrada, el botón es lo único que puede arreglarlo.
 */
const puedeReintentar = computed(() => !tieneDatos.value && !!falla.value)

const tono = computed<'ok' | 'aviso' | 'error'>(() => {
  if (!tieneDatos.value) return falla.value ? 'error' : 'aviso'
  return deDonde.value === 'api' ? 'ok' : 'aviso'
})

const mensaje = computed(() => {
  // 1) Sin datos y con error: la causa real, siempre.
  if (!tieneDatos.value) {
    if (falla.value) return `No se pudieron cargar las opciones. ${falla.value}`
    return 'El catálogo no devolvió opciones. Recargue o reintente.'
  }
  // 2) Con datos venidos de la caché: avisar que pueden estar desactualizados.
  if (deDonde.value === 'cache') {
    const cuando = edadLegible(props.clave)
    return `${props.titulo}: mostrando la última copia guardada${cuando ? ` (${cuando})` : ''} porque el servidor no respondió.`
  }
  // 3) Con datos del respaldo duro de la app.
  if (deDonde.value === 'respaldo') {
    return `${props.titulo}: usando el listado fijo de la aplicación porque el servidor no respondió.`
  }
  // 4) Falla de otro catálogo, pero ESTE sí tiene datos: nada que mostrar.
  return ''
})

async function onClick() {
  if (reintentando.value) return
  reintentando.value = true
  try {
    await catalogos.reintentar(props.clave)
  } finally {
    reintentando.value = false
  }
}
</script>

<style scoped>
.ca-aviso {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff8e1;
  border: 1px solid #ffb300;
  color: #6b4a00;
}
.ca-aviso.es-error {
  background: #fef2f2;
  border-color: #fca5a5;
  color: #7f1d1d;
}
.ca-aviso.es-ok {
  background: #f0fdf4;
  border-color: #86efac;
  color: #14532d;
}

.ca-icono {
  flex-shrink: 0;
  display: inline-flex;
  margin-top: 1px;
  color: #b26a00;
}
.es-error .ca-icono { color: #b91c1c; }
.es-ok .ca-icono { color: #15803d; }

.ca-cuerpo {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  line-height: 1.45;
}
.ca-titulo {
  font-size: 12px;
  font-weight: 700;
}
.es-ok .ca-titulo { color: #15803d; }
.es-error .ca-titulo { color: #b91c1c; }
.ca-mensaje { overflow-wrap: anywhere; }

.ca-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid currentColor;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.ca-btn:hover:not(:disabled) { background: rgba(0, 0, 0, 0.06); }
.ca-btn:disabled { opacity: 0.6; cursor: default; }
</style>
