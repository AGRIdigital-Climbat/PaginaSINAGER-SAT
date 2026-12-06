<template>
  <div class="admin-bd-page">
    <page-header
      title="Administracion de Base de Datos"
      subtitle="Gestion de catalogos, permisos y datos del sistema"
      :extra="`Nivel de acceso: Nacional (Superadmin)`"
      :show-sync="false"
    />
    <div class="admin-bd-grid">
      <div class="panel-card">
        <div class="panel-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
          </svg>
        </div>
        <div class="panel-body">
          <h3>Usuarios y Permisos</h3>
          <p>Gestion de cuentas, roles y permisos de acceso a nivel global.</p>
          <router-link to="/sinagersat/ajustes/usuarios" class="btn btn-primary"
            >Gestionar usuarios</router-link
          >
        </div>
      </div>
      <div class="panel-card">
        <div class="panel-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <ellipse cx="12" cy="5" rx="9" ry="3" />
            <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
            <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
          </svg>
        </div>
        <div class="panel-body">
          <h3>Catálogos del Sistema</h3>
          <p>
            Departamentos, provincias, municipios, tipos de evento y categorías.
          </p>
          <router-link to="/sinagersat/edanlocal/historial" class="btn btn-secondary"
            >Ver catálogos</router-link
          >
        </div>
      </div>
      <div class="panel-card">
        <div class="panel-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div class="panel-body">
          <h3>Reportes Nacionales</h3>
          <p>Acceso a todos los reportes del pais para auditoria y control.</p>
          <router-link to="/sinagersat/edanlocal/historial" class="btn btn-secondary"
            >Ver reportes</router-link
          >
        </div>
      </div>
      <div class="panel-card">
        <div class="panel-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"
            />
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            <path d="M9 14l2 2 4-4" />
          </svg>
        </div>
        <div class="panel-body">
          <h3>EDAN Consolidado</h3>
          <p>Registros EDAN municipales consolidados y su documentación.</p>
          <router-link to="/sinagersat/edanmunicipal/consolidado" class="btn btn-secondary"
            >Ver consolidado</router-link
          >
        </div>
      </div>
      <div class="panel-card">
        <div class="panel-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M21 12a9 9 0 11-9-9" />
            <polyline points="23 4 23 10 17 10" />
            <line x1="3" y1="12" x2="21" y2="12" />
          </svg>
        </div>
        <div class="panel-body">
          <h3>Sincronizacion de Datos</h3>
          <p>Sincronizar reportes, EDAN y catálogos desde el servidor.</p>
          <button
            class="btn btn-secondary"
            @click="syncAll"
            :disabled="syncing"
          >
            {{ syncing ? "Sincronizando..." : "Sincronizar datos" }}
          </button>
          <transition name="fade">
            <p v-if="syncMsg" class="sync-msg">{{ syncMsg }}</p>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { useReportesStore } from "../stores/reportes";
import { useEdanStore } from "../stores/edan";
import PageHeader from "../components/dashboard/DashboardHeader.vue";

const reportes = useReportesStore();
const edan = useEdanStore();
const syncing = ref(false);
const syncMsg = ref("");

async function syncAll() {
  syncing.value = true;
  syncMsg.value = "";
  try {
    await Promise.all([reportes.loadAllReportes(), edan.loadAllEvaluaciones()]);
    syncMsg.value = `Sincronizacion completada: ${reportes.totalAllReportes} reportes, ${edan.totalEvaluaciones} EDAN.`;
  } catch {
    syncMsg.value = "Error al sincronizar datos.";
  } finally {
    syncing.value = false;
  }
}
</script>
<style scoped>
.admin-bd-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.admin-bd-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}
.panel-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  gap: 14px;
  transition: box-shadow 0.15s;
}
.panel-card:hover {
  box-shadow: var(--shadow-md);
}
.panel-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  background: var(--primary-50);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.panel-body {
  flex: 1;
}
.panel-body h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800);
  margin-bottom: 4px;
}
.panel-body p {
  font-size: 12px;
  color: var(--gray-500);
  margin-bottom: 12px;
}
.sync-msg {
  font-size: 12px !important;
  color: var(--success) !important;
  margin-top: 8px !important;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
