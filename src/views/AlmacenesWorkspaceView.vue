<template>
  <div class="aw-page">
    <div v-if="cargando" class="aw-skeletons">
      <div class="aw-skel aw-skel-head"></div>
      <div class="aw-skel-cards">
        <div v-for="i in 4" :key="i" class="aw-skel aw-skel-card"></div>
      </div>
      <div class="aw-skel aw-skel-body"></div>
    </div>

    <template v-else-if="almacen">
      <header class="aw-top">
        <div class="aw-top-main">
          <div class="aw-top-title">
            <p class="aw-kicker">Almacén {{ String(f(almacen,'nivel') || etiquetaNivel || 'municipal') }}</p>
            <div class="aw-title-row">
              <h1>{{ nombreAlmacen }}</h1>
              <span class="aw-pill" :class="claseEstado(String(f(almacen,'estado')||'ACTIVO'))">{{ String(f(almacen,'estado') || 'ACTIVO') }}</span>
              <span class="aw-pill aw-pill--nivel">{{ String(f(almacen,'nivel') || 'municipal') }}</span>
            </div>
            <p class="aw-sub">
              {{ nombreGeo(almacen) || 'Sin ubicación registrada' }}
              <span v-if="f(almacen,'direccion')" class="aw-sub-sep">·</span>
              <span v-if="f(almacen,'direccion')">{{ f(almacen,'direccion') }}</span>
            </p>
          </div>
        </div>
        <div class="aw-top-side">
          <p v-if="soloLectura" class="aw-readonly">Modo lectura (Superadministrador)</p>
          <p class="aw-updated">Actualizado {{ actualizadoLabel }}</p>
          <div class="aw-top-actions">
            <button type="button" class="btn btn-ghost btn-sm" @click="cargarTodo()" :disabled="cargandoRefresco">{{ cargandoRefresco ? 'Actualizando…' : 'Actualizar' }}</button>
            <router-link class="btn btn-ghost btn-sm" to="/sinagersat/almacenes/reportes">Reportes</router-link>
          </div>
        </div>
      </header>

      <section class="aw-kpis">
        <button type="button" class="aw-kpi" :class="{ on: tab==='inventario' }" @click="tab='inventario'">
          <span class="aw-kpi-label">Artículos</span>
          <span class="aw-kpi-num">{{ stock.length }}</span>
          <span class="aw-kpi-hint">en inventario</span>
        </button>
        <button type="button" class="aw-kpi" :class="{ on: tab==='inventario', 'aw-kpi--warn': stockBajo.length>0 }" @click="tab='inventario'; filtroStock='bajo'">
          <span class="aw-kpi-label">Stock bajo / agotado</span>
          <span class="aw-kpi-num">{{ stockBajo.length }}</span>
          <span class="aw-kpi-hint">requieren atención</span>
        </button>
        <button type="button" class="aw-kpi" :class="{ on: tab==='inventario', 'aw-kpi--danger': lotesVencidos.length>0 }" @click="tab='inventario'; filtroStock='vencido'">
          <span class="aw-kpi-label">Vencidos / por vencer</span>
          <span class="aw-kpi-num">{{ lotesVencidos.length }}</span>
          <span class="aw-kpi-hint">lotes a revisar</span>
        </button>
        <button type="button" class="aw-kpi" :class="{ on: tab==='resumen', 'aw-kpi--warn': solicitudesPendientes.length>0 }" @click="tab='resumen'; colaFiltro='pedido'">
          <span class="aw-kpi-label">Pedidos pendientes</span>
          <span class="aw-kpi-num">{{ solicitudesPendientes.length }}</span>
          <span class="aw-kpi-hint">solicitudes por aprobar</span>
        </button>
      </section>

      <div v-if="alertas.length" class="aw-alertas">
        <button v-for="(a, i) in alertas" :key="i" type="button" class="aw-alerta" :class="'aw-alerta--' + a.tipo" @click="a.accion()">
          <span class="aw-alerta-dot"></span>
          <span class="aw-alerta-txt">{{ a.texto }}</span>
          <span class="aw-alerta-link">{{ a.cta }}</span>
        </button>
      </div>

      <nav class="aw-tabs" aria-label="Secciones del almacén">
        <button type="button" class="aw-tab" :class="{ on: tab==='resumen' }" @click="tab='resumen'">Resumen</button>
        <button type="button" class="aw-tab" :class="{ on: tab==='inventario' }" @click="tab='inventario'">Inventario <span class="aw-tab-n">{{ stock.length }}</span></button>
        <button type="button" class="aw-tab" :class="{ on: tab==='movimientos' }" @click="tab='movimientos'">Movimientos <span class="aw-tab-n">{{ kardex.length }}</span></button>
        <button type="button" class="aw-tab" :class="{ on: tab==='reportes' }" @click="tab='reportes'">Reportes</button>
      </nav>

      <!-- RESUMEN / COLA -->
      <section v-if="tab==='resumen'" class="aw-panel">
        <div class="aw-panel-head">
          <div>
            <h2>Operación del almacén</h2>
            <p class="aw-panel-sub">Lo que necesita atención ahora: pedidos por aprobar, órdenes por despachar y repartos en curso.</p>
          </div>
        </div>

        <div class="aw-cola-filtros">
          <button type="button" class="aw-chip" :class="{ on: colaFiltro==='todas' }" @click="colaFiltro='todas'">Todo</button>
          <button type="button" class="aw-chip" :class="{ on: colaFiltro==='pedido' }" @click="colaFiltro='pedido'">Pedidos ({{ solicitudesPendientes.length }})</button>
          <button type="button" class="aw-chip" :class="{ on: colaFiltro==='orden' }" @click="colaFiltro='orden'">Por despachar ({{ ordenesGen.length }})</button>
          <button type="button" class="aw-chip" :class="{ on: colaFiltro==='reparto' }" @click="colaFiltro='reparto'">En reparto ({{ repartos.length }})</button>
        </div>

        <div v-if="puedeGestionar" class="aw-quicks">
          <button type="button" class="aw-quick" @click="abrirModalNea">
            <span class="aw-quick-icon is-green"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span>
            <span class="aw-quick-txt"><b>Registrar ingreso</b><small>Suma mercadería al stock (NEA)</small></span>
          </button>
          <button type="button" class="aw-quick" @click="abrirModalSolicitud">
            <span class="aw-quick-icon is-violet"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg></span>
            <span class="aw-quick-txt"><b>Nueva solicitud de salida</b><small>Pide mercadería, queda pendiente de aprobación</small></span>
          </button>
          <button type="button" class="aw-quick" @click="abrirModalPecosa">
            <span class="aw-quick-icon is-blue"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg></span>
            <span class="aw-quick-txt"><b>Nueva orden de despacho</b><small>Salida directa; descuenta stock al despachar</small></span>
          </button>
        </div>

        <div v-if="!colaFiltrada.length" class="aw-empty">
          <p class="aw-empty-title">Todo al día</p>
          <p class="aw-empty-sub">No hay pedidos que aprobar ni órdenes esperando despacho o reparto.</p>
        </div>

        <div v-else class="aw-cola">
          <article v-for="item in colaFiltrada" :key="item.key" class="aw-cola-item">
            <div class="aw-cola-main">
              <div class="aw-cola-top">
                <span class="aw-tag" :class="item.tagClass">{{ item.tag }}</span>
                <span class="aw-cola-code">{{ item.codigo }}</span>
              </div>
              <p class="aw-cola-title">{{ item.titulo }}</p>
              <p class="aw-cola-meta">{{ item.meta }}</p>
            </div>
            <div class="aw-cola-actions">
              <template v-if="item.tipo === 'pedido'">
                <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-primary" @click="aprobarSolicitud(item.raw)">Aprobar</button>
                <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-ghost" @click="rechazarSolicitud(item.raw)">Rechazar</button>
              </template>
              <template v-else-if="item.tipo === 'orden'">
                <button type="button" class="btn btn-sm btn-ghost" @click="abrirPecosa(item.raw)">Ver orden</button>
                <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-primary" @click="despacharPecosaRapido(item.raw)">Despachar</button>
              </template>
              <template v-else>
                <button type="button" class="btn btn-sm btn-primary" @click="abrirPecosa(item.raw)">Gestionar reparto</button>
              </template>
            </div>
          </article>
        </div>

        <div class="aw-recent">
          <div class="aw-recent-head">
            <h3>Entradas recientes</h3>
            <button v-if="puedeGestionar" type="button" class="aw-link-btn" @click="abrirModalNea">+ Registrar ingreso</button>
          </div>
          <div v-if="entradas.length === 0" class="aw-empty-inline">Sin ingresos registrados aún.</div>
          <div v-else class="aw-mini-table-wrap">
            <table class="aw-mini-table">
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Proveedor / Donante</th><th class="num">Artículos</th><th></th></tr></thead>
              <tbody>
                <tr v-for="e in entradas.slice(0, 8)" :key="f(e,'idEntrada','id')">
                  <td>{{ fmtFecha(f(e,'fechaEntrada','fecha')) }}</td>
                  <td><span class="aw-tag aw-tag--neutral">{{ f(e,'tipo') || '—' }}</span></td>
                  <td>{{ f(e,'donanteNombre','proveedorDonante','proveedor','donante') || '—' }}</td>
                  <td class="num">{{ num(f(e,'detalles','cantidadItems','items')) ?? '—' }}</td>
                  <td><button type="button" class="aw-link-btn" @click="verEntrada(e)">Ver</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- INVENTARIO -->
      <section v-if="tab==='inventario'" class="aw-panel">
        <div class="aw-panel-head">
          <div>
            <h2>Inventario</h2>
            <p class="aw-panel-sub">Stock por artículo y lote. Úsalo para ver disponibilidad, vencimientos y quiebres.</p>
          </div>
          <div class="aw-panel-actions">
            <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-primary" @click="abrirModalNea">+ Registrar ingreso</button>
            <button type="button" class="btn btn-sm btn-ghost" @click="exportarStock()">Exportar Excel</button>
          </div>
        </div>

        <div class="aw-filtros">
          <label class="aw-field aw-field--grow">
            <span>Buscar</span>
            <input v-model="qStock" type="search" class="aw-input" placeholder="Artículo, código, lote…" />
          </label>
          <label class="aw-field">
            <span>Estado</span>
            <select v-model="filtroStock" class="aw-input">
              <option value="todos">Todos</option>
              <option value="disponible">Con stock</option>
              <option value="bajo">Agotado / bajo</option>
              <option value="vencido">Vencidos / por vencer</option>
            </select>
          </label>
          <label class="aw-field">
            <span>Orden</span>
            <select v-model="ordenStock" class="aw-input">
              <option value="nombre">Nombre</option>
              <option value="cantidad">Cantidad</option>
              <option value="vencimiento">Vencimiento</option>
            </select>
          </label>
        </div>

        <div v-if="stockFiltrado.length === 0" class="aw-empty">
          <p class="aw-empty-title">{{ stock.length ? 'Sin resultados' : 'Inventario vacío' }}</p>
          <p class="aw-empty-sub">{{ stock.length ? 'Prueba con otro filtro o búsqueda.' : (puedeGestionar ? 'Registra el primer ingreso con “Registrar ingreso”.' : 'Aún no hay mercadería registrada en este almacén.') }}</p>
        </div>

        <div v-else class="aw-table-wrap">
          <table class="aw-table">
            <thead>
              <tr>
                <th>Artículo</th>
                <th>Lote</th>
                <th>Vence</th>
                <th class="num">Cantidad</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, i) in stockFiltrado" :key="f(s,'idStock','id') || i">
                <td>
                  <div class="aw-art-name">{{ nombreArticulo(s) }}</div>
                  <div class="aw-art-code">{{ f(s,'codigoArticulo','codigo','sku') || '' }}</div>
                </td>
                <td>{{ f(s,'lote') || '—' }}</td>
                <td>{{ fmtFecha(f(s,'fechaVencimiento','fecha_vencimiento','vence')) || '—' }}</td>
                <td class="num"><b>{{ num(f(s,'cantidad','stock')) ?? 0 }}</b> <span class="aw-unit">{{ unidadArticulo(s) }}</span></td>
                <td><span class="aw-tag" :class="claseStock(s)">{{ estadoStock(s) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- MOVIMIENTOS / KARDEX -->
      <section v-if="tab==='movimientos'" class="aw-panel">
        <div class="aw-panel-head">
          <div>
            <h2>Movimientos (kardex)</h2>
            <p class="aw-panel-sub">Historial de entradas y salidas. Si el filtro del servidor falla, se aplica filtro local sobre el kardex completo.</p>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" @click="exportarKardex()">Exportar Excel</button>
        </div>

        <div class="aw-filtros">
          <label class="aw-field">
            <span>Tipo</span>
            <select v-model="kTipo" class="aw-input">
              <option value="">Todos</option>
              <option value="ENTRADA">Entrada</option>
              <option value="SALIDA">Salida</option>
              <option value="AJUSTE">Ajuste</option>
            </select>
          </label>
          <label class="aw-field">
            <span>Desde</span>
            <input v-model="kDesde" type="date" class="aw-input" />
          </label>
          <label class="aw-field">
            <span>Hasta</span>
            <input v-model="kHasta" type="date" class="aw-input" />
          </label>
          <div class="aw-field aw-field--actions">
            <span>&nbsp;</span>
            <button type="button" class="btn btn-sm btn-ghost" @click="cargarKardex()">Aplicar</button>
          </div>
        </div>

        <p v-if="kFiltroNota" class="aw-note-soft">{{ kFiltroNota }}</p>

        <div v-if="kardexVista.length === 0" class="aw-empty">
          <p class="aw-empty-title">Sin movimientos</p>
          <p class="aw-empty-sub">No hay movimientos para el filtro seleccionado.</p>
        </div>
        <div v-else class="aw-table-wrap">
          <table class="aw-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Artículo</th>
                <th class="num">Cantidad</th>
                <th>Motivo / referencia</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(k, i) in kardexVista" :key="f(k,'idMovimiento','id') || i">
                <td>{{ fmtFecha(f(k,'fechaMovimiento','fecha','createdAt')) }}</td>
                <td><span class="aw-tag" :class="tipoMovClass(k)">{{ tipoMov(k) }}</span></td>
                <td>{{ f(k,'articuloNombre','articulo') || nombreArticulo(k) || '—' }}</td>
                <td class="num" :class="tipoMov(k)==='SALIDA' ? 'aw-num-neg' : 'aw-num-pos'">{{ tipoMov(k)==='SALIDA' ? '-' : '+' }}{{ num(f(k,'cantidad')) ?? 0 }}</td>
                <td class="aw-motivo">{{ f(k,'motivoRef','motivo','observacion','referencia') || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- REPORTES (resumen local) -->
      <section v-if="tab==='reportes'" class="aw-panel">
        <div class="aw-panel-head">
          <div>
            <h2>Reportes del almacén</h2>
            <p class="aw-panel-sub">Resumen operativo de este almacén. Para comparar todos los almacenes, abre Reportes globales.</p>
          </div>
          <router-link class="btn btn-sm btn-ghost" to="/sinagersat/almacenes/reportes">Abrir reportes globales</router-link>
        </div>

        <div class="aw-report-grid">
          <div class="aw-report-card">
            <span class="aw-report-label">Unidades en stock</span>
            <span class="aw-report-num">{{ totalUnidades }}</span>
          </div>
          <div class="aw-report-card">
            <span class="aw-report-label">Artículos agotados</span>
            <span class="aw-report-num" :class="agotados.length ? 'is-danger' : ''">{{ agotados.length }}</span>
          </div>
          <div class="aw-report-card">
            <span class="aw-report-label">Lotes vencidos / por vencer</span>
            <span class="aw-report-num" :class="lotesVencidos.length ? 'is-warn' : ''">{{ lotesVencidos.length }}</span>
          </div>
          <div class="aw-report-card">
            <span class="aw-report-label">Entradas registradas</span>
            <span class="aw-report-num">{{ entradas.length }}</span>
          </div>
          <div class="aw-report-card">
            <span class="aw-report-label">Órdenes de despacho</span>
            <span class="aw-report-num">{{ pecosas.length }}</span>
          </div>
          <div class="aw-report-card">
            <span class="aw-report-label">Solicitudes pendientes</span>
            <span class="aw-report-num" :class="solicitudesPendientes.length ? 'is-warn' : ''">{{ solicitudesPendientes.length }}</span>
          </div>
        </div>

        <div class="aw-report-block">
          <div class="aw-recent-head">
            <h3>Últimos movimientos</h3>
            <button type="button" class="aw-link-btn" @click="exportarKardex()">Exportar kardex</button>
          </div>
          <div v-if="kardex.length === 0" class="aw-empty-inline">Sin movimientos registrados.</div>
          <div v-else class="aw-mini-table-wrap">
            <table class="aw-mini-table">
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Artículo</th><th class="num">Cantidad</th><th>Motivo</th></tr></thead>
              <tbody>
                <tr v-for="(k, i) in kardex.slice(0, 10)" :key="f(k,'idMovimiento','id') || i">
                  <td>{{ fmtFecha(f(k,'fechaMovimiento','fecha','createdAt')) }}</td>
                  <td><span class="aw-tag" :class="tipoMovClass(k)">{{ tipoMov(k) }}</span></td>
                  <td>{{ f(k,'articuloNombre','articulo') || nombreArticulo(k) || '—' }}</td>
                  <td class="num">{{ num(f(k,'cantidad')) ?? 0 }}</td>
                  <td class="aw-motivo">{{ f(k,'motivoRef','motivo','observacion') || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </template>

    <div v-else class="aw-empty">
      <p class="aw-empty-title">No se encontró el almacén</p>
      <p class="aw-empty-sub">{{ error || 'El almacén no existe o no tienes acceso.' }}</p>
      <router-link class="btn btn-ghost btn-sm" to="/sinagersat/almacenes">Volver a la lista</router-link>
    </div>

    <!-- MODAL: INGRESO (NEA) -->
    <div v-if="mNea.on" class="aw-modal-backdrop" @click.self="mNea.on = false">
      <div class="aw-modal aw-modal--xl">
        <div class="aw-modal-head">
          <h3>Registrar ingreso de mercadería</h3>
          <button type="button" class="aw-modal-x" aria-label="Cerrar" @click="mNea.on = false">×</button>
        </div>
        <p class="aw-modal-sub">Da de alta la mercadería recibida: suma stock y deja el movimiento de entrada. Vincula el RIDA/solicitud y el donante si corresponde.</p>
        <div class="aw-campos">
          <div class="aw-dos aw-tres">
            <label>Cómo llegó *
              <select v-model="mNea.tipo" class="aw-input">
                <option value="">Seleccionar…</option>
                <option v-for="t in TIPOS_ENTRADA" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>
            <label>Fecha *<input v-model="mNea.fecha" type="date" class="aw-input" /></label>
            <label>Hora<input v-model="mNea.hora" type="time" class="aw-input" /></label>
          </div>
          <div class="aw-dos">
            <label>Vincular a RIDA (opcional)
              <select v-model.number="mNea.idEventoRida" class="aw-input">
                <option :value="null">Sin vincular</option>
                <option v-for="ev in eventosRida" :key="ev.idEventoRida" :value="ev.idEventoRida">
                  {{ ev.codigo || 'RIDA #' + ev.idEventoRida }}{{ ev.municipio && ev.municipio.nombre ? ' · ' + ev.municipio.nombre : '' }}
                </option>
              </select>
            </label>
            <label>Vincular a solicitud de ayuda (opcional)
              <select v-model.number="mNea.idSolicitud" class="aw-input">
                <option :value="null">Sin vincular</option>
                <option v-for="ex in expedientes" :key="ex.idSolicitud" :value="ex.idSolicitud">{{ exLabel(ex) }}</option>
              </select>
            </label>
          </div>

          <div class="aw-det-t">Donante / proveedor</div>
          <div class="aw-dos">
            <label>Nombre<input v-model="mNea.donanteNombre" type="text" class="aw-input" placeholder="Ej. Cruz Roja Boliviana, PDIS, Gobernación…" /></label>
            <label>Tipo de donante
              <select v-model="mNea.donanteTipo" class="aw-input">
                <option value="">—</option>
                <option v-for="t in DONANTE_TIPOS" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>
          </div>
          <div class="aw-dos">
            <label>NIT<input v-model="mNea.donanteNit" type="text" class="aw-input" placeholder="Opcional" /></label>
            <label>Contacto<input v-model="mNea.donanteContacto" type="text" class="aw-input" placeholder="Nombre y teléfono, opcional" /></label>
          </div>

          <div class="aw-det-t">Artículos que entran *</div>
          <div v-for="(dd, i) in mNea.detalle" :key="i" class="aw-nea-fila">
            <div class="aw-det-r">
              <select v-model.number="dd.idArticulo" class="aw-input aw-art" @change="onArticuloNea(dd)">
                <option :value="null">Artículo…</option>
                <option v-for="ar in articulosCatalogo" :key="ar.idArticulo ?? ar.id" :value="Number(ar.idArticulo ?? ar.id)">{{ ar.nombre }}</option>
              </select>
              <input v-model.number="dd.cantidad" type="number" min="1" class="aw-input aw-cant" placeholder="Cant." />
              <select v-model="dd.unidad" class="aw-input aw-unidad" title="Unidad de la línea">
                <option value="">—</option>
                <option v-for="u in opcionesUnidad(dd)" :key="u" :value="u">{{ u }}{{ dd.unidadRef && u === dd.unidadRef ? ' (ref.)' : '' }}</option>
              </select>
              <input v-model="dd.lote" type="text" class="aw-input aw-lote" placeholder="Ej. lote123" title="Número de partida/fabricación del producto (viene impreso en el empaque). Sirve para trazabilidad y control de vencimientos. Ej.: lote123, PAN-2026-03. Opcional si el producto no tiene lote." />
              <button type="button" class="aw-x" @click="mNea.detalle.splice(i, 1)">×</button>
            </div>
            <div class="aw-det-r aw-det-r--sub">
              <label class="aw-mini">Vence<input v-model="dd.vencimiento" type="date" class="aw-input" /></label>
              <label class="aw-mini">Valor unit. (Bs)<input v-model.number="dd.valor" type="number" min="0" step="0.01" class="aw-input" placeholder="0.00" /></label>
              <label class="aw-mini">Vol. unit. (m³)<input v-model.number="dd.volumen" type="number" min="0" step="0.0001" class="aw-input" placeholder="0.0000" title="Volumen unitario en metros cúbicos. Opcional; si el catálogo lo trae se precarga. Se usa para el total m³ del ingreso." /></label>
              <label class="aw-mini aw-mini--grow">Observación del artículo<input v-model="dd.obs" type="text" class="aw-input" placeholder="Opcional" /></label>
            </div>
            <div v-if="volumenLineaNea(dd) != null" class="aw-linea-total">Total línea: <b>{{ fmtM3(volumenLineaNea(dd)) }} m³</b></div>
          </div>
          <div class="aw-det-footer">
            <button type="button" class="aw-add" @click="mNea.detalle.push(nuevaFilaNea())">+ Agregar artículo</button>
            <span v-if="neaVolumenTotal != null" class="aw-total-vol">Volumen total estimado: <b>{{ fmtM3(neaVolumenTotal) }} m³</b></span>
          </div>
          <label>Observaciones generales<textarea v-model="mNea.obs" rows="2" class="aw-input" placeholder="Contexto del ingreso, condición de la mercadería…"></textarea></label>
        </div>
        <p v-if="mNea.error" class="aw-err">{{ mNea.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="mNea.on = false">Cancelar</button>
          <button class="btn btn-primary" :disabled="mNea.guardando" @click="guardarNea()">{{ mNea.guardando ? 'Registrando…' : 'Registrar ingreso' }}</button>
        </div>
      </div>
    </div>

    <!-- MODAL: SOLICITUD SALIDA -->
    <div v-if="mSol.on" class="aw-modal-backdrop" @click.self="mSol.on = false">
      <div class="aw-modal aw-modal--lg">
        <div class="aw-modal-head">
          <h3>Nueva solicitud de salida</h3>
          <button type="button" class="aw-modal-x" aria-label="Cerrar" @click="mSol.on = false">×</button>
        </div>
        <p class="aw-modal-sub">Pide mercadería al almacén. La solicitud queda pendiente hasta que se apruebe.</p>
        <div class="aw-campos">
          <label>Motivo *<textarea v-model="mSol.motivo" class="aw-input" rows="2" placeholder="Describe para qué se necesita la mercadería…"></textarea></label>
          <label>Fecha solicitud<input v-model="mSol.fecha" type="date" class="aw-input" /></label>
          <div class="aw-det-t">Artículos solicitados *</div>
          <div v-for="(dd, i) in mSol.detalle" :key="i" class="aw-det-r">
            <select v-model.number="dd.idArticulo" class="aw-input aw-art">
              <option :value="null">Artículo…</option>
              <option v-for="ar in articulosCatalogo" :key="ar.idArticulo ?? ar.id" :value="Number(ar.idArticulo ?? ar.id)">{{ ar.nombre }}</option>
            </select>
            <input v-model.number="dd.cantidad" type="number" min="1" class="aw-input aw-cant" placeholder="Cant." />
            <button type="button" class="aw-x" @click="mSol.detalle.splice(i, 1)">×</button>
          </div>
          <button type="button" class="aw-add" @click="mSol.detalle.push({ idArticulo: null, cantidad: 1 })">+ Agregar artículo</button>
        </div>
        <p v-if="mSol.error" class="aw-err">{{ mSol.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="mSol.on = false">Cancelar</button>
          <button class="btn btn-primary" :disabled="mSol.guardando" @click="guardarSolicitud()">{{ mSol.guardando ? 'Guardando…' : 'Crear solicitud' }}</button>
        </div>
      </div>
    </div>

    <!-- MODAL: ORDEN DESPACHO (PECOSA) -->
    <div v-if="mPecosa.on" class="aw-modal-backdrop" @click.self="mPecosa.on = false">
      <div class="aw-modal aw-modal--lg">
        <div class="aw-modal-head">
          <h3>Nueva orden de despacho</h3>
          <button type="button" class="aw-modal-x" aria-label="Cerrar" @click="mPecosa.on = false">×</button>
        </div>
        <p class="aw-modal-sub">Genera una salida directa del almacén. Si marcas "Despachar ahora", el stock se descuenta al guardar.</p>
        <div class="aw-campos">
          <div class="aw-dos">
            <label>Fecha *<input v-model="mPecosa.fecha" type="date" class="aw-input" /></label>
            <label>Solicitud aprobada (opcional)
              <select v-model.number="mPecosa.idSolicitud" class="aw-input">
                <option :value="null">Sin vincular</option>
                <option v-for="s in solicitudesAprobadas" :key="f(s,'idSolicitudSalida','id')" :value="Number(f(s,'idSolicitudSalida','id'))">
                  #{{ f(s,'idSolicitudSalida','id') }} · {{ f(s,'motivo') || 'Solicitud' }}
                </option>
              </select>
            </label>
          </div>
          <label>Quién recibe / destino *<input v-model="mPecosa.recibe" type="text" class="aw-input" placeholder="Nombre, comunidad o referencia" /></label>
          <label class="aw-check"><input type="checkbox" v-model="mPecosa.despachar" /> Despachar ahora (descuenta stock al guardar)</label>
          <div class="aw-det-t">Artículos a despachar *</div>
          <div v-for="(dd, i) in mPecosa.detalle" :key="i" class="aw-det-r">
            <select v-model.number="dd.idArticulo" class="aw-input aw-art">
              <option :value="null">Artículo…</option>
              <option v-for="ar in articulosCatalogo" :key="ar.idArticulo ?? ar.id" :value="Number(ar.idArticulo ?? ar.id)">{{ ar.nombre }}</option>
            </select>
            <input v-model.number="dd.cantidad" type="number" min="1" class="aw-input aw-cant" placeholder="Cant." />
            <input v-model="dd.lote" type="text" class="aw-input aw-lote" placeholder="Lote (opc.)" title="Si despachas un lote concreto (ej. lote123), regístralo para mantener la trazabilidad. Lo normal es despachar primero el que vence antes (FEFO)." />
            <button type="button" class="aw-x" @click="mPecosa.detalle.splice(i, 1)">×</button>
          </div>
          <button type="button" class="aw-add" @click="mPecosa.detalle.push({ idArticulo: null, cantidad: 1, lote: '' })">+ Agregar artículo</button>
        </div>
        <p v-if="mPecosa.error" class="aw-err">{{ mPecosa.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="mPecosa.on = false">Cancelar</button>
          <button class="btn btn-primary" :disabled="mPecosa.guardando" @click="guardarPecosa()">{{ mPecosa.guardando ? 'Guardando…' : (mPecosa.despachar ? 'Crear y despachar' : 'Crear orden') }}</button>
        </div>
      </div>
    </div>

    <!-- MODAL: DETALLE ENTRADA -->
    <div v-if="entradaDetalle" class="aw-modal-backdrop" @click.self="entradaDetalle = null">
      <div class="aw-modal aw-modal--lg">
        <div class="aw-modal-head">
          <h3>Ingreso {{ f(entradaDetalle,'codigo') || ('#' + f(entradaDetalle,'idEntrada','id')) }}</h3>
          <button type="button" class="aw-modal-x" aria-label="Cerrar" @click="entradaDetalle = null">×</button>
        </div>
        <div class="aw-detalle-meta">
          <span><b>Tipo:</b> {{ f(entradaDetalle,'tipo') || '—' }}</span>
          <span><b>Fecha:</b> {{ fmtFecha(f(entradaDetalle,'fechaEntrada','fecha')) }}</span>
          <span><b>Donante:</b> {{ f(entradaDetalle,'donanteNombre','proveedorDonante','proveedor','donante') || '—' }}</span>
        </div>
        <div class="aw-table-wrap" v-if="entradaDetalleLineas.length">
          <table class="aw-table">
            <thead><tr><th>Artículo</th><th class="num">Cantidad</th><th>Unidad</th><th>Lote</th><th>Vence</th></tr></thead>
            <tbody>
              <tr v-for="(d, i) in entradaDetalleLineas" :key="i">
                <td>{{ f(d,'articuloNombre','articulo','nombre') || ('#' + f(d,'idArticulo')) }}</td>
                <td class="num">{{ num(f(d,'cantidad')) ?? 0 }}</td>
                <td>{{ f(d,'unidadDeMedida','unidad') || '—' }}</td>
                <td>{{ f(d,'lote') || '—' }}</td>
                <td>{{ fmtFecha(f(d,'fechaVencimiento','vence')) || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="aw-empty-inline">Sin detalle de artículos.</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="entradaDetalle = null">Cerrar</button>
        </div>
      </div>
    </div>

    <PecosaDetalleModal
      v-if="pecosaDetalle"
      :id-almacen="selId"
      :pecosa="pecosaDetalle"
      @cerrar="pecosaDetalle = null"
      @cambio="onPecosaCambio"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import * as XLSX from 'xlsx'
import { almacenesService } from '../api/almacenes'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import { ridaEventosService } from '../api/ridaEventos'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { f, detalleError, hoy, idAlm, nombreGeo } from '../utils/almUtils'
import { almacenesPuedeGestionar, almacenesSoloLectura, scopeAlmacenesParams } from '../utils/almacenesPermisos'
import { scopeParamsPorRol } from '../utils/scope'
import PecosaDetalleModal from '../components/almacenes/PecosaDetalleModal.vue'

const route = useRoute()
const selId = computed(() => Number(route.params.idAlmacen || 0))

const cargando = ref(true)
const cargandoRefresco = ref(false)
const error = ref('')
const actualizadoAt = ref<Date | null>(null)

const almacen = ref<any | null>(null)
const stock = ref<any[]>([])
const kardex = ref<any[]>([])
const pecosas = ref<any[]>([])
const solicitudes = ref<any[]>([])
const entradas = ref<any[]>([])

const articulosCatalogo = ref<any[]>([])
const expedientes = ref<any[]>([])
const eventosRida = ref<any[]>([])

const tab = ref<'resumen' | 'inventario' | 'movimientos' | 'reportes'>('resumen')
const colaFiltro = ref<'todas' | 'pedido' | 'orden' | 'reparto'>('todas')

const qStock = ref('')
const filtroStock = ref<'todos' | 'disponible' | 'bajo' | 'vencido'>('todos')
const ordenStock = ref<'nombre' | 'cantidad' | 'vencimiento'>('nombre')

const kTipo = ref('')
const kDesde = ref('')
const kHasta = ref('')
const kFiltrosOk = ref(true)
const kFiltroNota = ref('')

const pecosaDetalle = ref<any | null>(null)
const entradaDetalle = ref<any | null>(null)

const puedeGestionar = computed(() => almacenesPuedeGestionar())
const soloLectura = computed(() => almacenesSoloLectura())

function requiereGestion(): boolean {
  if (puedeGestionar.value) return true
  error.value = 'Tu rol tiene acceso de solo lectura a almacenes.'
  return false
}

const nombreAlmacen = computed(() => f(almacen.value, 'nombre', 'nombreAlmacen') || `Almacén #${selId.value}`)
const etiquetaNivel = computed(() => {
  const r = Number((almacen.value as any)?.idRol ?? 0)
  return String(f(almacen.value,'nivel') || 'municipal')
})
const actualizadoLabel = computed(() => actualizadoAt.value ? actualizadoAt.value.toLocaleString('es-BO', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—')

function num(v: any): number | null {
  const n = Number(v)
  return v == null || v === '' || Number.isNaN(n) ? null : n
}
function fmtFecha(v: any): string {
  if (!v) return ''
  const s = String(v)
  const d = new Date(s.length <= 10 ? s + 'T00:00:00' : s)
  return isNaN(d.getTime()) ? s.slice(0, 10) : d.toLocaleDateString('es-BO')
}
function nombreArticulo(x: any): string {
  const a = f(x, 'articulo')
  if (a && typeof a === 'object') return String(f(a, 'nombre', 'name') || '')
  return String(f(x, 'articuloNombre', 'nombreArticulo', 'nombre', 'item') || '')
}
function unidadArticulo(x: any): string {
  const a = f(x, 'articulo')
  if (a && typeof a === 'object') return String(f(a, 'unidadDeMedida', 'unidad') || '')
  return String(f(x, 'unidadDeMedida', 'unidad') || '')
}
function esAgotado(s: any): boolean {
  const c = num(f(s, 'cantidad', 'stock'))
  return c != null && c <= 0
}
function esVencido(s: any): boolean {
  const v = f(s, 'fechaVencimiento', 'fecha_vencimiento', 'vence')
  if (!v) return false
  const d = new Date(String(v).slice(0, 10) + 'T23:59:59')
  return !isNaN(d.getTime()) && d.getTime() < Date.now()
}
function esPorVencer(s: any, dias = 90): boolean {
  const v = f(s, 'fechaVencimiento', 'fecha_vencimiento', 'vence')
  if (!v) return false
  const d = new Date(String(v).slice(0, 10) + 'T23:59:59')
  if (isNaN(d.getTime())) return false
  const diff = d.getTime() - Date.now()
  return diff >= 0 && diff <= dias * 864e5
}
function estadoStock(s: any): string {
  if (esAgotado(s)) return 'Agotado'
  if (esVencido(s)) return 'Vencido'
  if (esPorVencer(s, 30)) return 'Vence en 30 días'
  if (esPorVencer(s, 90)) return 'Por vencer'
  return 'Disponible'
}
function claseStock(s: any): string {
  if (esAgotado(s)) return 'aw-tag--danger'
  if (esVencido(s)) return 'aw-tag--danger'
  if (esPorVencer(s, 30)) return 'aw-tag--warn'
  if (esPorVencer(s, 90)) return 'aw-tag--amber'
  return 'aw-tag--ok'
}
function claseEstado(estado: string): string {
  const e = estado.toUpperCase()
  if (e === 'ACTIVO') return 'aw-pill--ok'
  if (e === 'MANTENIMIENTO') return 'aw-pill--warn'
  return 'aw-pill--muted'
}

const agotados = computed(() => stock.value.filter(esAgotado))
const lotesVencidos = computed(() => stock.value.filter((s) => esVencido(s) || esPorVencer(s, 90)))
const stockBajo = computed(() => stock.value.filter((s) => esAgotado(s) || esPorVencer(s, 30)))
const totalUnidades = computed(() => stock.value.reduce((acc, s) => acc + (Number(f(s, 'cantidad', 'stock')) || 0), 0))

const solicitudesPendientes = computed(() => solicitudes.value.filter((s) => String(f(s, 'estado') || 'PENDIENTE').toUpperCase().includes('PEND')))
const solicitudesAprobadas = computed(() => solicitudes.value.filter((s) => String(f(s, 'estado') || '').toUpperCase().includes('APROB')))
const ordenesGen = computed(() => pecosas.value.filter((p) => !String(f(p, 'estadoDespacho', 'estado_despacho') || '').toUpperCase().includes('DESPACH') && !String(f(p, 'estado') || '').toUpperCase().includes('CERR')))
const repartos = computed(() => pecosas.value.filter((p) => String(f(p, 'estadoDespacho', 'estado_despacho') || '').toUpperCase().includes('DESPACH') && !String(f(p, 'estado') || '').toUpperCase().includes('CERR')))

type ColaItem = { key: string; tipo: 'pedido'|'orden'|'reparto'; tag: string; tagClass: string; codigo: string; titulo: string; meta: string; raw: any }
const colaItems = computed<ColaItem[]>(() => {
  const items: ColaItem[] = []
  for (const s of solicitudesPendientes.value) {
    const id = f(s, 'idSolicitudSalida', 'id')
    items.push({
      key: 'sol-' + id,
      tipo: 'pedido',
      tag: 'Pedido',
      tagClass: 'aw-tag--violet',
      codigo: `SOL-${id}`,
      titulo: f(s, 'motivo') || 'Solicitud de salida',
      meta: `Solicitado ${fmtFecha(f(s, 'fechaSolicitud', 'fecha', 'createdAt')) || '—'} · ${detalleCount(s)} artículos`,
      raw: s
    })
  }
  for (const p of ordenesGen.value) {
    const id = f(p, 'idEntrega', 'id')
    items.push({
      key: 'pec-' + id,
      tipo: 'orden',
      tag: 'Por despachar',
      tagClass: 'aw-tag--warn',
      codigo: f(p, 'codigo') || `PECOSA-${id}`,
      titulo: f(p, 'nombreRecibe', 'receptor', 'motivo') || 'Orden de despacho',
      meta: `Creada ${fmtFecha(f(p, 'fechaEntrega', 'fecha', 'createdAt')) || '—'} · ${detalleCount(p)} artículos`,
      raw: p
    })
  }
  for (const p of repartos.value) {
    const id = f(p, 'idEntrega', 'id')
    items.push({
      key: 'rep-' + id,
      tipo: 'reparto',
      tag: 'En reparto',
      tagClass: 'aw-tag--info',
      codigo: f(p, 'codigo') || `PECOSA-${id}`,
      titulo: f(p, 'nombreRecibe', 'receptor', 'motivo') || 'Entrega en curso',
      meta: `Despachada ${fmtFecha(f(p, 'fechaDespacho', 'fechaEntrega', 'fecha')) || '—'} · ${detalleCount(p)} artículos`,
      raw: p
    })
  }
  return items
})
const colaFiltrada = computed(() => colaFiltro.value === 'todas' ? colaItems.value : colaItems.value.filter(i => i.tipo === colaFiltro.value))

const alertas = computed(() => {
  const out: { tipo: 'danger'|'warn'|'info'; texto: string; cta: string; accion: () => void }[] = []
  if (agotados.value.length) out.push({ tipo: 'danger', texto: `${agotados.value.length} artículo(s) agotados en inventario.`, cta: 'Ver inventario', accion: () => { tab.value = 'inventario'; filtroStock.value = 'bajo' } })
  if (lotesVencidos.value.length) out.push({ tipo: 'warn', texto: `${lotesVencidos.value.length} lote(s) vencidos o por vencer.`, cta: 'Revisar', accion: () => { tab.value = 'inventario'; filtroStock.value = 'vencido' } })
  if (solicitudesPendientes.value.length) out.push({ tipo: 'info', texto: `${solicitudesPendientes.value.length} solicitud(es) de salida esperan aprobación.`, cta: 'Ver pedidos', accion: () => { tab.value = 'resumen'; colaFiltro.value = 'pedido' } })
  return out
})

function detalleCount(x: any): number {
  const d = f(x, 'detalles', 'detalle', 'items', 'articulos')
  if (Array.isArray(d)) return d.length
  const n = num(f(x, 'cantidadItems', 'totalItems', 'itemsCount', 'detallesCount'))
  return n ?? 0
}
function exLabel(ex: any): string {
  const cod = f(ex, 'codigo', 'codigoSolicitud', 'correlativo')
  const solicitante = f(ex, 'solicitanteNombre', 'solicitante', 'nombreSolicitante')
  const fecha = fmtFecha(f(ex, 'fechaSolicitud', 'fecha', 'createdAt'))
  return [cod ? `#${cod}` : `Solicitud ${f(ex,'idSolicitud','id')}`, solicitante, fecha].filter(Boolean).join(' · ')
}

const stockFiltrado = computed(() => {
  let rows = [...stock.value]
  const q = qStock.value.trim().toLowerCase()
  if (q) rows = rows.filter((s) => [nombreArticulo(s), f(s,'codigoArticulo','codigo','sku'), f(s,'lote')].some(v => String(v || '').toLowerCase().includes(q)))
  if (filtroStock.value === 'disponible') rows = rows.filter((s) => !esAgotado(s))
  if (filtroStock.value === 'bajo') rows = rows.filter((s) => esAgotado(s) || esPorVencer(s, 30))
  if (filtroStock.value === 'vencido') rows = rows.filter((s) => esVencido(s) || esPorVencer(s, 90))
  rows.sort((a,b) => {
    if (ordenStock.value === 'cantidad') return (Number(f(a,'cantidad','stock'))||0) - (Number(f(b,'cantidad','stock'))||0)
    if (ordenStock.value === 'vencimiento') return String(f(a,'fechaVencimiento','fecha_vencimiento','vence') || '9999').localeCompare(String(f(b,'fechaVencimiento','fecha_vencimiento','vence') || '9999'))
    return nombreArticulo(a).localeCompare(nombreArticulo(b), 'es')
  })
  return rows
})

function tipoMov(k: any): string {
  return String(f(k, 'tipo', 'tipoMovimiento', 'movimiento') || '').toUpperCase() || '—'
}
function tipoMovClass(k: any): string {
  const t = tipoMov(k)
  if (t.includes('ENTRADA')) return 'aw-tag--ok'
  if (t.includes('SALIDA')) return 'aw-tag--warn'
  return 'aw-tag--neutral'
}

const kardexVista = computed(() => {
  const base = [...kardex.value]
  base.sort((a,b) => String(f(b,'fechaMovimiento','fecha','createdAt')||'').localeCompare(String(f(a,'fechaMovimiento','fecha','createdAt')||'')))
  if (kFiltrosOk.value) return base
  let rows = base
  if (kTipo.value) rows = rows.filter((k) => tipoMov(k).includes(kTipo.value))
  if (kDesde.value) rows = rows.filter((k) => String(f(k,'fechaMovimiento','fecha','createdAt')||'').slice(0,10) >= kDesde.value)
  if (kHasta.value) rows = rows.filter((k) => String(f(k,'fechaMovimiento','fecha','createdAt')||'').slice(0,10) <= kHasta.value)
  return rows
})

async function cargarCabecera() {
  const lista = await almacenesService.listar(scopeAlmacenesParams({ todos: true }))
  almacen.value = (lista || []).find((a: any) => idAlm(a) === selId.value) || null
  if (!almacen.value) {
    // intento directo por si no viene en lista scopeada
    const all = await almacenesService.listar({ todos: true, nivel: 'municipal' })
    almacen.value = (all || []).find((a: any) => idAlm(a) === selId.value) || null
  }
}

async function cargarKardex() {
  kFiltroNota.value = ''
  const params: any = {}
  if (kTipo.value) params.tipo_movimiento = kTipo.value
  if (kDesde.value) params.fecha_desde = kDesde.value
  if (kHasta.value) params.fecha_hasta = kHasta.value
  const hayFiltros = !!(kTipo.value || kDesde.value || kHasta.value)
  if (hayFiltros) {
    try {
      kardex.value = await almacenesService.kardexFiltrado(selId.value, params)
      kFiltrosOk.value = true
      return
    } catch {
      // fallback silencioso: cargar completo y filtrar local
      kFiltrosOk.value = false
      kFiltroNota.value = 'Filtro aplicado localmente (el servidor no aceptó los parámetros de filtro).'
    }
  } else {
    kFiltrosOk.value = true
  }
  kardex.value = await almacenesService.kardex(selId.value)
}

async function cargarTodo(suave = false) {
  if (!selId.value) return
  if (suave) cargandoRefresco.value = true
  else cargando.value = true
  error.value = ''
  try {
    await cargarCabecera()
    if (!almacen.value) {
      error.value = 'No se encontró el almacén solicitado.'
      return
    }
    const [st, pec, sol, ent] = await Promise.all([
      almacenesService.stockFiltrado(selId.value, { todos: true }).catch(() => []),
      almacenesService.listarPecosas({ id_almacen: selId.value, todos: true }).catch(() => []),
      almacenesService.listarSolicitudesSalida(selId.value, { todos: true }).catch(() => []),
      almacenesService.listarEntradas({ id_almacen: selId.value }).catch(() => [])
    ])
    stock.value = st as any[]
    pecosas.value = pec as any[]
    solicitudes.value = sol as any[]
    entradas.value = (ent as any[]).filter((e) => Number(f(e,'idAlmacen','id_almacen') || selId.value) === selId.value)
    await cargarKardex()
    actualizadoAt.value = new Date()
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudo cargar el almacén.')
  } finally {
    cargando.value = false
    cargandoRefresco.value = false
  }
}

function cargarCatalogos() {
  ridaNecesidadesService.articulos().then((r) => { articulosCatalogo.value = r as any[] }).catch(() => {})
  ayudaHumanitariaService.listar({ limit: 100 }).then((r: any) => { expedientes.value = r?.rows || r?.data || [] }).catch(() => {})
  ridaEventosService.listar({ todos: true, ...scopeParamsPorRol() } as any)
    .then((r: any) => { eventosRida.value = (Array.isArray(r) ? r : []).filter((e: any) => e && e.idEventoRida) })
    .catch(() => { eventosRida.value = [] })
}

watch(selId, () => { cargarTodo(); cargarCatalogos() })
onMounted(() => { cargarTodo(); cargarCatalogos() })

/* ── Solicitudes de salida ── */
const mSol = ref({ on: false, guardando: false, error: '', motivo: '', fecha: hoy(), detalle: [{ idArticulo: null, cantidad: 1 }] as any[] })
function abrirModalSolicitud() {
  if (!requiereGestion()) return
  mSol.value = { on: true, guardando: false, error: '', motivo: '', fecha: hoy(), detalle: [{ idArticulo: null, cantidad: 1 }] }
}
async function guardarSolicitud() {
  if (!requiereGestion()) return
  const m = mSol.value
  if (!m.motivo.trim()) { m.error = 'Indica el motivo.'; return }
  const det = m.detalle.filter((x: any) => x.idArticulo && x.cantidad > 0)
  if (!det.length) { m.error = 'Agrega al menos un artículo con cantidad.'; return }
  m.guardando = true
  try {
    await almacenesService.crearSolicitudSalida(selId.value, {
      motivo: m.motivo.trim(),
      fechaSolicitud: m.fecha || undefined,
      detalle: det.map((x: any) => ({ idArticulo: x.idArticulo, cantidad: x.cantidad }))
    })
    m.on = false
    await cargarTodo(true)
  } catch (e: any) { m.error = detalleError(e, 'No se pudo crear la solicitud.') }
  finally { m.guardando = false }
}
async function aprobarSolicitud(s: any) {
  if (!requiereGestion()) return
  const id = Number(f(s, 'idSolicitudSalida', 'id'))
  try {
    await almacenesService.aprobarSolicitudSalida(selId.value, id, {})
    await cargarTodo(true)
  } catch (e: any) { error.value = detalleError(e, 'No se pudo aprobar la solicitud.') }
}
async function rechazarSolicitud(s: any) {
  if (!requiereGestion()) return
  const id = Number(f(s, 'idSolicitudSalida', 'id'))
  const motivo = window.prompt('Motivo del rechazo (obligatorio):')
  if (!motivo || !motivo.trim()) return
  try {
    await almacenesService.rechazarSolicitudSalida(selId.value, id, motivo.trim())
    await cargarTodo(true)
  } catch (e: any) { error.value = detalleError(e, 'No se pudo rechazar la solicitud.') }
}

/* ── Ingreso (NEA) — contrato v2 con donante/volumen ── */
const TIPOS_ENTRADA = ['COMPRA', 'DONACION', 'TRANSFERENCIA', 'DEVOLUCION']
const DONANTE_TIPOS = ['ONG', 'GOBIERNO', 'EMPRESA', 'PERSONA', 'ORGANISMO INTERNACIONAL', 'OTRO']
const UNIDADES_COMUNES = ['unidad', 'kg', 'g', 'l', 'ml', 'caja', 'bulto', 'pack', 'rollo', 'par', 'ton']
function opcionesUnidad(dd: any): string[] {
  const extras = [dd.unidadRef, dd.unidad].filter((x: any) => x && !UNIDADES_COMUNES.includes(String(x))).map(String)
  return [...new Set([...extras, ...UNIDADES_COMUNES])]
}
function nuevaFilaNea() { return { idArticulo: null, cantidad: 1, unidad: '', unidadRef: '', lote: '', vencimiento: '', valor: null, volumen: null, obs: '' } as any }
const mNea = ref({
  on: false, guardando: false, error: '',
  tipo: '', fecha: hoy(), hora: new Date().toTimeString().slice(0, 5),
  idEventoRida: null as number | null, idSolicitud: null as number | null, idDocumento: null as number | null,
  donanteNombre: '', donanteTipo: '', donanteNit: '', donanteContacto: '',
  obs: '',
  detalle: [nuevaFilaNea()] as any[]
})
function abrirModalNea() {
  if (!requiereGestion()) return
  mNea.value = {
    on: true, guardando: false, error: '',
    tipo: '', fecha: hoy(), hora: new Date().toTimeString().slice(0, 5),
    idEventoRida: null, idSolicitud: null, idDocumento: null,
    donanteNombre: '', donanteTipo: '', donanteNit: '', donanteContacto: '',
    obs: '', detalle: [nuevaFilaNea()]
  }
}
function onArticuloNea(dd: any) {
  const ar = articulosCatalogo.value.find((a: any) => Number(a.idArticulo ?? a.id) === Number(dd.idArticulo))
  if (!ar) return
  dd.unidadRef = String(ar.unidadDeMedida || ar.unidad || '')
  if (dd.unidadRef) dd.unidad = dd.unidadRef
  if (dd.valor == null && ar.costoReferenciaBs != null && !isNaN(Number(ar.costoReferenciaBs))) dd.valor = Number(ar.costoReferenciaBs)
  const vol = (ar as any).volumenUnitarioM3 ?? (ar as any).volumen_unitario_m3 ?? (ar as any).volumen ?? null
  if ((dd.volumen == null || dd.volumen === '') && vol != null && vol !== '' && !isNaN(Number(vol))) dd.volumen = Number(vol)
}
function volumenLineaNea(dd: any): number | null {
  const c = Number(dd.cantidad)
  const v = Number(dd.volumen)
  if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(v) || v <= 0) return null
  return c * v
}
function fmtM3(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return ''
  return v.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
}
const neaVolumenTotal = computed(() => {
  const total = (mNea.value.detalle || []).reduce((s: number, dd: any) => s + (volumenLineaNea(dd) || 0), 0)
  return total > 0 ? total : null
})
async function guardarNea() {
  if (!requiereGestion()) return
  const m = mNea.value
  if (!m.tipo || !m.fecha) { m.error = 'Tipo y fecha son obligatorios.'; return }
  const det = m.detalle.filter((x: any) => x.idArticulo && x.cantidad > 0)
  if (!det.length) { m.error = 'Agrega al menos un artículo con cantidad.'; return }
  m.guardando = true
  try {
    const donante = {
      nombre: m.donanteNombre.trim() || undefined,
      tipoDonante: m.donanteTipo || undefined,
      nit: m.donanteNit.trim() || undefined,
      contacto: m.donanteContacto.trim() || undefined
    }
    const hayDonante = Object.values(donante).some(v => v !== undefined)
    const horaEntrada = m.hora ? (m.hora.length === 5 ? m.hora + ':00' : m.hora) : undefined
    await almacenesService.crearEntrada(selId.value, {
      tipo: m.tipo,
      fechaEntrada: m.fecha,
      horaEntrada,
      idEventoRida: m.idEventoRida || undefined,
      idSolicitud: m.idSolicitud || undefined,
      idDocumentoSoporte: m.idDocumento || undefined,
      ...(hayDonante ? { donante } : {}),
      observaciones: m.obs || undefined,
      detalle: det.map((x: any) => ({
        idArticulo: x.idArticulo,
        cantidad: x.cantidad,
        unidadDeMedida: x.unidad || undefined,
        lote: x.lote || undefined,
        fechaVencimiento: x.vencimiento || undefined,
        valorUnitarioBs: x.valor ?? undefined,
        volumenUnitarioM3: x.volumen ?? undefined,
        observaciones: x.obs || undefined
      }))
    })
    m.on = false
    await cargarTodo(true)
  } catch (e: any) { m.error = detalleError(e, 'No se pudo registrar el ingreso.') }
  finally { m.guardando = false }
}

/* ── Orden de despacho (PECOSA) ── */
const mPecosa = ref({ on: false, guardando: false, error: '', idSolicitud: null as number | null, fecha: hoy(), recibe: '', despachar: false, detalle: [{ idArticulo: null, cantidad: 1, lote: '' }] as any[] })
function abrirModalPecosa() {
  if (!requiereGestion()) return
  mPecosa.value = { on: true, guardando: false, error: '', idSolicitud: null, fecha: hoy(), recibe: '', despachar: false, detalle: [{ idArticulo: null, cantidad: 1, lote: '' }] }
}
async function guardarPecosa() {
  if (!requiereGestion()) return
  const m = mPecosa.value
  if (!m.fecha || !m.recibe.trim()) { m.error = 'Indica la fecha y quién recibe.'; return }
  const det = m.detalle.filter((x: any) => x.idArticulo && x.cantidad > 0)
  if (!det.length) { m.error = 'Agrega al menos un artículo con cantidad.'; return }
  m.guardando = true
  try {
    const creada: any = await almacenesService.crearPecosa(selId.value, {
      fechaEntrega: m.fecha,
      nombreRecibe: m.recibe.trim(),
      idSolicitud: m.idSolicitud || undefined,
      detalle: det.map((x: any) => ({ idArticulo: x.idArticulo, cantidad: x.cantidad, lote: x.lote || undefined }))
    })
    const idEntrega = Number(f(creada, 'idEntrega', 'id') || 0)
    if (m.despachar && idEntrega) {
      try { await almacenesService.despachar(idEntrega, {}) } catch (e: any) { error.value = detalleError(e, 'La orden se creó, pero no se pudo despachar automáticamente.') }
    }
    m.on = false
    await cargarTodo(true)
  } catch (e: any) { m.error = detalleError(e, 'No se pudo crear la orden de despacho.') }
  finally { m.guardando = false }
}
function abrirPecosa(p: any) { pecosaDetalle.value = p }
async function despacharPecosaRapido(p: any) {
  if (!requiereGestion()) return
  const id = Number(f(p, 'idEntrega', 'id'))
  if (!id) return
  if (!window.confirm('¿Despachar esta orden? Se descontará el stock indicado.')) return
  try {
    await almacenesService.despachar(id, {})
    await cargarTodo(true)
  } catch (e: any) { error.value = detalleError(e, 'No se pudo despachar la orden.') }
}
async function onPecosaCambio() {
  pecosaDetalle.value = null
  await cargarTodo(true)
}

/* ── Entrada detalle ── */
const entradaDetalleLineas = computed(() => {
  const d = f(entradaDetalle.value, 'detalle', 'detalles', 'items', 'articulos')
  return Array.isArray(d) ? d : []
})
async function verEntrada(e: any) {
  const id = Number(f(e, 'idEntrada', 'id'))
  if (!id) { entradaDetalle.value = e; return }
  try { entradaDetalle.value = await almacenesService.detalleEntrada(id) }
  catch { entradaDetalle.value = e }
}

/* ── Exportar ── */
function exportarStock() {
  const rows = stockFiltrado.value.map((s) => ({
    Articulo: nombreArticulo(s),
    Codigo: f(s,'codigoArticulo','codigo','sku') || '',
    Lote: f(s,'lote') || '',
    Vencimiento: fmtFecha(f(s,'fechaVencimiento','fecha_vencimiento','vence')) || '',
    Cantidad: Number(f(s,'cantidad','stock')) || 0,
    Unidad: unidadArticulo(s),
    Estado: estadoStock(s)
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Inventario')
  XLSX.writeFile(wb, `inventario_almacen_${selId.value}.xlsx`)
}
function exportarKardex() {
  const rows = kardexVista.value.map((k) => ({
    Fecha: fmtFecha(f(k,'fechaMovimiento','fecha','createdAt')),
    Tipo: tipoMov(k),
    Articulo: f(k,'articuloNombre','articulo') || nombreArticulo(k) || '',
    Cantidad: Number(f(k,'cantidad')) || 0,
    Motivo: f(k,'motivoRef','motivo','observacion','referencia') || ''
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Kardex')
  XLSX.writeFile(wb, `kardex_almacen_${selId.value}.xlsx`)
}
</script>

<style scoped>
.aw-page { width: 100%; padding: 1rem 1.25rem 1.5rem; box-sizing: border-box; color: var(--gray-800); }
.aw-skeletons { display: flex; flex-direction: column; gap: 1rem; }
.aw-skel { background: linear-gradient(90deg,#f3f4f6 25%,#eceff1 37%,#f3f4f6 63%); background-size: 400% 100%; animation: aw-sh 1.2s infinite; border-radius: 14px; }
.aw-skel-head { height: 88px; }
.aw-skel-cards { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 0.75rem; }
.aw-skel-card { height: 96px; }
.aw-skel-body { height: 320px; }
@keyframes aw-sh { 0%{background-position:100% 0} 100%{background-position:0 0} }

.aw-top { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--gray-200); }
.aw-kicker { margin: 0 0 0.2rem; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gray-500); }
.aw-title-row { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.aw-title-row h1 { margin: 0; font-size: 1.45rem; color: var(--gray-900); }
.aw-sub { margin: 0.35rem 0 0; font-size: 0.8rem; color: var(--gray-500); }
.aw-sub-sep { margin: 0 0.35rem; color: var(--gray-300); }
.aw-top-side { display: flex; flex-direction: column; align-items: flex-end; gap: 0.45rem; margin-left: auto; }
.aw-top-actions { display: flex; gap: 0.5rem; align-items: center; }
.aw-readonly { margin: 0; font-size: 0.72rem; font-weight: 700; color: #92400E; background: #FEF3C7; border: 1px solid #FDE68A; padding: 0.3rem 0.65rem; border-radius: 999px; }
.aw-updated { margin: 0; font-size: 0.72rem; color: var(--gray-400); }

.aw-pill { display: inline-flex; align-items: center; padding: 0.2rem 0.65rem; border-radius: 999px; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; background: var(--gray-100); color: var(--gray-600); }
.aw-pill--ok { background: #DCFCE7; color: #166534; }
.aw-pill--warn { background: #FEF3C7; color: #92400E; }
.aw-pill--muted { background: #F3F4F6; color: #6B7280; }
.aw-pill--nivel { background: #EEF4FF; color: #36558F; }

.aw-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.aw-kpi { background: #fff; border: 1px solid var(--gray-200); border-radius: 14px; padding: 0.9rem 1rem; text-align: left; cursor: pointer; transition: border-color .15s, box-shadow .15s, transform .1s; }
.aw-kpi:hover { border-color: #B9D3B5; transform: translateY(-1px); }
.aw-kpi.on { border-color: #1a5c14; box-shadow: 0 0 0 2px rgba(26,92,20,0.06); }
.aw-kpi-label { display: block; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gray-500); margin-bottom: 0.35rem; }
.aw-kpi-num { display: block; font-size: 1.8rem; line-height: 1; font-weight: 800; color: var(--gray-900); }
.aw-kpi-hint { display: block; margin-top: 0.35rem; font-size: 0.7rem; color: var(--gray-400); }
.aw-kpi--warn .aw-kpi-num { color: #B45309; }
.aw-kpi--danger .aw-kpi-num { color: #B91C1C; }

.aw-alertas { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem; }
.aw-alerta { display: flex; align-items: center; gap: 0.65rem; padding: 0.7rem 0.9rem; border-radius: 10px; border: 1px solid; background: #fff; cursor: pointer; text-align: left; font: inherit; }
.aw-alerta-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.aw-alerta-txt { flex: 1; font-size: 0.78rem; color: var(--gray-700); }
.aw-alerta-link { font-size: 0.72rem; font-weight: 700; white-space: nowrap; }
.aw-alerta--danger { border-color: #FECACA; background: #FEF7F7; }
.aw-alerta--danger .aw-alerta-dot { background: #DC2626; }
.aw-alerta--danger .aw-alerta-link { color: #B91C1C; }
.aw-alerta--warn { border-color: #FDE68A; background: #FFFBEB; }
.aw-alerta--warn .aw-alerta-dot { background: #D97706; }
.aw-alerta--warn .aw-alerta-link { color: #B45309; }
.aw-alerta--info { border-color: #BFDBFE; background: #F5F9FF; }
.aw-alerta--info .aw-alerta-dot { background: #2563EB; }
.aw-alerta--info .aw-alerta-link { color: #1D4ED8; }

.aw-tabs { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--gray-200); margin-bottom: 1rem; }
.aw-tab { appearance: none; background: none; border: 0; border-bottom: 2px solid transparent; padding: 0.7rem 0.9rem; font: inherit; font-size: 0.8rem; font-weight: 600; color: var(--gray-500); cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; }
.aw-tab:hover { color: var(--gray-800); }
.aw-tab.on { color: #1a5c14; border-bottom-color: #1a5c14; }
.aw-tab-n { font-size: 0.66rem; background: var(--gray-100); color: var(--gray-600); padding: 1px 7px; border-radius: 999px; font-weight: 700; }
.aw-tab.on .aw-tab-n { background: #E6F2E4; color: #1a5c14; }

.aw-panel { background: #fff; border: 1px solid var(--gray-200); border-radius: 16px; padding: 1rem; }
.aw-panel-head { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; margin-bottom: 1rem; }
.aw-panel-head h2 { margin: 0; font-size: 1rem; color: var(--gray-900); }
.aw-panel-sub { margin: 0.25rem 0 0; font-size: 0.76rem; color: var(--gray-500); }
.aw-panel-actions { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }

.aw-cola-filtros { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.9rem; }
.aw-chip { border: 1px solid var(--gray-200); background: #fff; color: var(--gray-600); padding: 0.4rem 0.75rem; border-radius: 999px; font-size: 0.72rem; font-weight: 600; cursor: pointer; }
.aw-chip.on { background: #1a3d16; color: #fff; border-color: #1a3d16; }

/* Quick actions (llamativos) */
.aw-quicks { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; margin: 0.2rem 0 1rem; }
@media (max-width: 860px) { .aw-quicks { grid-template-columns: 1fr; } }
.aw-quick { display: flex; align-items: center; gap: 12px; border: 1px solid var(--gray-200); border-radius: 14px; padding: 0.9rem 1rem; cursor: pointer; font-family: inherit; text-align: left; transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s, filter 0.15s; position: relative; overflow: hidden; box-shadow: 0 1px 2px rgba(15,23,42,0.04); }
.aw-quick:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(15, 23, 42, 0.10); filter: saturate(1.03); }
.aw-quick:active { transform: translateY(0); }
.aw-quick:focus-visible { outline: 2px solid #1a5c14; outline-offset: 2px; }
.aw-quick:has(.is-green) { background: linear-gradient(180deg, #F2FBF2 0%, #EAF7EA 100%); border-color: #9FD39A; }
.aw-quick:has(.is-green):hover { border-color: #5FAF5A; }
.aw-quick:has(.is-violet) { background: linear-gradient(180deg, #F8F4FF 0%, #F1EAFF 100%); border-color: #C9B3F5; }
.aw-quick:has(.is-violet):hover { border-color: #9B7BE0; }
.aw-quick:has(.is-blue) { background: linear-gradient(180deg, #F2F7FF 0%, #EAF2FF 100%); border-color: #A9C7F7; }
.aw-quick:has(.is-blue):hover { border-color: #6AA0EA; }
.aw-quick-icon { width: 42px; height: 42px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: inset 0 1px 0 rgba(255,255,255,0.6); }
.aw-quick-icon.is-green { background: #1a7a2e; color: #ffffff; }
.aw-quick-icon.is-violet { background: #6D28D9; color: #ffffff; }
.aw-quick-icon.is-blue { background: #1D5FD6; color: #ffffff; }
.aw-quick-txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.aw-quick-txt b { font-size: 0.86rem; color: var(--gray-900); font-weight: 700; line-height: 1.2; }
.aw-quick-txt small { font-size: 0.7rem; color: var(--gray-600); font-weight: 500; line-height: 1.35; }

.aw-cola { display: flex; flex-direction: column; gap: 0.65rem; }
.aw-cola-item { display: flex; justify-content: space-between; gap: 1rem; align-items: center; padding: 0.85rem 0; border-bottom: 1px solid var(--gray-100); }
.aw-cola-item:last-child { border-bottom: 0; }
.aw-cola-top { display: flex; align-items: center; gap: 0.55rem; margin-bottom: 0.25rem; }
.aw-cola-code { font-size: 0.72rem; color: var(--gray-400); font-weight: 600; }
.aw-cola-title { margin: 0; font-size: 0.86rem; font-weight: 600; color: var(--gray-800); }
.aw-cola-meta { margin: 0.2rem 0 0; font-size: 0.72rem; color: var(--gray-500); }
.aw-cola-actions { display: flex; gap: 0.45rem; align-items: center; flex-shrink: 0; flex-wrap: wrap; }

.aw-tag { display: inline-flex; align-items: center; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.63rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; background: var(--gray-100); color: var(--gray-600); white-space: nowrap; }
.aw-tag--ok { background: #DCFCE7; color: #166534; }
.aw-tag--warn { background: #FEF3C7; color: #92400E; }
.aw-tag--amber { background: #FFF7ED; color: #C2410C; }
.aw-tag--danger { background: #FEE2E2; color: #B91C1C; }
.aw-tag--info { background: #DBEAFE; color: #1D4ED8; }
.aw-tag--violet { background: #F3E8FF; color: #6D28D9; }
.aw-tag--neutral { background: #F3F4F6; color: #4B5563; }

.aw-empty { padding: 2rem 1rem; text-align: center; border: 1px dashed var(--gray-200); border-radius: 14px; background: #FAFCFA; }
.aw-empty-title { margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--gray-700); }
.aw-empty-sub { margin: 0.35rem 0 0; font-size: 0.78rem; color: var(--gray-500); }
.aw-empty-inline { padding: 1rem 0.25rem; font-size: 0.8rem; color: var(--gray-500); }

.aw-recent { margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--gray-100); }
.aw-recent-head { display: flex; justify-content: space-between; gap: 1rem; align-items: center; margin-bottom: 0.65rem; }
.aw-recent-head h3 { margin: 0; font-size: 0.9rem; color: var(--gray-800); }
.aw-link-btn { background: none; border: 0; padding: 0; font: inherit; font-size: 0.74rem; font-weight: 700; color: #1a5c14; cursor: pointer; text-decoration: none; }
.aw-link-btn:hover { text-decoration: underline; }

.aw-filtros { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: flex-end; margin-bottom: 0.9rem; }
.aw-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 160px; }
.aw-field span { font-size: 0.68rem; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; }
.aw-field--grow { flex: 1; min-width: 220px; }
.aw-field--actions { min-width: auto; }
.aw-input { width: 100%; box-sizing: border-box; border: 1px solid var(--gray-300); border-radius: 10px; padding: 0.58rem 0.75rem; font: inherit; font-size: 0.8rem; color: var(--gray-800); background: #fff; }
.aw-input:focus { outline: none; border-color: #7FAF79; box-shadow: 0 0 0 3px rgba(26,92,20,0.06); }

.aw-table-wrap, .aw-mini-table-wrap { overflow: auto; border: 1px solid var(--gray-200); border-radius: 12px; }
.aw-table, .aw-mini-table { width: 100%; border-collapse: collapse; font-size: 0.78rem; }
.aw-table th, .aw-mini-table th { text-align: left; padding: 0.7rem 0.75rem; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gray-500); background: #F8FAF8; border-bottom: 1px solid var(--gray-200); white-space: nowrap; }
.aw-table td, .aw-mini-table td { padding: 0.7rem 0.75rem; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); vertical-align: middle; }
.aw-table tbody tr:hover, .aw-mini-table tbody tr:hover { background: #FAFCFA; }
.aw-table .num, .aw-mini-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.aw-art-name { font-weight: 600; color: var(--gray-800); }
.aw-art-code { font-size: 0.68rem; color: var(--gray-400); margin-top: 2px; }
.aw-unit { color: var(--gray-400); font-size: 0.72rem; margin-left: 2px; }
.aw-num-pos { color: #166534; font-weight: 700; }
.aw-num-neg { color: #B91C1C; font-weight: 700; }
.aw-motivo { max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--gray-500); }
.aw-note-soft { margin: -0.2rem 0 0.8rem; font-size: 0.72rem; color: var(--gray-500); }

/* Reportes tab */
.aw-report-grid { display: grid; grid-template-columns: repeat(6, minmax(0,1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.aw-report-card { background: #F8FAF8; border: 1px solid var(--gray-200); border-radius: 12px; padding: 0.9rem; }
.aw-report-label { display: block; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gray-500); margin-bottom: 0.35rem; }
.aw-report-num { display: block; font-size: 1.6rem; font-weight: 800; color: var(--gray-900); line-height: 1; }
.aw-report-num.is-danger { color: #B91C1C; }
.aw-report-num.is-warn { color: #B45309; }
.aw-report-block { margin-top: 0.5rem; }

/* Modal */
.aw-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.38); display: flex; align-items: center; justify-content: center; padding: 1rem; z-index: 1200; }
.aw-modal { width: min(760px, 100%); max-height: calc(100vh - 2rem); overflow: auto; background: #fff; border-radius: 18px; border: 1px solid var(--gray-200); box-shadow: 0 20px 50px rgba(15,23,42,0.18); padding: 1.1rem 1.15rem; }
.aw-modal--lg { width: min(860px, 100%); }
.aw-modal--xl { width: min(980px, 100%); }
.aw-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 0.25rem; }
.aw-modal-head h3 { margin: 0; font-size: 1.1rem; color: var(--gray-900); }
.aw-modal-sub { margin: 0 0 1rem; font-size: 0.78rem; color: var(--gray-500); line-height: 1.5; }
.aw-modal-x { border: 0; background: none; font-size: 1.4rem; line-height: 1; color: var(--gray-400); cursor: pointer; padding: 0 0.2rem; }
.aw-modal-x:hover { color: var(--gray-700); }
.aw-campos { display: flex; flex-direction: column; gap: 0.8rem; }
.aw-campos label { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.74rem; font-weight: 700; color: var(--gray-700); }
.aw-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.aw-tres { grid-template-columns: 1fr 1fr 0.8fr; }
.aw-det-t { font-size: 0.72rem; font-weight: 800; color: var(--gray-700); text-transform: uppercase; letter-spacing: 0.05em; padding-top: 0.2rem; }
.aw-det-r { display: flex; gap: 0.5rem; align-items: center; }
.aw-art { flex: 1.5; min-width: 180px; }
.aw-cant { width: 96px; flex: 0 0 96px; }
.aw-lote { width: 160px; flex: 0 0 160px; }
.aw-unidad { width: 110px; flex: 0 0 110px; }
.aw-x { border: 1px solid var(--gray-200); background: #fff; color: var(--gray-500); width: 34px; height: 34px; border-radius: 8px; cursor: pointer; font-size: 1rem; }
.aw-x:hover { background: #FEF2F2; color: #B91C1C; border-color: #FECACA; }
.aw-nea-fila { display: flex; flex-direction: column; gap: 0.45rem; padding: 0.75rem; background: #F8FAF8; border: 1px solid var(--gray-100); border-radius: 12px; }
.aw-det-r--sub { align-items: flex-end; }
.aw-mini { min-width: 120px; flex: 0 0 140px; }
.aw-mini .aw-input { width: 100%; }
.aw-mini--grow { flex: 1; min-width: 180px; }
.aw-linea-total { font-size: 0.72rem; color: #166534; padding-left: 0.2rem; }
.aw-linea-total b { font-weight: 800; }
.aw-det-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.aw-total-vol { font-size: 0.78rem; color: var(--gray-700); background: #F0FDF4; border: 1px solid #BBF7D0; padding: 0.45rem 0.75rem; border-radius: 10px; }
.aw-total-vol b { color: #166534; }
.aw-add { align-self: flex-start; border: 1px dashed #9FB89A; background: #F7FBF6; color: #1a5c14; padding: 0.5rem 0.8rem; border-radius: 10px; font: inherit; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
.aw-add:hover { background: #EEF7EC; }
.aw-acciones { display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 1rem; }
.aw-err { margin: 0.75rem 0 0; padding: 0.7rem 0.85rem; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; border-radius: 10px; font-size: 0.78rem; }
.aw-check { flex-direction: row !important; align-items: center; gap: 0.55rem !important; font-weight: 600 !important; }
.aw-check input { width: 16px; height: 16px; accent-color: #1a5c14; }
.aw-detalle-meta { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 0.9rem; font-size: 0.78rem; color: var(--gray-700); }

@media (max-width: 1100px) {
  .aw-kpis { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .aw-report-grid { grid-template-columns: repeat(3, minmax(0,1fr)); }
}
@media (max-width: 800px) {
  .aw-dos, .aw-tres { grid-template-columns: 1fr; }
  .aw-det-r { flex-wrap: wrap; }
  .aw-cant, .aw-lote, .aw-unidad { width: 100%; flex: 1 1 120px; }
  .aw-top-side { align-items: flex-start; margin-left: 0; }
  .aw-cola-item { flex-direction: column; align-items: flex-start; }
}
@media (max-width: 640px) {
  .aw-kpis { grid-template-columns: 1fr; }
  .aw-report-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
}
</style>