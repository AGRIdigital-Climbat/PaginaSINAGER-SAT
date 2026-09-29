<template>
  <div class="rit-wrap">
    <table class="rit-table">
      <thead>
        <tr>
          <th>Integrante</th>
          <th>CI</th>
          <th>Parentesco</th>
          <th>Sexo</th>
          <th>Edad</th>
          <th>Condiciones</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="i in integrantes" :key="i.idIntegrante" :class="{ 'rit-jefe': i.esJefe }">
          <td>
            <div class="rit-persona">
              <span class="rit-avatar" :class="{ jefe: i.esJefe, fem: i.sexo === 'F' }">{{ iniciales(i.nombre, i.apellido) }}</span>
              <div>
                <strong>{{ i.nombre }} {{ i.apellido }}</strong>
                <span v-if="i.esJefe" class="rit-jefe-badge">Jefe/a</span>
              </div>
            </div>
          </td>
          <td class="rit-ci">{{ i.numeroCi || '—' }}</td>
          <td>{{ i.parentescoNombre || parentescoNombre(i.idParentesco) }}</td>
          <td>{{ sexoLabel(i.sexo) }}</td>
          <td>{{ edad(i) ?? '—' }}</td>
          <td class="rit-cond">
            <span v-if="i.gestanteSemanas != null" class="rit-tag rit-tag-purple">Gestante {{ i.gestanteSemanas }}s</span>
            <span v-if="i.lactanteMeses != null" class="rit-tag rit-tag-purple">Lactante {{ i.lactanteMeses }}m</span>
            <span v-if="i.idDiscapacidad != null" class="rit-tag rit-tag-warn">{{ i.discapacidadNombre || discapacidadNombre(i.idDiscapacidad) }}</span>
            <span v-if="i.gestanteSemanas == null && i.lactanteMeses == null && i.idDiscapacidad == null" class="rit-tag-none">—</span>
          </td>
          <td class="rit-actions">
            <button type="button" class="btn btn-ghost btn-icon-sm" title="Editar" @click="emit('editar', i)">✎</button>
            <button type="button" class="btn btn-ghost btn-icon-sm" title="Eliminar" @click="emit('eliminar', i)">✕</button>
          </td>
        </tr>
        <tr v-if="!integrantes.length">
          <td colspan="7" class="rit-empty">Sin integrantes registrados.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import type { Integrante, RidaCatalogoItem } from '../../types/rida'
import { calcularEdad, iniciales, sexoLabel } from '../../utils/rida'

const props = defineProps<{
  integrantes: Integrante[]
  parentescos: RidaCatalogoItem[]
  discapacidades: RidaCatalogoItem[]
}>()

const emit = defineEmits<{
  editar: [integrante: Integrante]
  eliminar: [integrante: Integrante]
}>()

function edad(i: Integrante): number | null {
  return calcularEdad(i.fechaNacimiento)
}

function parentescoNombre(id: number | null): string {
  if (!id) return '—'
  return props.parentescos.find((p) => p.id === id)?.nombre || `#${id}`
}

function discapacidadNombre(id: number | null): string {
  if (!id) return '—'
  return props.discapacidades.find((p) => p.id === id)?.nombre || `#${id}`
}
</script>

<style scoped>
.rit-wrap {
  overflow-x: auto;
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
}
.rit-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.rit-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 1px solid var(--gray-100);
  white-space: nowrap;
}
.rit-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.rit-jefe {
  background: var(--rida-light);
}
.rit-persona {
  display: flex;
  align-items: center;
  gap: 10px;
}
.rit-persona strong {
  display: block;
}
.rit-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--gray-200);
  color: var(--gray-600);
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.rit-avatar.fem {
  background: var(--purple-light);
  color: var(--purple);
}
.rit-avatar.jefe {
  background: var(--rida-accent);
  color: var(--white);
}
.rit-ci {
  font-family: monospace;
}
.rit-jefe-badge {
  display: inline-block;
  margin-top: 2px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--rida-accent);
}
.rit-cond {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.rit-tag {
  background: var(--gray-100);
  color: var(--gray-600);
  border-radius: 12px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
}
.rit-tag-purple {
  background: var(--purple-light);
  color: var(--purple);
}
.rit-tag-warn {
  background: var(--warning-light);
  color: var(--warning);
}
.rit-tag-none {
  color: var(--gray-300);
}
.rit-empty {
  text-align: center;
  color: var(--gray-400);
  padding: 24px;
}
.rit-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}
</style>
