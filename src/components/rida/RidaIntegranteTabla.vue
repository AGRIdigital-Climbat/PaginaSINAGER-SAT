<template>
  <div class="rit-wrap">
    <table class="rit-table">
      <thead>
        <tr>
          <th>Integrante</th>
          <th>Tipo / N° documento</th>
          <th class="rit-off">ID offline</th>
          <th>Parentesco</th>
          <th class="rit-c">Sexo</th>
          <th class="rit-c">Edad</th>
          <th>Condiciones</th>
          <th class="rit-acc">Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(i, idx) in integrantes" :key="i.idIntegrante" :class="{ 'rit-jefe': i.esJefe, 'rit-alt': !i.esJefe && idx % 2 === 1 }">
          <td>
            <div class="rit-persona">
              <span class="rit-avatar" :class="{ jefe: i.esJefe, fem: i.sexo === 'F' }">{{ iniciales(i.nombre, i.apellido) }}</span>
              <div class="rit-persona-info">
                <span class="rit-nombre" :title="`${i.nombre} ${i.apellido}`">{{ i.nombre }} {{ i.apellido }}</span>
                <span v-if="i.esJefe" class="rit-jefe-badge">Jefe/a</span>
              </div>
            </div>
          </td>
          <td class="rit-ci">
            <div v-if="i.numeroDocumento" class="rit-doc-wrap">
              <span
                class="rit-tipo"
                :class="i.tipoDocumento === 'CERTIFICADO' ? 'cert' : 'ci'"
                :title="i.tipoDocumento === 'CERTIFICADO' ? 'Certificado de nacimiento' : 'Cédula de identidad'"
              >{{ i.tipoDocumento === 'CERTIFICADO' ? 'CERT' : 'CI' }}</span>
              <span class="rit-doc">{{ i.numeroDocumento }}</span>
            </div>
            <span v-else class="rit-none">—</span>
          </td>
          <td class="rit-off">
            <span v-if="i.idIntegranteOff" class="rit-off-id" :title="i.idIntegranteOff">
              {{ cortoUuid(i.idIntegranteOff) }}
            </span>
            <span v-else class="rit-none" title="Registrado antes de generar el id offline">—</span>
          </td>
          <td>
            <span class="rit-parentesco" :title="i.parentescoNombre || parentescoNombre(i.idParentesco)">
              {{ i.parentescoNombre || parentescoNombre(i.idParentesco) }}
            </span>
          </td>
          <td class="rit-c">{{ sexoLabel(i.sexo) }}</td>
          <td class="rit-c"><span class="rit-edad">{{ edad(i) ?? '—' }}</span></td>
          <td class="rit-cond">
            <div class="rit-cond-inner">
              <span v-if="i.gestanteSemanas != null" class="rit-tag rit-tag-purple">Gestante {{ i.gestanteSemanas }}s</span>
              <span v-if="i.lactanteMeses != null" class="rit-tag rit-tag-purple">Lactante {{ i.lactanteMeses }}m</span>
              <span v-if="i.idDiscapacidad != null" class="rit-tag rit-tag-warn">{{ i.discapacidadNombre || discapacidadNombre(i.idDiscapacidad) }}</span>
              <span v-if="i.gestanteSemanas == null && i.lactanteMeses == null && i.idDiscapacidad == null" class="rit-none">—</span>
            </div>
          </td>
          <td class="rit-actions rit-acc">
            <span class="rit-actions-inner">
              <button type="button" class="rit-btn rit-btn-edit" title="Editar datos del integrante" aria-label="Editar integrante" @click="emit('editar', i)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="rit-btn rit-btn-del" title="Eliminar integrante" aria-label="Eliminar integrante" @click="emit('eliminar', i)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
              </button>
            </span>
          </td>
        </tr>
        <tr v-if="!integrantes.length">
          <td colspan="8" class="rit-empty">Sin integrantes registrados.</td>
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

/** UUID abreviado para la tabla; el valor completo va en el title. */
function cortoUuid(uuid: string): string {
  return uuid.length > 13 ? `${uuid.slice(0, 8)}…` : uuid
}
</script>

<style scoped>
.rit-wrap {
  overflow-x: auto;
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  background: var(--white);
}
.rit-table {
  width: 100%;
  min-width: 860px;
  border-collapse: collapse;
  border-spacing: 0;
  font-size: 13px;
}
.rit-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 2px solid var(--gray-200);
  white-space: nowrap;
}
.rit-table th.rit-c,
.rit-table td.rit-c { text-align: center; }
.rit-table td {
  height: 52px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.rit-table th:nth-child(1),
.rit-table td:nth-child(1) { width: 26%; }
.rit-table th:nth-child(2),
.rit-table td:nth-child(2) { width: 16%; }
.rit-table th:nth-child(3),
.rit-table td:nth-child(3) { width: 15%; }
.rit-table th:nth-child(4),
.rit-table td:nth-child(4) { width: 9%; }
.rit-table th:nth-child(5),
.rit-table td:nth-child(5) { width: 7%; }
.rit-table th:nth-child(7),
.rit-table td:nth-child(7) { width: 108px; }
.rit-table th.rit-acc,
.rit-table td.rit-acc { text-align: right; }
.rit-table tbody tr:last-child td { border-bottom: none; }
.rit-alt td { background: var(--gray-50); }
.rit-table tbody tr:not(.rit-jefe):hover td { background: var(--rida-light); }
.rit-jefe td,
.rit-jefe { background: var(--rida-light); }
.rit-jefe:hover td { background: #E0F2FE; }
.rit-persona {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.rit-persona-info {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.rit-nombre {
  font-weight: 600;
  color: var(--gray-800);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rit-jefe-badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 8px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--rida-accent);
  background: var(--rida-light);
  border-radius: 20px;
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
  white-space: nowrap;
}
.rit-doc-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.rit-parentesco {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rit-doc {
  font-family: monospace;
  font-weight: 700;
  font-size: 12.5px;
  color: var(--gray-800);
  letter-spacing: 0.01em;
}
.rit-off-id {
  display: inline-block;
  max-width: 92px;
  font-family: monospace;
  font-size: 11.5px;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 5px;
  padding: 2px 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: help;
}
.rit-none {
  color: var(--gray-300);
  font-weight: 700;
}
.rit-edad {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 26px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--gray-100);
  color: var(--gray-600);
  font-size: 12px;
  font-weight: 800;
}
.rit-tipo {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 20px;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 20px;
  padding: 0 7px;
}
.rit-tipo.cert {
  color: var(--purple);
  background: var(--purple-light);
  border-color: #DDD6FE;
}
.rit-cond {
  width: auto;
}
.rit-cond-inner {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}
.rit-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  background: var(--gray-100);
  color: var(--gray-600);
  border-radius: 20px;
  padding: 0 9px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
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
.rit-avatar {
  line-height: 1;
}
.rit-empty {
  text-align: center;
  color: var(--gray-400);
  padding: 24px;
}
.rit-actions {
  text-align: right;
  white-space: nowrap;
}
.rit-actions-inner {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
}
.rit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 700;
  padding: 0;
  border-radius: 8px;
  border: 1.5px solid transparent;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease, transform 0.18s ease;
}
.rit-btn:active:not(:disabled) { transform: translateY(1px); }
.rit-btn:focus-visible { outline: 2px solid var(--rida-accent); outline-offset: 2px; }
.rit-btn-edit {
  background: var(--rida-light);
  border-color: var(--rida);
  color: var(--rida-dark);
}
.rit-btn-edit:hover:not(:disabled) {
  background: var(--rida);
  border-color: var(--rida);
  color: var(--white);
  box-shadow: 0 4px 10px rgba(41, 128, 185, 0.28);
}
.rit-btn-del {
  background: var(--danger-light);
  border-color: transparent;
  color: var(--danger);
}
.rit-btn-del:hover:not(:disabled) {
  background: var(--danger);
  border-color: var(--danger);
  color: var(--white);
  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.28);
}
</style>
