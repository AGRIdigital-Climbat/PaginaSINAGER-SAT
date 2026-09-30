<template>
  <span class="badge" :class="clase">{{ etiqueta }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { claveEstadoEvento, claveEstadoFormulario, etiquetaEstadoEvento, etiquetaEstadoFormulario } from '../../utils/rida'

const props = withDefaults(
  defineProps<{
    tipo: 'evento' | 'formulario'
    anulado?: boolean | null
    idEstado?: number | null
    estado?: { codigo?: string | null; nombre?: string | null } | string | null
    codigo?: string | null
    nombre?: string | null
  }>(),
  { anulado: false, idEstado: null, estado: null, codigo: null, nombre: null }
)

const etiqueta = computed(() =>
  props.tipo === 'evento'
    ? etiquetaEstadoEvento(props)
    : etiquetaEstadoFormulario(props.estado || props.codigo || props.nombre)
)

const clase = computed(() => {
  if (props.tipo === 'evento') {
    const k = claveEstadoEvento(props)
    return k === 'anulado' ? 'badge-danger' : k === 'cerrado' ? 'badge-gray' : 'badge-success'
  }
  const k = claveEstadoFormulario(props.estado || props.codigo || props.nombre)
  return k === 'cerrado' ? 'badge-gray' : k === 'proceso' ? 'badge-success' : 'badge-warning'
})
</script>
