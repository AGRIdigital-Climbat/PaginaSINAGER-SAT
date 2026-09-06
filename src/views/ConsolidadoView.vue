<template>
  <div class="consolidado-page edan-theme">
    <page-header
      title="EDAN Consolidado"
      subtitle="Evaluaciones EDAN municipales consolidadas y su trazabilidad"
      :extra="extraText"
      :show-sync="false"
    />
    <div class="filters-bar">
      <div class="filter-tabs">
        <button
          v-for="tab in filterTabs"
          :key="tab.value"
          class="filter-tab"
          :class="{ active: activeFilter === tab.value }"
          @click="activeFilter = tab.value"
        >
          {{ tab.label }} <span class="tab-count">{{ tab.count }}</span>
        </button>
      </div>
      <div class="search-box">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--gray-400)"
          stroke-width="2"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          v-model="busqueda"
          type="text"
          class="search-input"
          placeholder="Buscar por municipio, tipo de evento..."
        />
      </div>
    </div>
    <div v-if="isLoading" class="loading-area">
      <div class="loading-spinner" style="width: 36px; height: 36px"></div>
    </div>
    <div v-else-if="filtered.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--gray-300)"
          stroke-width="1.5"
        >
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      </div>
      <p class="empty-state-title">Sin evaluaciones consolidadas</p>
      <p class="empty-state-text">
        No se encontraron EDAN consolidados con los filtros actuales
      </p>
    </div>
    <div v-else class="edan-grid">
      <div v-for="e in filtered" :key="e.idEdan" class="edan-card">
        <div class="card-top">
          <div class="card-info">
            <h3>{{ e.municipio?.nombre || "Municipio" }}</h3>
            <p>{{ e.tipoEvento?.nombre || "-" }}</p>
          </div>
          <span class="badge" :class="getEstadoBadge(e)">{{
            getEstadoText(e)
          }}</span>
        </div>
        <div class="card-stats">
          <span
            ><strong>{{ e.totalPoblacionAfectada || 0 }}</strong>
            poblacion</span
          >
          <span
            ><strong>{{ e.totalFamiliasAfectadas || 0 }}</strong> familias</span
          >
          <span
            ><strong>{{ e.totalFamiliasDamnificadas || 0 }}</strong>
            damnificadas</span
          >
        </div>
        <div class="card-footer">
          <span class="card-date">{{ formatDate(e.fechaEvento) }}</span>
          <router-link :to="`/edan/${e.idEdan}`" class="btn btn-secondary">
            Ver detalle / trazabilidad
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </router-link>
        </div>
        <!-- Firma digital (pendiente backend): area reservada para el sello de firma del responsable de alcance -->
        <!--<FirmaDigital :entidad="'edan'" :id="e.idEdan" />-->
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useAuthStore } from "../stores/auth";
import { edanService } from "../api/edan";
import PageHeader from "../components/dashboard/DashboardHeader.vue";
import type { Edan } from "../types";

const auth = useAuthStore();
const evaluaciones = ref<Edan[]>([]);
const isLoading = ref(true);
const activeFilter = ref("todos");
const busqueda = ref("");

const extraText = computed(() => {
  if (auth.alcance === "municipio") return "Mostrando EDAN de su municipio";
  if (auth.alcance === "departamento")
    return "Mostrando EDAN de su departamento";
  return "Mostrando EDAN a nivel nacional";
});

onMounted(async () => {
  isLoading.value = true;
  try {
    const all = await edanService.getAll();
    evaluaciones.value = filterByAlcance(all);
  } catch {
    evaluaciones.value = [];
  } finally {
    isLoading.value = false;
  }
});

function filterByAlcance(list: Edan[]): Edan[] {
  const a = auth.alcance;
  if (a === "municipio")
    return list.filter((e) => e.municipio?.id === auth.idMunicipio);
  if (a === "departamento")
    return list.filter(
      (e) => e.municipio?.id_departamento === auth.idDepartamento,
    );
  return list;
}

function getEstado(e: Edan): string {
  return (
    typeof e.estado === "string" ? e.estado : (e.estado?.nombre as string) || ""
  ).toLowerCase();
}

const filterTabs = computed(() => {
  const estados = new Map<string, number>();
  for (const e of evaluaciones.value) {
    const k = getEstado(e);
    estados.set(k, (estados.get(k) || 0) + 1);
  }
  return [
    { label: "Todos", value: "todos", count: evaluaciones.value.length },
    ...[...estados.entries()].map(([estado, count]) => ({
      label: estado.charAt(0).toUpperCase() + estado.slice(1),
      value: estado,
      count,
    })),
  ];
});

const filtered = computed(() => {
  let lista = [...evaluaciones.value];
  if (activeFilter.value !== "todos")
    lista = lista.filter((e) => getEstado(e) === activeFilter.value);
  if (busqueda.value.trim()) {
    const q = busqueda.value.toLowerCase();
    lista = lista.filter(
      (e) =>
        (e.municipio?.nombre || "").toLowerCase().includes(q) ||
        (e.tipoEvento?.nombre || "").toLowerCase().includes(q),
    );
  }
  return lista;
});

function getEstadoText(e: Edan): string {
  return (
    (typeof e.estado === "string" ? e.estado : e.estado?.nombre) || "Pendiente"
  );
}

function getEstadoBadge(e: Edan): string {
  const s = getEstado(e).toLowerCase();
  if (s === "aprobado") return "badge-success";
  if (s === "rechazado") return "badge-danger";
  if (s.includes("revision")) return "badge-review";
  return "badge-gray";
}

function formatDate(d?: string | null) {
  if (!d) return "-";
  try {
    return new Date(d).toLocaleDateString("es-BO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
}
</script>
<style scoped>
.consolidado-page {
  max-width: 1100px;
  margin: 0 auto;
}
.filters-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.filter-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.filter-tab {
  padding: 7px 14px;
  border-radius: 20px;
  border: 1px solid var(--gray-200);
  background: var(--white);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  color: var(--gray-600);
  transition: all 0.15s;
}
.filter-tab:hover {
  border-color: var(--primary-200);
}
.filter-tab.active {
  background: var(--primary-50);
  border-color: var(--primary);
  color: var(--primary);
}
.tab-count {
  font-weight: 800;
  margin-left: 4px;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  background: var(--white);
  min-width: 240px;
}
.search-box input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 13px;
  background: transparent;
}
.search-box svg {
  color: var(--gray-400);
  flex-shrink: 0;
}
.loading-area {
  display: flex;
  justify-content: center;
  padding: 60px;
}
.empty-state {
  text-align: center;
  padding: 60px;
}
.empty-state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-800);
  margin-bottom: 4px;
}
.empty-state-text {
  font-size: 13px;
  color: var(--gray-500);
}
.edan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}
.edan-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  transition: box-shadow 0.15s;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.edan-card:hover {
  box-shadow: var(--shadow-md);
}
.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}
.card-info h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800);
}
.card-info p {
  font-size: 12px;
  color: var(--gray-500);
}
.card-stats {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: var(--gray-600);
  flex-wrap: wrap;
}
.card-stats strong {
  color: var(--gray-800);
}
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: auto;
  flex-wrap: wrap;
}
.card-date {
  font-size: 12px;
  color: var(--gray-400);
}
.badge {
  padding: 3px 10px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 700;
}
.badge-gray {
  background: var(--gray-100);
  color: var(--gray-500);
}
.badge-success {
  background: var(--success-light);
  color: var(--success);
}
.badge-danger {
  background: var(--danger-light);
  color: var(--danger);
}
.badge-review {
  background: var(--warning-light);
  color: var(--warning);
}
</style>
