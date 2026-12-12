<template>
  <div class="usuarios-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isUgrMunicipio ? 'Responsables Locales' : 'Gestion de Usuarios' }}</h1>
        <p class="page-subtitle">{{ isUgrMunicipio ? 'Crear responsables locales de su municipio' : 'Registrar y administrar usuarios del sistema' }}</p>
      </div>
      <div class="page-header-actions" style="display:flex; gap:8px; align-items:center;">
        <button class="btn btn-secondary" @click="exportToCSV" title="Exportar a CSV">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Exportar
        </button>
        <button v-if="puedeCrear" class="btn btn-primary" @click="openCreateModal">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {{ isUgrMunicipio ? 'Nuevo Responsable' : 'Nuevo Usuario' }}
        </button>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFIA (espejo de historial) ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="searchQuery" type="text" class="input" placeholder="Dpto, provincia, municipio, nombre, usuario..." autocomplete="off"
              @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
            <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
              <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
              </li>
            </ul>
          </div>
        </div>
        <template v-if="!isLockedGeo">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" @change="onDeptoChange" class="input">
              <option :value="null">Todos</option>
              <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input" :disabled="!filtroDepto">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <div class="filtro-group" v-else>
          <label>{{ alcanceGeo === 'departamento' ? 'Departamento' : 'Municipio' }}</label>
          <input type="text" class="input" :value="alcanceGeo === 'departamento' ? (auth.departamentoNombre ?? '') : (auth.municipioNombre ?? '')" disabled />
        </div>
        <div class="filtro-group">
          <label>Rol</label>
          <select v-model="filters.rol" class="input">
            <option value="">Todos</option>
            <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.orden }}. {{ r.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Estado</label>
          <select v-model="filters.activo" class="input">
            <option :value="undefined">Todos</option>
            <option :value="true">Activos</option>
            <option :value="false">Inactivos</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Fecha desde</label>
          <input type="date" v-model="filtroDesde" class="input" />
        </div>
        <div class="filtro-group">
          <label>Fecha hasta</label>
          <input type="date" v-model="filtroHasta" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearAllFilters" title="Limpiar todos los filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
    </div>

    <div v-else-if="usuarios.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <p class="empty-state-title">Sin usuarios registrados</p>
      <p class="empty-state-text">Cree el primer usuario del sistema</p>
    </div>

    <div v-else>
      <!-- Tabla -->
      <div class="reports-table-container">
        <table class="reports-table">
          <thead>
            <tr>
              <th class="sortable" @click="sort('id_usuario')">
                <span>ID</span>
                <svg v-if="sortField === 'id_usuario'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('nombre')">
                <span>Nombre</span>
                <svg v-if="sortField === 'nombre'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('usuario')">
                <span>Usuario</span>
                <svg v-if="sortField === 'usuario'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('carnet')">
                <span>Carnet</span>
                <svg v-if="sortField === 'carnet'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('celular')">
                <span>Celular</span>
                <svg v-if="sortField === 'celular'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('correo')">
                <span>Correo</span>
                <svg v-if="sortField === 'correo'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('id_rol')">
                <span>Rol</span>
                <svg v-if="sortField === 'id_rol'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th>
                <span>Departamento</span>
              </th>
              <th>
                <span>Provincia</span>
              </th>
              <th>
                <span>Municipio</span>
              </th>
              <th class="sortable" @click="sort('comunidad')">
                <span>Comunidad</span>
                <svg v-if="sortField === 'comunidad'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('activo')">
                <span>Estado</span>
                <svg v-if="sortField === 'activo'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('creado_en')">
                <span>Fecha de creación</span>
                <svg v-if="sortField === 'creado_en'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="actions-column">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in paginatedUsuarios" :key="u.id_usuario" class="report-row">
              <td><span class="row-id">#{{ u.id_usuario }}</span></td>
              <td><span class="row-text">{{ u.nombre }}</span></td>
              <td><span class="row-text">{{ u.usuario }}</span></td>
              <td><span class="row-text">{{ u.carnet || '-' }}</span></td>
              <td><span class="row-text">{{ u.celular || '-' }}</span></td>
              <td><span class="row-text">{{ u.correo || '-' }}</span></td>
              <td><span class="badge" :class="getRolBadgeClass(u.id_rol)">{{ getRolNombre(u.id_rol) }}</span></td>
              <td><span class="row-text">{{ u.departamento?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.provincia?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.municipio?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.comunidad || '-' }}</span></td>
              <td>
                <span class="badge" :class="u.activo !== false ? 'badge-success' : 'badge-danger'">
                  {{ u.activo !== false ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td><span class="row-text">{{ formatFecha(u.creado_en) }}</span></td>
              <td>
                <div class="actions-cell">
                  <button v-if="puedeEditar(u)" class="action-btn pass-btn" @click="openPasswordModal(u)" title="Cambiar contrasena">
                    <AppIcon name="lock" :size="15" />
                  </button>
                  <button v-if="puedeEditar(u)" class="action-btn" @click="openEditModal(u)" title="Editar">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>
                  </button>
                  <button v-if="puedeToggle(u)" class="action-btn" :class="u.activo !== false ? 'warn' : 'ok'" @click="openToggleModal(u)" :title="u.activo !== false ? 'Desactivar' : 'Activar'">
                    <svg v-if="u.activo !== false" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="22" y2="13"/><line x1="22" y1="8" x2="17" y2="13"/></svg>
                    <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginacion -->
      <div v-if="totalPages > 1" class="pagination">
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage = 1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage--">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span class="page-info">Página {{ currentPage }} de {{ totalPages }}</span>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage++">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage = totalPages">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingUser ? 'Editar Usuario' : 'Nuevo Usuario' }}</h2>
          <button class="btn-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div v-if="formError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ formError }}
          </div>

          <div class="form-section">
            <h3>Datos de Acceso</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Usuario (Carnet)</label>
                <input v-model="form.usuario" type="text" class="input" placeholder="CI como usuario" :disabled="!!editingUser" required />
              </div>
              <div class="input-group">
                <label :class="{ required: !editingUser }">Contrasena</label>
                <div class="password-field">
                  <input v-model="form.contrasena" :type="verContrasena ? 'text' : 'password'" class="input" :placeholder="editingUser ? 'Dejar vacio para no cambiar' : 'Minimo 6 caracteres'" :required="!editingUser" minlength="6" autocomplete="new-password" />
                  <button v-if="form.contrasena" type="button" class="btn-toggle-pw" @click="verContrasena = !verContrasena" :title="verContrasena ? 'Ocultar contrasena' : 'Mostrar contrasena'" :aria-label="verContrasena ? 'Ocultar contrasena' : 'Mostrar contrasena'" tabindex="-1">
                    <svg v-if="!verContrasena" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Datos Personales</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Nombre Completo</label>
                <input v-model="form.nombre" type="text" class="input" placeholder="Nombre y apellidos" required />
              </div>
              <div class="input-group">
                <label>Carnet de Identidad</label>
                <input v-model="form.carnet" type="text" class="input" placeholder="Numero de CI" />
              </div>
              <div class="input-group">
                <label>Celular</label>
                <input v-model="form.celular" type="tel" class="input" placeholder="Numero de celular" />
              <div class="input-group">
                <label>Correo electronico</label>
                <input v-model="form.correo" type="email" class="input" placeholder="correo@ejemplo.com" />
              </div>
              <div class="input-group">
                <label>Cargo</label>
                <input v-model="form.cargo" type="text" class="input" placeholder="Cargo o funcion" />
              </div>
              </div>
              <div class="input-group">
                <label class="required">Rol</label>
                <select v-model="form.id_rol" class="input" required :disabled="isUgrMunicipio && !!editingUser">
                  <option value="" disabled>Seleccione un rol</option>
                  <option v-for="r in rolesCreables" :key="r.id" :value="r.id">{{ r.orden }}. {{ r.nombre }}</option>
                </select>
                <p class="rol-hint">Solo puede existir un Superadmin en el sistema.</p>
                <p v-if="(form.id_rol === 1 || form.id_rol === 18) && superadminsActivos.length >= 1 && ![1, 18].includes(editingUser?.id_rol ?? -1)" class="rol-hint rol-hint-error">
                  Ya existe un Superadmin: {{ superadminsActivos[0]?.nombre }}.
                </p>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Ubicacion Geografica</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Departamento</label>
                <select v-model="form.id_departamento" class="input" @change="onDepartamentoChange" required :disabled="isUgrMunicipio">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Provincia</label>
                <select v-model="form.id_provincia" class="input" @change="onProvinciaChange" required :disabled="isUgrMunicipio || !form.id_departamento">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Municipio</label>
                <select v-model="form.id_municipio" class="input" @change="onMunicipioFormChange" required :disabled="isUgrMunicipio || !form.id_provincia">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label>Comunidad</label>
                <select v-model="comunidadSel" class="input" @change="onComunidadSelChange" :disabled="!form.id_municipio">
                  <option value="" disabled>{{ form.id_municipio ? 'Seleccione una comunidad' : 'Seleccione antes un municipio' }}</option>
                  <option v-for="c in comunidades" :key="c.codigo_ine || c.nombre" :value="c.nombre">{{ c.nombre }}</option>
                  <option :value="COMUNIDAD_OTRA">Otra (escribir)…</option>
                </select>
                <p v-if="cargandoComunidades" class="comunidad-hint">Cargando comunidades del censo…</p>
                <p v-else-if="form.id_municipio && !comunidades.length" class="comunidad-hint">El censo no registra comunidades para este municipio; puede escribirla en «Otra».</p>
                <input
                  v-if="comunidadSel === COMUNIDAD_OTRA"
                  v-model="form.comunidad"
                  type="text"
                  class="input comunidad-otra"
                  placeholder="Escriba el nombre de la comunidad"
                />
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              <span v-if="submitting" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              {{ editingUser ? 'Guardar Cambios' : 'Crear Usuario' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showPassModal" class="modal-overlay" @click.self="closePasswordModal">
      <div class="modal">
        <div class="modal-header">
          <h2>Cambiar contrasena</h2>
          <button class="btn-close" @click="closePasswordModal">&times;</button>
        </div>
        <form @submit.prevent="savePassword" class="modal-body">
          <div v-if="passError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ passError }}
          </div>
          <div v-if="passSuccess" class="alert alert-success">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>
            {{ passSuccess }}
          </div>

          <div class="form-section">
            <h3>
              <AppIcon name="lock" :size="16" />
              {{ passUser?.nombre }} <span v-if="passUser?.usuario" class="pass-user-tag">({{ passUser.usuario }})</span>
            </h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Nueva contrasena</label>
                <div class="password-field">
                  <input v-model="newPass" :type="verNuevaPass ? 'text' : 'password'" class="input" placeholder="Minimo 6 caracteres" minlength="6" required autofocus autocomplete="new-password" />
                  <button v-if="newPass" type="button" class="btn-toggle-pw" @click="verNuevaPass = !verNuevaPass" :title="verNuevaPass ? 'Ocultar contrasena' : 'Mostrar contrasena'" :aria-label="verNuevaPass ? 'Ocultar contrasena' : 'Mostrar contrasena'" tabindex="-1">
                    <svg v-if="!verNuevaPass" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  </button>
                </div>
              </div>
              <div class="input-group">
                <label class="required">Confirmar contrasena</label>
                <div class="password-field">
                  <input v-model="confirmPass" :type="verConfirmarPass ? 'text' : 'password'" class="input" placeholder="Repite la contrasena" minlength="6" required autocomplete="new-password" />
                  <button v-if="confirmPass" type="button" class="btn-toggle-pw" @click="verConfirmarPass = !verConfirmarPass" :title="verConfirmarPass ? 'Ocultar contrasena' : 'Mostrar contrasena'" :aria-label="verConfirmarPass ? 'Ocultar contrasena' : 'Mostrar contrasena'" tabindex="-1">
                    <svg v-if="!verConfirmarPass" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closePasswordModal">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="passSubmitting">
              <span v-if="passSubmitting" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              Guardar Contrasena
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showToggleModal" class="modal-overlay" @click.self="closeToggleModal">
      <div class="modal confirm-modal">
        <div class="modal-header">
          <h2>{{ toggleWillDeactivate ? 'Desactivar usuario' : 'Activar usuario' }}</h2>
          <button class="btn-close" @click="closeToggleModal">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="toggleError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ toggleError }}
          </div>

          <div class="confirm-content">
            <div class="confirm-icon" :class="toggleWillDeactivate ? 'danger' : 'success'">
              <AppIcon :name="toggleWillDeactivate ? 'user' : 'check'" :size="24" />
            </div>
            <p class="confirm-message">
              ¿Desea <strong>{{ toggleWillDeactivate ? 'desactivar' : 'activar' }}</strong> al usuario
              <strong>{{ toggleUser?.nombre }}</strong>
              <span v-if="toggleUser?.usuario" class="pass-user-tag">({{ toggleUser.usuario }})</span>?
            </p>
            <p v-if="toggleWillDeactivate" class="confirm-hint">
              El usuario no podrá iniciar sesión hasta que vuelva a activarse.
            </p>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeToggleModal" :disabled="toggleSubmitting">Cancelar</button>
            <button type="button" class="btn" :class="toggleWillDeactivate ? 'btn-danger' : 'btn-success'" :disabled="toggleSubmitting" @click="confirmToggle">
              <span v-if="toggleSubmitting" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              {{ toggleWillDeactivate ? 'Desactivar' : 'Activar' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useCatalogosStore } from '../stores/catalogos'
import { rangoUltimoAnio } from '../utils/fechas'
import { catalogosService } from '../api/catalogos'
import { useAuthStore } from '../stores/auth'
import { usuariosService } from '../api/usuarios'
import { censoService } from '../api/censo'
import { esRolBloqueado, esRolNombreBloqueado } from '../utils/roles'
import AppIcon from '../components/motoria/AppIcon.vue'
import type { Usuario } from '../types'

const catalogos = useCatalogosStore()
const auth = useAuthStore()

const isUgrMunicipio = computed(() => auth.idRol === 6)
const esAdminGlobal = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 3 || auth.idRol === 4 || auth.idRol === 9 || auth.idRol === 18)
const esSuperadmin = computed(() => auth.idRol === 1 || auth.idRol === 18)
// Backend v2.92: rol 2 (admin) = bypass total como superadmin, salvo no poder asignar id_rol=1.
const esAdminTotal = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 18)
const puedeCrear = computed(() => esAdminGlobal.value || isUgrMunicipio.value)

const alcanceGeo = computed(() => {
  const r = auth.idRol
  if (r === 1 || r === 2 || r === 3 || r === 4 || r === 18) return 'nacional'
  if (r === 6 || r === 7 || r === 8) return 'municipio'
  return 'departamento'
})
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

function puedeEditar(u: Usuario): boolean {
  if (esAdminTotal.value) return true
  if (isUgrMunicipio.value) return u.id_municipio === auth.idMunicipio
  return false
}

function puedeToggle(u: Usuario): boolean {
  if (u.id_usuario === auth.userId) return false
  if (esAdminTotal.value) return true
  return false
}

const superadminsActivos = computed(() =>
  usuarios.value.filter(u => (u.id_rol === 1 || u.id_rol === 18) && u.activo !== false)
)

const usuarios = ref<Usuario[]>([])
const loading = ref(true)
const showModal = ref(false)
const editingUser = ref<Usuario | null>(null)
const submitting = ref(false)
const formError = ref('')

const showPassModal = ref(false)
const passUser = ref<Usuario | null>(null)
const newPass = ref('')
const confirmPass = ref('')
const passError = ref('')
const passSuccess = ref('')
const passSubmitting = ref(false)

const showToggleModal = ref(false)
const toggleUser = ref<Usuario | null>(null)
const toggleError = ref('')
const toggleSubmitting = ref(false)
const toggleWillDeactivate = computed(() => toggleUser.value?.activo !== false)

const provincias = ref<any[]>([])
const municipios = ref<any[]>([])

/* ── Comunidad: lista del censo (INE) + opción «Otra (escribir)» ──
 * Fuente: GET /shared/comunidades?id_municipio=… (la misma que usa el censo).
 * Se carga al fijarse el municipio del formulario y se ordena alfabéticamente. */
const COMUNIDAD_OTRA = '__otra__'
const comunidades = ref<{ nombre: string; codigo_ine?: string }[]>([])
const comunidadSel = ref('')
const cargandoComunidades = ref(false)
/* Ojo para ver la contrasena (registro/edición y modal de cambio).
 * El botón solo se pinta con el campo con texto (v-if en la plantilla); los
 * watchers que reestablecen «oculto» van tras declarar `form`. */
const verContrasena = ref(false)
const verNuevaPass = ref(false)
const verConfirmarPass = ref(false)

async function cargarComunidades(idMunicipio: string | number) {
  const id = Number(idMunicipio)
  if (!id) { comunidades.value = []; return }
  cargandoComunidades.value = true
  try {
    const rows = await censoService.buscarComunidades('', id, 1000)
    const vistos = new Set<string>()
    const nombres: string[] = []
    for (const r of rows) {
      const n = String((r as any).nombre ?? '').trim()
      if (!n) continue
      const k = n.toLowerCase()
      if (vistos.has(k)) continue
      vistos.add(k); nombres.push(n)
    }
    nombres.sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
    comunidades.value = nombres.map(n => ({ nombre: n }))
  } catch {
    comunidades.value = []
  } finally {
    cargandoComunidades.value = false
  }
  sincronizarComunidadSel()
}

/** Ubica el valor guardado en la lista: si coincide la selecciona; si no, «Otra». */
function sincronizarComunidadSel() {
  const val = String(form.comunidad || '').trim()
  if (!val) { comunidadSel.value = ''; return }
  const hit = comunidades.value.find(c => c.nombre.toLowerCase() === val.toLowerCase())
  comunidadSel.value = hit ? hit.nombre : COMUNIDAD_OTRA
}

/** Selección desde la lista del censo (con match tolerante a tildes/mayúsculas). */
function onComunidadSelChange() {
  if (comunidadSel.value === COMUNIDAD_OTRA) return
  form.comunidad = comunidadSel.value
}

/** El municipio manda sobre la comunidad: al cambiarlo se limpia y se recarga la lista. */
async function onMunicipioFormChange() {
  comunidadSel.value = ''
  form.comunidad = ''
  await cargarComunidades(form.id_municipio)
}

// Filtros y busqueda
const searchQuery = ref('')
const filters = reactive({
  rol: '' as string | number,
  activo: undefined as boolean | undefined
})

// Filtros geograficos de la tarjeta (espejo de historial)
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const rangoDefecto = rangoUltimoAnio()
const filtroDesde = ref(rangoDefecto.desde)
const filtroHasta = ref(rangoDefecto.hasta)

// Ordenamiento
const sortField = ref<keyof Usuario>('id_usuario')
const sortDirection = ref<'asc' | 'desc'>('asc')

function sort(field: keyof Usuario) {
  if (sortField.value === field) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortDirection.value = 'asc'
  }
}

// Paginacion
const currentPage = ref(1)
const itemsPerPage = 10

// Filtrado por busqueda (los usuarios con roles bloqueados 10/11 nunca se listan)
const filteredBySearch = computed(() => {
  const visibles = usuarios.value.filter(u => !esRolBloqueado(u.id_rol))
  if (!searchQuery.value) return visibles
  const q = searchQuery.value.toLowerCase().trim()
  return visibles.filter(u =>
    u.nombre.toLowerCase().includes(q) ||
    u.usuario.toLowerCase().includes(q) ||
    (u.carnet && u.carnet.toLowerCase().includes(q)) ||
    (u.celular && u.celular.toLowerCase().includes(q)) ||
    (u.correo && u.correo.toLowerCase().includes(q)) ||
    (u.comunidad && u.comunidad.toLowerCase().includes(q)) ||
    (u.departamento?.nombre && u.departamento.nombre.toLowerCase().includes(q)) ||
    (u.provincia?.nombre && u.provincia.nombre.toLowerCase().includes(q)) ||
    (u.municipio?.nombre && u.municipio.nombre.toLowerCase().includes(q))
  )
})

// Filtrado por columnas
const filteredByColumns = computed(() => {
  let result = filteredBySearch.value
  if (filters.rol) {
    result = result.filter(u => u.id_rol === Number(filters.rol))
  }
  if (filtroDepto.value) {
    result = result.filter(u => u.id_departamento === filtroDepto.value)
  }
  if (filtroProv.value) {
    result = result.filter(u => u.id_provincia === filtroProv.value)
  }
  if (filtroMun.value) {
    result = result.filter(u => u.id_municipio === filtroMun.value)
  }
  if (filters.activo !== undefined) {
    result = result.filter(u => u.activo === filters.activo)
  }
  if (filtroDesde.value || filtroHasta.value) {
    const d = filtroDesde.value ? new Date(`${filtroDesde.value}T00:00:00`).getTime() : null
    const h = filtroHasta.value ? new Date(`${filtroHasta.value}T23:59:59`).getTime() : null
    result = result.filter((u: any) => {
      const raw = u.creado_en ?? u.fecha_creacion ?? u.created_at ?? u.fecha_registro ?? u.createdAt ?? u.fechaCreacion ?? u.fecha_modificacion ?? u.updated_at
      if (!raw) return true
      const t = new Date(raw).getTime()
      if (Number.isNaN(t)) return true
      if (d != null && t < d) return false
      if (h != null && t > h) return false
      return true
    })
  }
  return result
})

// Ordenamiento
const sortedUsuarios = computed(() => {
  const result = [...filteredByColumns.value]
  result.sort((a, b) => {
    let aVal: any = a[sortField.value as keyof Usuario]
    let bVal: any = b[sortField.value as keyof Usuario]
    
    if (aVal == null) aVal = ''
    if (bVal == null) bVal = ''
    
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase()
      bVal = bVal.toLowerCase()
    }
    
    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1
    return 0
  })
  return result
})

// Paginacion
const totalPages = computed(() => Math.max(1, Math.ceil(sortedUsuarios.value.length / itemsPerPage)))
const paginatedUsuarios = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return sortedUsuarios.value.slice(start, start + itemsPerPage)
})

let reloadTimer: ReturnType<typeof setTimeout> | null = null
let ultimaFirmaServer = JSON.stringify({})
watch([searchQuery, () => filters.rol, () => filters.activo, filtroDepto, filtroProv, filtroMun, filtroDesde, filtroHasta], () => {
  currentPage.value = 1
  // B?squeda y fecha_hasta se filtran en cliente: si los params del server no cambian, no recargar.
  if (JSON.stringify(filtrosUsuariosParams()) === ultimaFirmaServer) return
  if (reloadTimer) clearTimeout(reloadTimer)
  reloadTimer = setTimeout(async () => {
    ultimaFirmaServer = JSON.stringify(filtrosUsuariosParams())
    await loadUsuarios()
  }, 350)
})


/* Búsqueda rápida (sugerencias geo) */
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(searchQuery.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id
}
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; searchQuery.value = ''; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter' && qActIdx.value >= 0) { ev.preventDefault(); elegirSugg(sugerencias.value[qActIdx.value]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(searchQuery.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function clearAllFilters() {
  searchQuery.value = ''
  qAbierto.value = false
  filters.rol = ''
  filters.activo = undefined
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  const r = rangoUltimoAnio()
  filtroDesde.value = r.desde
  filtroHasta.value = r.hasta
  catalogos.provincias = []
  catalogos.municipios = []
  currentPage.value = 1
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
}

async function onProvChange() {
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) {
    await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  }
}

function onMunChange() {}

function formatFecha(v: any): string {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Exportar a CSV
function exportToCSV() {
  const headers = ['ID', 'Nombre', 'Usuario', 'Carnet', 'Rol', 'Departamento', 'Provincia', 'Municipio', 'Comunidad', 'Estado']
  const rows = sortedUsuarios.value.map(u => [
    u.id_usuario,
    `"${u.nombre.replace(/"/g, '""')}"`,
    `"${u.usuario.replace(/"/g, '""')}"`,
    `"${(u.carnet || '').replace(/"/g, '""')}"`,
    getRolNombre(u.id_rol),
    u.departamento?.nombre || '-',
    u.provincia?.nombre || '-',
    u.municipio?.nombre || '-',
    `"${(u.comunidad || '').replace(/"/g, '""')}"`,
    u.activo !== false ? 'Activo' : 'Inactivo'
  ])
  
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `usuarios_${new Date().toISOString().split('T')[0]}.csv`
  link.click()
}

/* Orden jerarquico: 1 es el nivel maximo y desciende hasta 9 (municipal).
   Los roles bloqueados (10 y 11) no se muestran en ningun selector. */
const roles = computed(() => {
  const base = catalogos.roles.length
    ? catalogos.roles.map(r => ({ id: r.id_rol, nombre: r.nombre }))
    : [
        { id: 1, nombre: 'Superadmin' },
        { id: 2, nombre: 'Admin' },
        { id: 3, nombre: 'VIDECI Regional' },
        { id: 4, nombre: 'UGR Sectores' },
        { id: 5, nombre: 'DGR Gobernacion' },
        { id: 6, nombre: 'UGR Municipio' },
        { id: 7, nombre: 'Responsable Local' },
        { id: 8, nombre: 'Alcalde' },
        { id: 9, nombre: 'VIDECI Departamental' }
      ]
  return [...base]
    .filter(r => !esRolBloqueado(r.id) && !esRolNombreBloqueado(r.nombre))
    .sort((a, b) => a.id - b.id)
    .map((r, i) => ({ ...r, orden: i + 1 }))
})

const rolesCreables = computed(() => {
  if (isUgrMunicipio.value) return roles.value.filter(r => r.id === 7 || r.id === 8)
  if (!esSuperadmin.value) return roles.value.filter(r => r.id !== 1 && r.id !== 18)
  return roles.value
})

const form = reactive({
  usuario: '',
  contrasena: '',
  nombre: '',
  carnet: '',
  celular: '', correo: '', cargo: '',
      id_rol: '' as string | number,
  id_departamento: '' as string | number,
  id_provincia: '' as string | number,
  id_municipio: '' as string | number,
  comunidad: ''
})

/* Al vaciar la contraseña, el ojo vuelve a su estado «oculto» por defecto. */
watch(() => form.contrasena, (v) => { if (!v) verContrasena.value = false })
watch(newPass, (v) => { if (!v) verNuevaPass.value = false })
watch(confirmPass, (v) => { if (!v) verConfirmarPass.value = false })

onMounted(async () => {
  if (isLockedGeo.value) {
    filtroDepto.value = auth.idDepartamento
    filtroProv.value = auth.idProvincia
    filtroMun.value = auth.idMunicipio
  }
  const tasks: Promise<any>[] = [loadUsuarios()]
  if (!catalogos.departamentos.length) tasks.push(catalogos.fetchDepartamentos())
  if (!catalogos.tiposEvento.length) tasks.push(catalogos.fetchCatalogs())
  await Promise.all(tasks)
})

/** Params server-side del API /usuarios/ (soporta q, rol, activo, geo y fecha_desde).
 *  La API acepta SOLO UN filtro geográfico a la vez (400 si se combinan);
 *  se envía siempre el más específico de los seleccionados. */
function filtrosUsuariosParams(): Record<string, any> {
  const p: Record<string, any> = {}
  if (filtroMun.value != null) p.id_municipio = filtroMun.value
  else if (filtroProv.value != null) p.id_provincia = filtroProv.value
  else if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
  if (filters.rol) p.id_rol = Number(filters.rol)
  if (filters.activo !== undefined) p.activo = filters.activo
  // El server filtra por fecha_desde; fecha_hasta provoca 500 (bug backend) y se aplica en cliente.
  if (filtroDesde.value) p.fecha_desde = filtroDesde.value
  return p
}

async function loadUsuarios() {
  loading.value = true
  try {
    const rol = auth.idRol
    const f = filtrosUsuariosParams()
    let data: Usuario[]
    if (rol === 1 || rol === 2 || rol === 3 || rol === 4 || rol === 18) {
      data = await usuariosService.getUsuarios(f)
    } else if (rol === 5) {
      data = await usuariosService.getUsuarios({ ...f, id_departamento: auth.idDepartamento ?? undefined })
      data = data.filter(u => u.id_departamento === auth.idDepartamento)
    } else {
      data = await usuariosService.getUsuarios({ ...f, id_municipio: auth.idMunicipio ?? undefined })
      data = data.filter(u => u.id_municipio === auth.idMunicipio)
    }
    usuarios.value = data
  } catch (e: any) {
    console.error('Error loading users:', e)
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  editingUser.value = null
  formError.value = ''
  verContrasena.value = false

  if (isUgrMunicipio.value) {
    Object.assign(form, {
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '', correo: '', cargo: '',
      id_rol: 7,
      id_departamento: auth.idDepartamento || '',
      id_provincia: auth.idProvincia || '',
      id_municipio: auth.idMunicipio || '',
      comunidad: ''
    })
  } else {
    Object.assign(form, {
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '', correo: '', cargo: '',
      id_rol: '', id_departamento: '', id_provincia: '', id_municipio: '', comunidad: ''
    })
  }

  provincias.value = []
  municipios.value = []
  comunidadSel.value = ''
  comunidades.value = []

  if (isUgrMunicipio.value && auth.idDepartamento) {
    catalogos.fetchProvincias(Number(auth.idDepartamento)).then(() => {
      provincias.value = catalogos.provincias
      if (auth.idProvincia) {
        catalogos.fetchMunicipios(Number(auth.idProvincia), Number(auth.idDepartamento)).then(() => {
          municipios.value = catalogos.municipios
        })
      }
    })
    // UGR Municipio: su municipio ya está fijado → comunidades desde el inicio.
    cargarComunidades(auth.idMunicipio ?? '')
  }

  showModal.value = true
}

function openEditModal(user: Usuario) {
  editingUser.value = user
  formError.value = ''
  verContrasena.value = false
  Object.assign(form, {
    usuario: user.usuario || '',
    contrasena: '',
    nombre: user.nombre || '',
    carnet: user.carnet || '',
    celular: user.celular || '', correo: user.correo || '', cargo: user.cargo || '',
    id_rol: user.id_rol || '',
    id_departamento: user.id_departamento || user.departamento?.id || '',
    id_provincia: user.id_provincia || user.provincia?.id || '',
    id_municipio: user.id_municipio || user.municipio?.id || '',
    comunidad: user.comunidad || ''
  })
  provincias.value = []
  municipios.value = []
  comunidadSel.value = ''
  comunidades.value = []
  if (form.id_departamento) {
    catalogos.fetchProvincias(Number(form.id_departamento)).then(() => {
      provincias.value = catalogos.provincias
      if (form.id_provincia) {
        catalogos.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento)).then(() => {
          municipios.value = catalogos.municipios
        })
      }
    })
  }
  cargarComunidades(form.id_municipio)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingUser.value = null
  formError.value = ''
}

function openPasswordModal(u: Usuario) {
  passUser.value = u
  newPass.value = ''
  confirmPass.value = ''
  passError.value = ''
  passSuccess.value = ''
  verNuevaPass.value = false
  verConfirmarPass.value = false
  showPassModal.value = true
}

function closePasswordModal() {
  showPassModal.value = false
  passUser.value = null
  newPass.value = ''
  confirmPass.value = ''
}

async function savePassword() {
  passError.value = ''
  passSuccess.value = ''
  if (newPass.value.length < 6) {
    passError.value = 'La contrasena debe tener minimo 6 caracteres'
    return
  }
  if (newPass.value !== confirmPass.value) {
    passError.value = 'Las contrasenas no coinciden'
    return
  }
  if (!passUser.value) return
  passSubmitting.value = true
  try {
    await usuariosService.cambiarContrasena(passUser.value.id_usuario, newPass.value)
    passSuccess.value = 'Contrasena actualizada correctamente'
    newPass.value = ''
    confirmPass.value = ''
  } catch (e: any) {
    passError.value =
      e?.response?.data?.detail ||
      e?.response?.data?.message ||
      e?.message ||
      'No se pudo cambiar la contrasena'
  } finally {
    passSubmitting.value = false
  }
}

async function onDepartamentoChange() {
  form.id_provincia = ''
  form.id_municipio = ''
  provincias.value = []
  municipios.value = []
  comunidadSel.value = ''
  comunidades.value = []
  if (form.id_departamento) {
    await catalogos.fetchProvincias(Number(form.id_departamento))
    provincias.value = catalogos.provincias
  }
}

async function onProvinciaChange() {
  form.id_municipio = ''
  municipios.value = []
  comunidadSel.value = ''
  comunidades.value = []
  if (form.id_provincia) {
    await catalogos.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
    municipios.value = catalogos.municipios
  }
}

async function handleSubmit() {
  formError.value = ''
  const nuevoRol = Number(form.id_rol)
  if (esRolBloqueado(nuevoRol)) {
    formError.value = 'Ese rol no esta disponible en SINAGERSAT (acceso exclusivo SIN-B).'
    return
  }
  const objetivoEsSuperadmin = editingUser.value?.id_rol === 1 || editingUser.value?.id_rol === 18
  const nuevoEsSuperadmin = nuevoRol === 1 || nuevoRol === 18
  if (!esSuperadmin.value && nuevoEsSuperadmin) {
    formError.value = 'Solo el Superadministrador puede crear o asignar roles Superadmin/Sistemas.'
    return
  }
  if (editingUser.value) {
    if (nuevoEsSuperadmin && !objetivoEsSuperadmin && superadminsActivos.value.length >= 1) {
      formError.value = 'Ya existe un usuario con rol Superadmin/Sistemas activo. Solo puede existir uno.'
      return
    }
    if (objetivoEsSuperadmin && !nuevoEsSuperadmin && superadminsActivos.value.length === 1) {
      formError.value = 'No puede dejar el sistema sin un Superadmin/Sistemas activo.'
      return
    }
  } else if (nuevoEsSuperadmin && superadminsActivos.value.length >= 1) {
    formError.value = 'Ya existe un usuario con rol Superadmin/Sistemas activo. Solo puede existir uno.'
    return
  }
  submitting.value = true
  try {
    if (editingUser.value) {
      const payload: any = {
        nombre: form.nombre,
        id_departamento: Number(form.id_departamento),
        id_provincia: Number(form.id_provincia),
        id_municipio: Number(form.id_municipio),
        comunidad: form.comunidad || undefined,
        carnet: form.carnet || undefined,
        celular: form.celular || undefined,
        correo: form.correo || undefined,
        cargo: form.cargo || undefined
      }
      await usuariosService.updateUsuario(editingUser.value.id_usuario, payload)
      const cuenta: any = {}
      if (esAdminGlobal.value && form.id_rol) cuenta.id_rol = Number(form.id_rol)
      if (esAdminGlobal.value && form.contrasena) cuenta.contrasena = form.contrasena
      if (Object.keys(cuenta).length) {
        await usuariosService.updateCuenta(editingUser.value.id_usuario, cuenta)
      }
    } else {
      await usuariosService.createUsuario({
        usuario: form.usuario.trim(),
        contrasena: form.contrasena,
        nombre: form.nombre.trim(),
        id_rol: isUgrMunicipio.value ? Number(form.id_rol || 7) : Number(form.id_rol),
        carnet: form.carnet || undefined,
        celular: form.celular || undefined, correo: form.correo || undefined, cargo: form.cargo || undefined,
        id_departamento: Number(form.id_departamento),
        id_provincia: Number(form.id_provincia),
        id_municipio: Number(form.id_municipio),
        comunidad: form.comunidad || undefined,
      })
    }
    closeModal()
    await loadUsuarios()
  } catch (e: any) {
    formError.value = e.response?.data?.detail || e.response?.data?.message || 'Error al guardar usuario'
  } finally {
    submitting.value = false
  }
}

function openToggleModal(user: Usuario) {
  if (!puedeToggle(user)) return
  toggleUser.value = user
  toggleError.value = ''
  toggleSubmitting.value = false
  showToggleModal.value = true
}

function closeToggleModal() {
  if (toggleSubmitting.value) return
  showToggleModal.value = false
  toggleUser.value = null
  toggleError.value = ''
}

async function confirmToggle() {
  const user = toggleUser.value
  if (!user || toggleSubmitting.value) return
  const willDeactivate = user.activo !== false
  if (willDeactivate && (user.id_rol === 1 || user.id_rol === 18) && superadminsActivos.value.length === 1) {
    toggleError.value = 'No puede desactivar al único Superadmin/Sistemas activo.'
    return
  }
  toggleSubmitting.value = true
  toggleError.value = ''
  try {
    await usuariosService.updateCuenta(user.id_usuario, { activo: !willDeactivate })
    showToggleModal.value = false
    toggleUser.value = null
    await loadUsuarios()
  } catch (e: any) {
    toggleError.value = e.response?.data?.detail || e.response?.data?.message || 'Error al actualizar usuario'
  } finally {
    toggleSubmitting.value = false
  }
}

function getRolNombre(id?: number) {
  return roles.value.find(r => r.id === id)?.nombre || 'Sin rol'
}

function getRolBadgeClass(id?: number) {
  const colors: Record<number, string> = {
    1: 'badge-danger', 2: 'badge-primary', 3: 'badge-info',
    4: 'badge-success', 5: 'badge-warning', 6: 'badge-gray',
    7: 'badge-info', 8: 'badge-success'
  }
  return colors[id || 0] || 'badge-gray'
}
</script>

<style scoped>
.usuarios-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* ═══════ FILTROS CARD (GEOGRAFIA) ═══════ */
.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtros-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.filtro-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
  flex: 1;
}

.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filtro-group .input {
  padding: 8px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--white);
  color: var(--gray-800);
  transition: border-color 0.2s;
}

.filtro-group .input:focus {
  border-color: var(--primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.filtro-group .input:disabled {
  background: var(--gray-100);
  color: var(--gray-400);
  cursor: not-allowed;
}


/* Búsqueda rápida */
.filtro-buscador { min-width: 240px; flex: 1.4; position: relative; }
.fb-wrap { position: relative; }
.fb-sug { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; background: #fff; border: 1px solid #d1d5db; border-radius: 8px; box-shadow: 0 8px 18px rgba(15,23,42,.12); max-height: 280px; overflow-y: auto; list-style: none; margin: 0; padding: 4px 0; }
.fb-sug li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; font-size: 13px; }
.fb-sug li:hover, .fb-sug li.fb-act { background: #f0f9ff; }
.fb-cat { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; padding: 2px 6px; border-radius: 4px; background: #e5e7eb; color: #374151; white-space: nowrap; flex-shrink: 0; }
.fb-cat[data-cat="departamento"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #ede9fe; color: #6d28d9; }
.fb-cat[data-cat="municipio"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"] { background: #ffedd5; color: #c2410c; }
.fb-txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { color: #0f766e; }
.fb-sub { margin-left: 6px; color: #6b7280; font-style: normal; font-size: 11px; }
.filtros-actions {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding-bottom: 2px;
}

/* Toolbar */
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 16px;
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  max-width: 400px;
}

.search-box svg {
  position: absolute;
  left: 12px;
  color: var(--gray-400);
  pointer-events: none;
}

.search-box input {
  width: 100%;
  padding: 10px 36px 10px 40px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  font-size: 14px;
  color: var(--gray-800);
}

.search-box input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-50);
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-count {
  font-size: 12px;
  color: var(--gray-500);
  font-weight: 500;
}

/* Tabla */
.reports-table-container {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  overflow-x: auto;
}

.reports-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  min-width: 1450px;
}

.reports-table th,
.reports-table td {
  border-bottom: 1px solid var(--gray-50);
}

.reports-table th:nth-child(7),
.reports-table td:nth-child(7),
.reports-table th:nth-child(9),
.reports-table td:nth-child(9),
.reports-table th:nth-child(10),
.reports-table td:nth-child(10),
.reports-table th:nth-child(11),
.reports-table td:nth-child(11) {
  min-width: 160px;
  width: max-content;
  white-space: nowrap;
}

.reports-table th:nth-child(1),
.reports-table td:nth-child(1) {
  position: sticky;
  left: 0;
  z-index: 2;
  background: var(--white);
  width: 70px;
  min-width: 70px;
}

.reports-table th:nth-child(2),
.reports-table td:nth-child(2) {
  position: sticky;
  left: 70px;
  z-index: 2;
  background: var(--white);
  min-width: 170px;
  width: max-content;
  white-space: nowrap;
  box-shadow: 1px 0 0 var(--gray-100);
}

.reports-table thead th:nth-child(-n+2) {
  background: var(--gray-50);
  z-index: 3;
}

.reports-table tbody tr:hover td:nth-child(-n+2) {
  background: var(--gray-50);
}

.reports-table tbody tr:nth-child(even) td:nth-child(-n+2) {
  background: var(--white);
}

.reports-table thead {
  background: var(--gray-50);
  border-bottom: 1px solid var(--gray-100);
}

.reports-table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
  vertical-align: top;
}

.sortable {
  cursor: pointer;
  user-select: none;
}

.sortable:hover {
  background: var(--gray-100);
}

.sortable svg {
  display: inline-block;
  vertical-align: middle;
  margin-left: 4px;
  transition: transform 0.2s ease;
}

.sortable svg.rotate-180 {
  transform: rotate(180deg);
}

.reports-table td {
  padding: 14px 16px;
  vertical-align: middle;
}

.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }
.report-row:hover td:nth-child(-n+2) { background: var(--gray-50); }

.row-id { font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.row-text { font-size: 14px; color: var(--gray-800); }

.actions-cell {
  display: flex;
  gap: 6px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: var(--gray-100);
  color: var(--gray-500);
  cursor: pointer;
  transition: var(--transition);
}
.action-btn:hover {
  background: var(--gray-200);
  color: var(--gray-800);
}
.action-btn.warn {
  background: var(--danger-light);
  color: var(--danger);
}
.action-btn.warn:hover {
  background: var(--danger);
  color: var(--white);
}
.action-btn.ok {
  background: var(--success-light);
  color: var(--success);
}
.action-btn.ok:hover {
  background: var(--success);
  color: var(--white);
}

.actions-column {
  width: 100px;
  text-align: center;
}

/* Paginacion */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 20px;
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
}

.page-info {
  font-size: 13px;
  color: var(--gray-600);
  font-weight: 500;
  min-width: 120px;
  text-align: center;
}

/* Modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000;
  display: flex; align-items: center; justify-content: center; padding: 20px;
}

.modal {
  background: var(--white); border-radius: var(--radius-md); width: 100%; max-width: 720px;
  max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 24px; border-bottom: 1px solid var(--gray-100);
}

.modal-header h2 { font-size: 18px; font-weight: 700; color: var(--gray-900); }

.btn-close {
  width: 32px; height: 32px; border: none; background: var(--gray-100);
  border-radius: 50%; font-size: 18px; cursor: pointer; color: var(--gray-500);
  display: flex; align-items: center; justify-content: center;
}

.modal-body { padding: 24px; }

.form-section { margin-bottom: 24px; }

.form-section h3 {
  font-size: 13px; font-weight: 700; color: var(--gray-600);
  text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 14px;
  padding-bottom: 8px; border-bottom: 1px solid var(--gray-100);
}

.form-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
}

.rol-hint {
  font-size: 12px;
  color: var(--gray-500);
  margin-top: 6px;
}

/* Comunidad: aviso de la lista del censo + input de texto «Otra» */
.comunidad-hint {
  font-size: 11.5px;
  color: var(--gray-500);
  margin-top: 5px;
  line-height: 1.35;
}
.comunidad-otra { margin-top: 6px; }

.rol-hint-error {
  color: var(--danger);
  font-weight: 500;
}

.modal-actions {
  display: flex; justify-content: flex-end; gap: 10px;
  padding-top: 20px; border-top: 1px solid var(--gray-100);
}

.alert {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  border-radius: var(--radius); font-size: 13px; font-weight: 500; margin-bottom: 16px;
}

.alert-error {
  background: var(--danger-light); color: var(--danger); border: 1px solid var(--danger);
}

.alert-success {
  background: var(--success-light); color: var(--success); border: 1px solid var(--success);
}

.action-btn.pass-btn {
  background: var(--primary-50, #eef2ff);
  color: var(--primary-light, #6366f1);
}
.action-btn.pass-btn:hover {
  background: var(--primary-light, #6366f1);
  color: var(--white, #fff);
}

.pass-user-tag {
  font-size: 12px;
  font-weight: 400;
  color: var(--gray-500);
}

.confirm-modal {
  max-width: 440px;
}

.confirm-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 8px 0 4px;
}

.confirm-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  margin-bottom: 16px;
}

.confirm-icon.danger {
  background: var(--danger-light, #fee2e2);
  color: var(--danger, #ef4444);
}

.confirm-icon.success {
  background: var(--success-light, #dcfce7);
  color: var(--success, #16a34a);
}

.confirm-message {
  font-size: 14px;
  color: var(--gray-700, #374151);
  line-height: 1.5;
  margin: 0 0 8px;
}

.confirm-message strong {
  color: var(--gray-900, #111827);
}

.confirm-hint {
  font-size: 12px;
  color: var(--gray-500, #6b7280);
  line-height: 1.5;
  margin: 0;
}

.badge-info { background: var(--primary-50); color: var(--primary-light); }

@media (max-width: 1024px) {
  .table-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .search-box {
    max-width: none;
  }
  .toolbar-actions {
    justify-content: space-between;
  }
}

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .reports-table-container { overflow-x: auto; }
  .reports-table { min-width: 1450px; }
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}
</style>

