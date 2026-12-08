<template>
  <section class="asig-card">
    <div class="asig-head">
      <div>
        <h2 class="asig-title">Motor de asignación por necesidades</h2>
        <p class="asig-sub">
          Flujo único: <b>E1</b> calcula necesidades (kit × empadronamiento) y <b>E2</b> asigna contra stock real (sin reserva).
        </p>
      </div>
    </div>

    <p v-if="errorGlobal" class="asig-error">{{ errorGlobal }}</p>

    <div class="asig-tabs">
      <button type="button" class="asig-tab" :class="{ active: tab === 'e1' }" @click="tab='e1'">E1. Qué se necesita</button>
      <button type="button" class="asig-tab" :class="{ active: tab === 'e2' }" @click="tab='e2'">E2. Qué puedo entregar</button>
    </div>

    <!-- E1 -->
    <div v-if="tab === 'e1'" class="asig-panel">
      <div class="asig-row">
        <button type="button" class="btn btn-secondary det-btn" :disabled="cargandoE1" @click="cargarReporteNecesidades()">
          <span v-if="cargandoE1" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ cargandoE1 ? 'Cargando…' : 'Consultar reporte' }}
        </button>
      </div>
      <p class="asig-hint"><b>Consultar reporte</b>: solo lectura, muestra lo que ya está registrado.</p>
      <p v-if="errorE1" class="asig-error">{{ errorE1 }}</p>
      <p v-if="resE1?.persistidas != null" class="asig-ok">Necesidades persistidas/actualizadas: <b>{{ resE1.persistidas }}</b>.</p>

      <template v-if="resE1">
        <div class="asig-kit-box">
          <div class="asig-kit-box-head">
            <span class="asig-kit-label">Kit usado para el cálculo (E1)</span>
            <span class="asig-kit-badge">{{ kitsE1.length ? (kitsE1.length === 1 ? '1 kit' : `${kitsE1.length} kits`) : 'Por territorio' }}</span>
          </div>
          <div v-if="kitsE1.length" class="asig-kit-list">
            <span v-for="(k, i) in kitsE1" :key="i" class="asig-kit-item">{{ etiquetaKit(k) }}</span>
          </div>
          <p v-else class="asig-kit-empty">El reporte no devolvió el detalle del kit. El cálculo usa el kit configurado para el territorio del evento (municipal/departamental/zona/nacional).</p>
        </div>

        <!-- A. Total general -->
        <div class="asig-kpis">
          <div class="asig-kpi"><span>Familias</span><strong>{{ n(resE1?.totales?.familias) }}</strong></div>
          <div class="asig-kpi"><span>Personas</span><strong>{{ n(resE1?.totales?.personas ?? resE1?.totales?.personasBase) }}</strong></div>
          <div class="asig-kpi"><span>Localidades</span><strong>{{ n(localidadesE1.length) }}</strong></div>
          <div class="asig-kpi" :title="KOPI_UNIDADES_TITLE">
            <span>Unidades requeridas</span>
            <strong>{{ n(resE1?.totales?.requerido) }}</strong>
            <small>{{ n(resE1?.totales?.lineas) }} líneas de producto</small>
          </div>
          <div class="asig-kpi" :title="TITULO_PESO">
            <span>Peso (kg)</span>
            <strong>{{ magnitudOrDashes(resE1?.totales?.pesoKg ?? resE1?.totales?.pesoTotalKg) }}</strong>
            <small v-if="pesoE1SinDato" class="asig-kpi-aviso">Sin dato en catálogo</small>
          </div>
          <div class="asig-kpi" :title="TITULO_VOLUMEN">
            <span>Volumen (m³)</span>
            <strong>{{ magnitudOrDashes(resE1?.totales?.volumenM3 ?? resE1?.totales?.volumenTotalM3) }}</strong>
            <small v-if="volumenE1SinDato" class="asig-kpi-aviso">No registrable aún</small>
          </div>
        </div>

        <div v-if="unidadesE1.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Cantidad total requerida, por unidad de medida</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Unidad de medida</th>
                <th class="num">Cantidad requerida</th>
                <th class="num">Líneas de producto</th>
              </tr></thead>
              <tbody>
                <tr v-for="(u, i) in unidadesE1" :key="i">
                  <td class="det-strong">{{ u.unidad }}</td>
                  <td class="num">{{ n(u.cantidad) }}</td>
                  <td class="num">{{ n(u.lineas) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td><b>Total (unidades mixtas)</b></td>
                  <td class="num"><b>{{ n(totalUnidadesE1) }}</b></td>
                  <td class="num"><b>{{ n(resE1?.totales?.lineas) }}</b></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p class="asig-perfil-nota">
            Las cantidades solo pueden sumarse dentro de la misma unidad de medida. El “total” mezcla unidades
            distintas (unidad, kit, caja, litros…) y sirve para dimensionar la respuesta, no como magnitud física única.
            El peso se calcula con el <b>peso unitario de cada artículo del catálogo</b>
            (Configuración → Catálogos → Artículos de ayuda); mientras no esté registrado, Peso sale “—”.
          </p>
        </div>

        <div v-if="alertasE1.length" class="asig-alertas">
          <div v-for="(a, i) in alertasE1" :key="i" class="asig-alerta">{{ textoAlerta(a) }}</div>
        </div>

        <!-- B. Tabla total de productos (consolidado) -->
        <div v-if="productosE1.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Total de productos requeridos (consolidado del evento)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Producto</th>
                <th>Unidad</th>
                <th class="num">Cant. requerida</th>
                <th class="num">Familias que lo requieren</th>
                <th>Grupos vulnerables que lo requieren</th>
                <th class="num" :title="TITULO_PESO">Peso (kg)</th>
                <th class="num" :title="TITULO_VOLUMEN">Volumen (m³)</th>
              </tr></thead>
              <tbody>
                <tr v-for="(p, i) in productosE1" :key="i">
                  <td class="det-strong">{{ p.articulo }}</td>
                  <td>{{ p.unidad || '—' }}</td>
                  <td class="num det-strong">{{ n(p.requerido) }}</td>
                  <td class="num">{{ n(p.familias) }}</td>
                  <td class="asig-perfil-celdas">
                    <span v-for="g in p.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                    <span v-if="!p.grupos.length">—</span>
                  </td>
                  <td class="num">{{ magnitudOrDashes(p.pesoKg) }}</td>
                  <td class="num">{{ magnitudOrDashes(p.volumenM3) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td><b>Total</b></td>
                  <td>mixto</td>
                  <td class="num"><b>{{ n(totalUnidadesE1) }}</b></td>
                  <td class="num">{{ n(resE1?.totales?.familias) }}</td>
                  <td>—</td>
                  <td class="num">{{ magnitudOrDashes(resE1?.totales?.pesoKg ?? resE1?.totales?.pesoTotalKg) }}</td>
                  <td class="num">{{ magnitudOrDashes(resE1?.totales?.volumenM3 ?? resE1?.totales?.volumenTotalM3) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p class="asig-perfil-nota">
            “Grupos vulnerables que lo requieren” lista los grupos de las familias empadronadas que reciben ese
            producto en su kit. Una familia puede pertenecer a varios grupos.
          </p>
        </div>

        <!-- C. Detalle por localidad (una sección por localidad) -->
        <div v-for="(loc, li) in localidadesDetalle" :key="li" class="asig-bloque asig-loc">
          <h3 class="asig-bloque-titulo">
            {{ loc.nombre }}
            <small class="asig-loc-meta">{{ n(loc.base.familias) }} familias · {{ n(loc.base.personas) }} personas · {{ n(loc.unidadesRequeridas) }} unidades requeridas</small>
          </h3>

          <template v-if="loc.perfiles.length">
            <h4 class="asig-sub-titulo">Grupos vulnerables en esta localidad</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Grupo vulnerable</th>
                  <th class="num">Familias <small>(de {{ n(loc.base.familias) }})</small></th>
                  <th class="num">Personas <small>(de {{ n(loc.base.personas) }})</small></th>
                </tr></thead>
                <tbody>
                  <tr v-for="pf in loc.perfiles" :key="pf.codigo">
                    <td class="det-strong">{{ pf.etiqueta }}</td>
                    <td class="num">
                      <span class="asig-cifra">{{ n(pf.familias) }}</span>
                      <small class="asig-cifra-pct">{{ sharePct(pf.familias, loc.base.familias) }}</small>
                    </td>
                    <td class="num">
                      <span class="asig-cifra">{{ n(pf.personas) }}</span>
                      <small class="asig-cifra-pct">{{ sharePct(pf.personas, loc.base.personas) }}</small>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="asig-perfil-nota">Una familia puede tener varios grupos (por ejemplo gestante + NNA 0-5), por eso estas cifras no suman el total de la localidad.</p>
          </template>

          <template v-if="loc.familias.length">
            <h4 class="asig-sub-titulo">Qué se necesita, distribuido por grupos vulnerables (kit por familia)</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Familia</th>
                  <th class="num">Personas</th>
                  <th>Grupos vulnerables de la familia</th>
                  <th>Productos requeridos</th>
                  <th class="num">Cant.</th>
                </tr></thead>
                <tbody>
                  <tr v-for="(f, fi) in loc.familias" :key="fi" :class="{ 'asig-sin-req': !f.articulos.length }">
                    <td class="det-strong">{{ f.id }}</td>
                    <td class="num">{{ n(f.personas) }}</td>
                    <td class="asig-perfil-celdas">
                      <span v-for="g in f.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                      <span v-if="!f.grupos.length" class="asig-sin-grupos">Sin grupos registrados</span>
                    </td>
                    <td>{{ f.articulos.length ? productosTexto(f) : 'Sin requerimiento calculado' }}</td>
                    <td class="num det-strong">{{ n(f.total) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td><b>Subtotal</b></td>
                    <td class="num">{{ n(loc.personasFamilias) }}</td>
                    <td>—</td>
                    <td><b>{{ loc.familias.length }} familias empadronadas</b></td>
                    <td class="num"><b>{{ n(loc.unidadesRequeridas) }}</b></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </template>

          <template v-if="loc.productos.length">
            <h4 class="asig-sub-titulo">Subtotal de productos en esta localidad</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Producto</th>
                  <th>Unidad</th>
                  <th class="num">Cant.</th>
                  <th class="num">Familias</th>
                  <th>Grupos vulnerables que lo requieren</th>
                </tr></thead>
                <tbody>
                  <tr v-for="(p, pi) in loc.productos" :key="pi">
                    <td class="det-strong">{{ p.articulo }}</td>
                    <td>{{ p.unidad || '—' }}</td>
                    <td class="num det-strong">{{ n(p.cantidad) }}</td>
                    <td class="num">{{ n(p.familias) }}</td>
                    <td class="asig-perfil-celdas">
                      <span v-for="g in p.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                      <span v-if="!p.grupos.length">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>

        <!-- D. Listado consolidado para reportes -->
        <div v-if="filasReporteE1.length" class="asig-bloque">
          <div class="asig-bloque-head">
            <h3 class="asig-bloque-titulo" style="margin-bottom:0">Listado consolidado para reportes (localidad × familia × producto)</h3>
            <button type="button" class="btn btn-secondary det-btn" @click="copiarReporteE1">
              {{ reporteCopiado ? 'Copiado ✓' : 'Copiar tabla' }}
            </button>
          </div>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Localidad</th>
                <th>Familia</th>
                <th class="num">Personas</th>
                <th>Grupos vulnerables</th>
                <th>Producto</th>
                <th>Unidad</th>
                <th class="num">Cant.</th>
                <th class="num" :title="TITULO_PESO">Peso (kg)</th>
                <th class="num" :title="TITULO_VOLUMEN">Volumen (m³)</th>
              </tr></thead>
              <tbody>
                <tr v-for="(r, ri) in filasReporteE1" :key="ri" :class="{ 'asig-sin-req': r.cantidad === 0 }">
                  <td>{{ r.localidad }}</td>
                  <td class="det-strong">{{ r.familia }}</td>
                  <td class="num">{{ n(r.personas) }}</td>
                  <td class="asig-perfil-celdas">
                    <span v-for="g in r.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                    <span v-if="!r.grupos.length">—</span>
                  </td>
                  <td>{{ r.producto }}</td>
                  <td>{{ r.unidad }}</td>
                  <td class="num det-strong">{{ n(r.cantidad) }}</td>
                  <td class="num">{{ r.pesoKg }}</td>
                  <td class="num">{{ r.volumenM3 }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="asig-perfil-nota">Formato plano para actas/informes: una fila por familia y producto. Peso y volumen quedan “—” hasta que el catálogo registre esas magnitudes por artículo.</p>
        </div>
      </template>
    </div>

    <!-- E2 -->
    <div v-if="tab === 'e2'" class="asig-panel">
      <div class="asig-row">
        <div class="asig-field">
          <label>Nivel de stock a considerar</label>
          <select v-model="e2.nivelAlmacen" class="asig-input">
            <option value="">Municipal + Departamental + Nacional</option>
            <option value="MUNICIPAL">Solo municipal</option>
            <option value="DEPARTAMENTAL">Municipal + Departamental</option>
            <option value="NACIONAL">Hasta nacional</option>
          </select>
        </div>
        <div class="asig-field">
          <label>Prioridad máxima</label>
          <select v-model.number="e2.prioridadMax" class="asig-input">
            <option :value="1">1 (solo alta)</option>
            <option :value="2">Hasta 2 (alta y media)</option>
            <option :value="3">Hasta 3 (todas)</option>
          </select>
        </div>
        <div class="asig-field asig-field--check">
          <label><input type="checkbox" v-model="e2.soloPendientes" /> Solo necesidades pendientes</label>
        </div>
        <div class="asig-spacer"></div>
        <button type="button" class="btn btn-secondary det-btn" :disabled="cargandoE2" @click="previsualizarAsignacion()">
          <span v-if="cargandoE2" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ cargandoE2 ? 'Calculando…' : 'Previsualizar asignación' }}
        </button>
      </div>
      <p class="asig-hint">E2 asigna necesidades pendientes contra stock real (sin reserva). Los filtros se aplican al previsualizar y se actualizan automáticamente después de la primera vista previa.</p>
      <p v-if="errorE2" class="asig-error">{{ errorE2 }}</p>
      <p v-if="resE2?.idPlan" class="asig-ok">Plan: <b>{{ resE2.idPlan }}</b> ({{ resE2.modo || resE2.estado || 'resultado' }}).</p>

      <template v-if="resE2">
        <div v-if="kitsE1.length" class="asig-kit-box asig-kit-box--soft">
          <div class="asig-kit-box-head">
            <span class="asig-kit-label">Kit de referencia (E1)</span>
          </div>
          <div class="asig-kit-list">
            <span v-for="(k, i) in kitsE1" :key="i" class="asig-kit-item">{{ etiquetaKit(k) }}</span>
          </div>
        </div>

        <!-- A. Totales -->
        <div class="asig-kpis">
          <div class="asig-kpi"><span>Familias</span><strong>{{ n(resE2?.totales?.familias) }}</strong></div>
          <div class="asig-kpi"><span>Personas</span><strong>{{ n(resE2?.totales?.personas) }}</strong></div>
          <div class="asig-kpi" title="Necesidades pendientes registradas en el expediente (kit + registro manual). No es el mismo alcance que E1 (kit recalculado × padrón), por eso las cifras pueden diferir.">
            <span>Requerido</span>
            <strong>{{ n(resE2?.totales?.requerido) }}</strong>
            <small>{{ n(resE2?.totales?.lineas) }} líneas de necesidad</small>
          </div>
          <div class="asig-kpi ok"><span>Asignable hoy</span><strong>{{ n(resE2?.totales?.asignado) }}</strong></div>
          <div class="asig-kpi bad"><span>Faltante</span><strong>{{ n(resE2?.totales?.faltante) }}</strong></div>
          <div class="asig-kpi"><span>Cobertura</span><strong>{{ pct(resE2?.totales?.coberturaPct) }}</strong></div>
          <div class="asig-kpi" :title="TITULO_PESO">
            <span>Peso (kg)</span>
            <strong>{{ magnitudOrDashes(resE2?.totales?.pesoKg) }}</strong>
            <small v-if="!(Number(resE2?.totales?.pesoKg) > 0)" class="asig-kpi-aviso">Sin dato en catálogo</small>
          </div>
          <div class="asig-kpi" :title="TITULO_VOLUMEN">
            <span>Volumen (m³)</span>
            <strong>{{ magnitudOrDashes(resE2?.totales?.volumenM3) }}</strong>
            <small v-if="!(Number(resE2?.totales?.volumenM3) > 0)" class="asig-kpi-aviso">No registrable aún</small>
          </div>
        </div>

        <div v-if="unidadesE2.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Requerido vs asignable, por unidad de medida</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Unidad de medida</th>
                <th class="num">Requerido</th>
                <th class="num">Asignable hoy</th>
                <th class="num">Faltante</th>
                <th class="num">Cobertura</th>
                <th class="num">Líneas</th>
              </tr></thead>
              <tbody>
                <tr v-for="(u, i) in unidadesE2" :key="i">
                  <td class="det-strong">{{ u.unidad }}</td>
                  <td class="num">{{ n(u.requerido) }}</td>
                  <td class="num det-strong">{{ n(u.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': u.faltante > 0 }">{{ n(u.faltante) }}</td>
                  <td class="num">{{ pct(coberturaPctDe(u.requerido, u.asignado)) }}</td>
                  <td class="num">{{ n(u.lineas) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td><b>Total (unidades mixtas)</b></td>
                  <td class="num"><b>{{ n(resE2?.totales?.requerido) }}</b></td>
                  <td class="num"><b>{{ n(resE2?.totales?.asignado) }}</b></td>
                  <td class="num"><b>{{ n(resE2?.totales?.faltante) }}</b></td>
                  <td class="num"><b>{{ pct(resE2?.totales?.coberturaPct) }}</b></td>
                  <td class="num"><b>{{ n(resE2?.totales?.lineas) }}</b></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p class="asig-perfil-nota">
            La cobertura solo es comparable dentro de una misma unidad. El total mezcla unidades (unidad, caja, kit…).
            La asignación por nivel del almacén (municipal {{ n(resE2?.totales?.asignadoMunicipal) }} ·
            departamental {{ n(resE2?.totales?.asignadoDepartamental) }} ·
            nacional {{ n(resE2?.totales?.asignadoNacional) }}) se detalla en “Brecha por nivel”.
          </p>
        </div>

        <!-- B. Productos: requerido vs asignable -->
        <div v-if="productosE2.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Productos: qué se necesita vs qué puedo entregar (consolidado)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Producto</th>
                <th>Unidad</th>
                <th class="num">Requerido</th>
                <th class="num">Asignable hoy</th>
                <th class="num">Faltante</th>
                <th class="num">Cobertura</th>
                <th class="num">Familias</th>
                <th>Grupos vulnerables que lo requieren</th>
                <th>Recomendación del motor</th>
              </tr></thead>
              <tbody>
                <tr v-for="(p, i) in productosE2" :key="i">
                  <td class="det-strong">{{ p.articulo }}</td>
                  <td>{{ p.unidad || '—' }}</td>
                  <td class="num">{{ n(p.requerido) }}</td>
                  <td class="num det-strong">{{ n(p.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': p.faltante > 0 }">{{ n(p.faltante) }}</td>
                  <td class="num">{{ pct(p.cobertura) }}</td>
                  <td class="num">{{ n(p.familias) }}</td>
                  <td class="asig-perfil-celdas">
                    <span v-for="g in p.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                    <span v-if="!p.grupos.length">—</span>
                  </td>
                  <td>{{ p.recomendacion || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="asig-perfil-nota">
            “Familias” es el número de familias empadronadas con ese producto en su necesidad registrada.
            Los grupos listados son los de esas familias (una familia puede tener varios grupos).
          </p>
        </div>

        <!-- C. Detalle por localidad -->
        <div v-for="(loc, li) in localidadesE2Detalle" :key="li" class="asig-bloque asig-loc">
          <h3 class="asig-bloque-titulo">
            {{ loc.nombre }}
            <small class="asig-loc-meta">{{ n(loc.t.familias) }} familias · {{ n(loc.personasLoc) }} personas afectadas · requerido {{ n(loc.t.requerido) }} · asignable {{ n(loc.t.asignado) }} · faltante {{ n(loc.t.faltante) }}</small>
          </h3>

          <template v-if="loc.perfiles.length">
            <h4 class="asig-sub-titulo">Grupos vulnerables en esta localidad</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Grupo vulnerable</th>
                  <th class="num">Familias <small>(de {{ n(loc.t.familias) }})</small></th>
                  <th class="num">Personas <small>(de {{ n(loc.personasLoc) }})</small></th>
                </tr></thead>
                <tbody>
                  <tr v-for="pf in loc.perfiles" :key="pf.codigo">
                    <td class="det-strong">{{ pf.etiqueta }}</td>
                    <td class="num">
                      <span class="asig-cifra">{{ n(pf.familias) }}</span>
                      <small class="asig-cifra-pct">{{ sharePct(pf.familias, Number(loc.t.familias) || 0) }}</small>
                    </td>
                    <td class="num">
                      <span class="asig-cifra">{{ n(pf.personas) }}</span>
                      <small class="asig-cifra-pct">{{ sharePct(pf.personas, loc.personasLoc) }}</small>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <template v-if="loc.familias.length">
            <h4 class="asig-sub-titulo">Qué puedo entregar hoy, familia por familia</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Familia</th>
                  <th class="num">Personas</th>
                  <th>Grupos vulnerables de la familia</th>
                  <th class="num">Requerido</th>
                  <th class="num">Asignable hoy</th>
                  <th class="num">Faltante</th>
                  <th>Artículos despachables hoy</th>
                </tr></thead>
                <tbody>
                  <tr v-for="(f, fi) in loc.familias" :key="fi" :class="{ 'asig-sin-req': f.requerido === 0 }">
                    <td class="det-strong">{{ f.id }}</td>
                    <td class="num">{{ n(f.personas) }}</td>
                    <td class="asig-perfil-celdas">
                      <span v-for="g in f.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                      <span v-if="!f.grupos.length" class="asig-sin-grupos">Sin grupos registrados</span>
                    </td>
                    <td class="num">{{ n(f.requerido) }}</td>
                    <td class="num det-strong">{{ n(f.asignado) }}</td>
                    <td class="num" :class="{ 'asig-faltante': f.faltante > 0 }">{{ n(f.faltante) }}</td>
                    <td>{{ despachablesTexto(f) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="asig-perfil-nota">“Artículos despachables hoy” lista lo que el motor ya puede apartar del stock actual (con su almacén de origen); el faltante queda para compra/apoyo.</p>
          </template>

          <template v-if="loc.productos.length">
            <h4 class="asig-sub-titulo">Productos en esta localidad</h4>
            <div class="det-scroll">
              <table class="det-table">
                <thead><tr>
                  <th>Producto</th>
                  <th>Unidad</th>
                  <th class="num">Requerido</th>
                  <th class="num">Asignable</th>
                  <th class="num">Faltante</th>
                  <th class="num">Cobertura</th>
                  <th class="num">Familias</th>
                </tr></thead>
                <tbody>
                  <tr v-for="(p, pi) in loc.productos" :key="pi">
                    <td class="det-strong">{{ p.articulo }}</td>
                    <td>{{ p.unidad || '—' }}</td>
                    <td class="num">{{ n(p.requerido) }}</td>
                    <td class="num det-strong">{{ n(p.asignado) }}</td>
                    <td class="num" :class="{ 'asig-faltante': p.faltante > 0 }">{{ n(p.faltante) }}</td>
                    <td class="num">{{ pct(p.cobertura) }}</td>
                    <td class="num">{{ n(p.familias) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>

        <!-- Escenarios de stock -->
        <div v-if="resE2?.brechaPorNivel" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Brecha por nivel (escenarios de stock)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Escenario</th><th class="num">Asignable</th><th class="num">Faltante</th><th class="num">Cobertura</th><th>Nota</th></tr></thead>
              <tbody>
                <tr v-for="(v, k) in resE2.brechaPorNivel" :key="String(k)">
                  <td>{{ etiquetaBrecha(String(k)) }}</td>
                  <td class="num">{{ n(v?.asignable) }}</td>
                  <td class="num">{{ n(v?.faltante) }}</td>
                  <td class="num">{{ pct(v?.coberturaPct) }}</td>
                  <td>{{ v?.nota || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- D. Despacho y apoyo -->
        <div v-if="(resE2?.consolidado || []).length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Consolidado para despacho (picking)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Artículo</th><th>Unidad</th><th>Nivel de origen</th><th class="num">Requerido</th><th class="num">Asignado</th><th class="num">Faltante</th><th class="num">Cobertura</th><th class="num">Familias</th></tr></thead>
              <tbody>
                <tr v-for="(c, i) in resE2.consolidado" :key="i">
                  <td>{{ c.articulo || '—' }}</td>
                  <td>{{ c.unidad || '—' }}</td>
                  <td>{{ etiquetaNivel(c.nivelOrigen || c.nivel) }}</td>
                  <td class="num">{{ n(c.requerido) }}</td>
                  <td class="num det-strong">{{ n(c.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': (Number(c.faltante ?? 0) || Math.max(0, Number(c.requerido) - Number(c.asignado))) > 0 }">{{ n(c.faltante ?? Math.max(0, Number(c.requerido || 0) - Number(c.asignado || 0))) }}</td>
                  <td class="num">{{ pct(coberturaPctDe(Number(c.requerido) || 0, Number(c.asignado) || 0)) }}</td>
                  <td class="num">{{ n(c.familias) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="(resE2?.solicitudesApoyo || []).length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Solicitudes de apoyo por faltante</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Artículo</th><th>Unidad</th><th class="num">Faltante</th><th class="num">Prioridad</th><th>Origen</th><th>Destino</th><th>Estado</th><th>Localidades afectadas</th></tr></thead>
              <tbody>
                <tr v-for="(s, i) in resE2.solicitudesApoyo" :key="i">
                  <td>{{ s.articulo || '—' }}</td>
                  <td>{{ s.unidad || '—' }}</td>
                  <td class="num asig-faltante">{{ n(s.cantidadFaltante ?? s.faltante) }}</td>
                  <td class="num">{{ s.prioridadMaxima ? 'P' + n(s.prioridadMaxima) : '—' }}</td>
                  <td>{{ etiquetaNivel(s.nivelOrigen) }}</td>
                  <td>{{ etiquetaNivel(s.nivelDestino) }}</td>
                  <td>{{ s.estado || 'PENDIENTE' }}</td>
                  <td>{{ (s.localidades || []).join(', ') || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- D2. Listado plano para reportes -->
        <div v-if="filasReporteE2.length" class="asig-bloque">
          <div class="asig-bloque-head">
            <h3 class="asig-bloque-titulo" style="margin-bottom:0">Listado consolidado para reportes (localidad × familia × producto)</h3>
            <button type="button" class="btn btn-secondary det-btn" @click="copiarReporteE2">
              {{ reporteE2Copiado ? 'Copiado ✓' : 'Copiar tabla' }}
            </button>
          </div>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Localidad</th>
                <th>Familia</th>
                <th class="num">Personas</th>
                <th>Grupos vulnerables</th>
                <th>Producto</th>
                <th>Unidad</th>
                <th class="num">Requerido</th>
                <th class="num">Asignable</th>
                <th class="num">Faltante</th>
                <th>Fuente</th>
                <th>Estado</th>
              </tr></thead>
              <tbody>
                <tr v-for="(r, ri) in filasReporteE2" :key="ri" :class="{ 'asig-sin-req': r.requerido === 0 }">
                  <td>{{ r.localidad }}</td>
                  <td class="det-strong">{{ r.familia }}</td>
                  <td class="num">{{ n(r.personas) }}</td>
                  <td class="asig-perfil-celdas">
                    <span v-for="g in r.grupos" :key="g" class="asig-perfil-mini">{{ g }}</span>
                    <span v-if="!r.grupos.length">—</span>
                  </td>
                  <td>{{ r.producto }}</td>
                  <td>{{ r.unidad }}</td>
                  <td class="num">{{ n(r.requerido) }}</td>
                  <td class="num det-strong">{{ n(r.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': r.faltante > 0 }">{{ n(r.faltante) }}</td>
                  <td>{{ r.fuente }}</td>
                  <td>{{ r.estado }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="asig-perfil-nota">Una fila por necesidad registrada (familia × producto). “Fuente”: KIT = calculado por el motor sobre el padrón; MANUAL = necesidad registrada a mano en el expediente (por eso el total difiere de E1).</p>
        </div>
      </template>
    </div>


  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { consolidarPerfilesVulnerables, codigoPerfil, etiquetaPerfilVulnerable, ordenarCodigosPerfiles } from '../../utils/perfilesVulnerables'

const props = defineProps<{ idSolicitud: number; idEventoRida?: number | null }>()

const tab = ref<'e1' | 'e2'>('e1')
const errorGlobal = ref('')

const cargandoE1 = ref(false)
const cargandoE2 = ref(false)
const errorE1 = ref('')
const errorE2 = ref('')

const resE1 = ref<any>(null)
const resE2 = ref<any>(null)

const e2 = ref({ nivelAlmacen: '', prioridadMax: 3, soloPendientes: true })

function n(v: any): string {
  if (v === null || v === undefined || v === '') return '—'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  return num.toLocaleString('es-BO', { maximumFractionDigits: 2 })
}
function pct(v: any): string {
  if (v === null || v === undefined || v === '') return '—'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  return `${num.toLocaleString('es-BO', { maximumFractionDigits: 2 })}%`
}
function textoAlerta(a: any): string {
  if (typeof a === 'string') return a
  return a?.mensaje || a?.message || a?.detail || JSON.stringify(a)
}
function etiquetaBrecha(k: string): string {
  const map: Record<string, string> = {
    solo_municipal: 'Solo municipal',
    soloMunicipal: 'Solo municipal',
    solo_municipio: 'Solo municipal',
    soloMunicipio: 'Solo municipal',
    municipal_mas_depto: 'Municipal + departamental',
    municipalMasDepto: 'Municipal + departamental',
    hasta_nacional: 'Hasta nacional',
    hastaNacional: 'Hasta nacional',
    con_otras_instancias: 'Con otras instancias (donación/transferencia)',
    conOtrasInstancias: 'Con otras instancias (donación/transferencia)'
  }
  return map[k] || k
}
// ---------- Modelo de vista E2 (mismo criterio que E1: unidades, grupos explícitos, secciones por localidad) ----------
const detalleE2 = computed<any[]>(() => Array.isArray(resE2.value?.detalle) ? resE2.value.detalle : [])
const localidadesE2 = computed<any[]>(() => Array.isArray(resE2.value?.porLocalidad) ? resE2.value.porLocalidad : [])

function coberturaPctDe(req: number, asig: number): number | null {
  return req > 0 ? (asig / req) * 100 : null
}

function humanaRecomendacion(v: any): string {
  const s = String(v ?? '').trim()
  if (!s) return ''
  return s.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())
}

const NIVEL_ETIQUETAS: Record<string, string> = {
  MUNICIPAL: 'Municipal',
  DEPARTAMENTAL: 'Departamental',
  NACIONAL: 'Nacional',
  SIN_COBERTURA: 'Sin cobertura (apoyo externo)',
  OTROS: 'Otras instancias'
}
function etiquetaNivel(v: any): string {
  const s = String(v ?? '').trim().toUpperCase()
  if (!s) return '—'
  return NIVEL_ETIQUETAS[s] || s.charAt(0) + s.slice(1).toLowerCase()
}

/** Códigos crudos (GESTANTE, …) → etiquetas legibles en orden canónico. */
function gruposEtiquetas(codes: any): string[] {
  if (!Array.isArray(codes)) return []
  return ordenarCodigosPerfiles(codes.map((c: any) => codigoPerfil(c)).filter(Boolean)).map((c) => etiquetaPerfilVulnerable(c))
}

/** Une filas de necesidad (localidad × familia × producto) en un resumen por producto. */
function mergeProductosE2(rows: any[]): Array<{ articulo: string; unidad: string; requerido: number; asignado: number; faltante: number; familias: number; grupos: string[]; recomendacion: string; cobertura: number | null }> {
  const map = new Map<string, { articulo: string; unidad: string; requerido: number; asignado: number; faltante: number; familias: Set<string>; grupos: Set<string>; recomendaciones: Set<string> }>()
  for (const r of rows || []) {
    const nombre = String(r?.articulo || '—')
    const prev = map.get(nombre) || { articulo: nombre, unidad: String(r?.unidad || ''), requerido: 0, asignado: 0, faltante: 0, familias: new Set<string>(), grupos: new Set<string>(), recomendaciones: new Set<string>() }
    const req = Number(r?.requerido ?? r?.cantidad ?? 0) || 0
    prev.requerido += req
    prev.asignado += Number(r?.asignado ?? 0) || 0
    prev.faltante += Number(r?.faltante ?? 0) || 0
    if (req > 0) {
      if (r?.idFamilia != null) prev.familias.add(String(r.idFamilia))
      if (Array.isArray(r?.perfilVulnerables)) r.perfilVulnerables.forEach((p: any) => { const c = codigoPerfil(p); if (c) prev.grupos.add(c) })
    }
    const rec = String(r?.recomendacion ?? '').trim()
    if (rec) prev.recomendaciones.add(rec)
    map.set(nombre, prev)
  }
  return [...map.values()].map((p) => ({
    articulo: p.articulo,
    unidad: p.unidad,
    requerido: p.requerido,
    asignado: p.asignado,
    faltante: p.faltante,
    familias: p.familias.size,
    grupos: ordenarCodigosPerfiles([...p.grupos]).map((g) => etiquetaPerfilVulnerable(g)),
    recomendacion: [...p.recomendaciones].map(humanaRecomendacion).join(' · '),
    cobertura: coberturaPctDe(p.requerido, p.asignado)
  })).sort((a, b) => b.requerido - a.requerido || a.articulo.localeCompare(b.articulo))
}

const productosE2 = computed(() => mergeProductosE2(detalleE2.value))

const unidadesE2 = computed(() => {
  const map = new Map<string, { unidad: string; requerido: number; asignado: number; faltante: number; lineas: number }>()
  for (const r of detalleE2.value) {
    const u = String(r?.unidad || 'sin unidad').trim() || 'sin unidad'
    const prev = map.get(u) || { unidad: u, requerido: 0, asignado: 0, faltante: 0, lineas: 0 }
    prev.requerido += Number(r?.requerido ?? 0) || 0
    prev.asignado += Number(r?.asignado ?? 0) || 0
    prev.faltante += Number(r?.faltante ?? 0) || 0
    prev.lineas += 1
    map.set(u, prev)
  }
  return [...map.values()].sort((a, b) => b.requerido - a.requerido)
})

type FamiliaE2 = {
  id: string
  personas: number
  grupos: string[]
  score: number
  requerido: number
  asignado: number
  faltante: number
  despachables: { articulo: string; cantidad: number; almacen: string }[]
}

const localidadesE2Detalle = computed(() =>
  localidadesE2.value.map((l: any) => {
    const idLoc = l?.idEdanLocalidad ?? null
    const nombre = l?.localidad || 'Localidad sin nombre'
    const t = l?.totalesLocalidad || {}
    const familias: FamiliaE2[] = (Array.isArray(l?.familias) ? l.familias : [])
      .map((f: any) => ({
        id: f?.idFamilia != null ? `#${f.idFamilia}` : '—',
        personas: Number(f?.personasBase ?? 0) || 0,
        grupos: gruposEtiquetas(f?.vulnerabilidades),
        score: Number(f?.scoreVulnerabilidad ?? 0) || 0,
        requerido: Number(f?.requerido ?? 0) || 0,
        asignado: Number(f?.asignadoTotal ?? f?.asignado ?? 0) || 0,
        faltante: Number(f?.faltante ?? 0) || 0,
        despachables: (Array.isArray(f?.articulosDespachablesHoy) ? f.articulosDespachablesHoy : [])
          .map((a: any) => ({ articulo: String(a?.articulo || '—'), cantidad: Number(a?.cantidad ?? 0) || 0, almacen: String(a?.almacen || '') }))
      }))
    familias.sort((a, b) => b.score - a.score || b.requerido - a.requerido || a.id.localeCompare(b.id))
    // Ojo: `totales_localidad.personas` es la población empadronada (no la afectada); el denominador honesto
    // es la suma de personas_base de las familias con necesidad.
    const personasLoc = familias.reduce((s: number, f) => s + f.personas, 0) || Number(t.personas ?? 0) || 0
    const filasLoc = detalleE2.value.filter((r: any) => (idLoc != null ? r?.idEdanLocalidad === idLoc : r?.localidad === nombre))
    const productos = mergeProductosE2(filasLoc.length ? filasLoc : (Array.isArray(l?.porArticulo) ? l.porArticulo : []))
    return { nombre, t, personasLoc, perfiles: consolidarPerfilesVulnerables([l]), familias, productos }
  })
)

function despachablesTexto(f: { despachables: { articulo: string; cantidad: number; almacen: string }[] }): string {
  if (!f.despachables.length) return 'Nada despachable hoy'
  return f.despachables.map((a) => `${a.articulo} ×${a.cantidad}${a.almacen ? ` (${a.almacen})` : ''}`).join(', ')
}

const filasReporteE2 = computed(() =>
  detalleE2.value
    .map((r: any) => ({
      localidad: String(r?.localidad || '—'),
      familia: r?.idFamilia != null ? `#${r.idFamilia}` : '—',
      personas: Number(r?.personasBase ?? 0) || 0,
      grupos: gruposEtiquetas(r?.perfilVulnerables),
      producto: String(r?.articulo || '—'),
      unidad: String(r?.unidad || '—'),
      requerido: Number(r?.requerido ?? 0) || 0,
      asignado: Number(r?.asignado ?? 0) || 0,
      faltante: Number(r?.faltante ?? 0) || 0,
      fuente: String(r?.fuente || '—'),
      estado: String(r?.estadoLinea || r?.recomendacion || '—')
    }))
    .sort((a, b) =>
      a.localidad.localeCompare(b.localidad) ||
      a.familia.localeCompare(b.familia, undefined, { numeric: true }) ||
      a.producto.localeCompare(b.producto)
    )
)

const reporteE2Copiado = ref(false)
let tCopiadoE2: ReturnType<typeof setTimeout> | null = null
function copiarReporteE2() {
  const head = ['Localidad', 'Familia', 'Personas', 'Grupos vulnerables', 'Producto', 'Unidad', 'Requerido', 'Asignable', 'Faltante', 'Fuente', 'Estado']
  const lines = filasReporteE2.value.map((r) =>
    [r.localidad, r.familia, r.personas, r.grupos.join('; ') || '—', r.producto, r.unidad, r.requerido, r.asignado, r.faltante, r.fuente, r.estado].join('\t')
  )
  const tsv = [head.join('\t'), ...lines].join('\n')
  const ok = () => {
    reporteE2Copiado.value = true
    if (tCopiadoE2) clearTimeout(tCopiadoE2)
    tCopiadoE2 = setTimeout(() => (reporteE2Copiado.value = false), 2500)
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(tsv).then(ok).catch(() => { errorGlobal.value = 'No se pudo copiar al portapapeles.' })
  } else {
    const ta = document.createElement('textarea')
    ta.value = tsv
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy'); ok() } catch { errorGlobal.value = 'No se pudo copiar al portapapeles.' }
    ta.remove()
  }
}

const localidadesE1 = computed(() => Array.isArray(resE1.value?.porLocalidad) ? resE1.value.porLocalidad : [])
const alertasE1 = computed(() => Array.isArray(resE1.value?.alertas) ? resE1.value.alertas : [])

/** Textos de ayuda de los KPIs: "requerido" es una suma de unidades heterogéneas. */
const KOPI_UNIDADES_TITLE =
  'Suma de las cantidades de todas las líneas de artículo del cálculo (kit × padrón). ' +
  'Mezcla unidades distintas (unidad, caja, kit, litros), por eso sirve para dimensionar la respuesta, no como magnitud física única.'
const TITULO_PESO = 'Peso total estimado = Σ (cantidad × peso unitario del catálogo). ' +
  'Sale "—" porque ningún artículo tiene registrado su peso unitario (kg). ' +
  'Se registra en: Configuración → Catálogos → Artículos de ayuda → campo "Peso unitario (kg)". Los kits no guardan peso.'
const TITULO_VOLUMEN = 'Volumen total estimado = Σ (cantidad × volumen unitario del catálogo). ' +
  'Hoy el catálogo de Artículos no permite registrar volumen unitario (el dato no existe en la API), por eso siempre sale "—". Los kits no guardan volumen.'

/** Valor de magnitud física: sin dato → "—" (y 0 sin peso unitario cargado también es "sin dato"). */
function magnitudOrDashes(v: any): string {
  if (v === null || v === undefined || v === '') return '—'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  return num === 0 ? '—' : n(num)
}

const pesoE1SinDato = computed(() => !(Number(resE1.value?.totales?.pesoKg ?? resE1.value?.totales?.pesoTotalKg) > 0))
const volumenE1SinDato = computed(() => !(Number(resE1.value?.totales?.volumenM3 ?? resE1.value?.totales?.volumenTotalM3) > 0))

function sharePct(v: any, total: number): string {
  const num = Number(v ?? 0)
  if (!Number.isFinite(num) || !total || total <= 0) return ''
  return `${Math.round((num / total) * 100)}%`
}

type FamiliaE1 = {
  id: string
  personas: number
  gruposCodigos: string[]
  grupos: string[]
  total: number
  score: number
  articulos: { articulo: string; cantidad: number }[]
}

/**
 * Detalle por familia que E1 devuelve en `porLocalidad[].familias`
 * (una fila = una familia empadronada con su kit calculado).
 * Se ordena por score de vulnerabilidad para que la tabla responda "por dónde empezar".
 */
function familiasDeLocalidad(l: any): FamiliaE1[] {
  const arr = Array.isArray(l?.familias) ? l.familias : []
  const lista: FamiliaE1[] = arr
    .map((f: any): FamiliaE1 => {
      const codigos = Array.isArray(f?.vulnerabilidades) ? f.vulnerabilidades.map((c: any) => codigoPerfil(c)).filter(Boolean) : []
      const ids = f?.idFamilia ?? f?.id_familia ?? null
      return {
        id: ids !== null && ids !== undefined ? `#${ids}` : '—',
        personas: Number(f?.personasBase ?? f?.personas_base ?? 0) || 0,
        gruposCodigos: codigos,
        grupos: ordenarCodigosPerfiles(codigos).map((c) => etiquetaPerfilVulnerable(c)),
        total: Number(f?.totalRequerido ?? f?.total_requerido ?? 0) || 0,
        score: Number(f?.scoreVulnerabilidad ?? f?.score_vulnerabilidad ?? 0) || 0,
        articulos: (Array.isArray(f?.articulos) ? f.articulos : [])
          .map((a: any) => ({ articulo: String(a?.articulo || '—'), cantidad: Number(a?.cantidad ?? a?.requerido ?? 0) || 0 }))
      }
    })
  return lista.sort((a, b) => b.score - a.score || b.total - a.total || a.id.localeCompare(b.id))
}

/** Unidad de medida declarada por el catálogo (via `porArticulo`), para completar lo que venga del detalle familiar. */
const unidadPorArticulo = computed(() => {
  const map = new Map<string, string>()
  for (const l of localidadesE1.value) {
    for (const a of (Array.isArray(l?.porArticulo) ? l.porArticulo : [])) {
      const nombre = String(a?.articulo ?? a?.nombre ?? '').trim()
      if (nombre && !map.has(nombre) && a?.unidad) map.set(nombre, String(a.unidad))
    }
  }
  return map
})

type ProductoLocalE1 = { articulo: string; unidad: string; cantidad: number; familias: number; grupos: string[] }

/**
 * Productos de una localidad con sus grupos vulnerables.
 * Fuente preferida: detalle por familia (une cantidad + familias + grupos reales).
 * Fallback: `porArticulo` (localidades sin detalle familiar en la respuesta).
 */
function productosDeLocalidad(l: any, familias: FamiliaE1[]): ProductoLocalE1[] {
  const map = new Map<string, { articulo: string; unidad: string; cantidad: number; familias: number; grupos: Set<string> }>()
  const ensure = (nombre: string) => {
    const prev = map.get(nombre) || { articulo: nombre, unidad: unidadPorArticulo.value.get(nombre) || '', cantidad: 0, familias: 0, grupos: new Set<string>() }
    map.set(nombre, prev)
    return prev
  }
  if (familias.length) {
    for (const f of familias) {
      for (const a of f.articulos) {
        const p = ensure(a.articulo)
        p.cantidad += a.cantidad
        p.familias += 1
        f.gruposCodigos.forEach((g) => p.grupos.add(g))
      }
    }
  } else {
    for (const a of (Array.isArray(l?.porArticulo) ? l.porArticulo : [])) {
      const nombre = String(a?.articulo ?? a?.nombre ?? '—')
      const p = ensure(nombre)
      p.cantidad += Number(a?.requerido ?? a?.cantidad ?? 0) || 0
      p.familias += Number(a?.familias ?? a?.nFamilias ?? 0) || 0
    }
  }
  for (const p of map.values()) {
    if (!p.unidad) p.unidad = unidadPorArticulo.value.get(p.articulo) || ''
  }
  return [...map.values()]
    .map((p) => ({ ...p, grupos: ordenarCodigosPerfiles([...p.grupos]).map((g) => etiquetaPerfilVulnerable(g)) }))
    .sort((a, b) => b.cantidad - a.cantidad || a.articulo.localeCompare(b.articulo))
}

/** Secciones por localidad (Bloque C): grupos, familias con su kit y subtotal de productos. */
const localidadesDetalle = computed(() =>
  localidadesE1.value.map((l: any) => {
    const familias = familiasDeLocalidad(l)
    const productos = productosDeLocalidad(l, familias)
    const base = {
      familias: Number(l?.totalesLocalidad?.familias ?? l?.familias ?? 0) || 0,
      personas: Number(l?.totalesLocalidad?.personas ?? l?.personas ?? 0) || 0
    }
    return {
      nombre: l?.localidad || 'Localidad sin nombre',
      base,
      perfiles: consolidarPerfilesVulnerables([l]),
      familias,
      productos,
      personasFamilias: familias.reduce((s: number, f: FamiliaE1) => s + f.personas, 0),
      unidadesRequeridas: productos.reduce((s: number, p: ProductoLocalE1) => s + p.cantidad, 0)
    }
  })
)

/** Total de productos del evento (Bloque B), con los grupos vulnerables que los requieren. */
const productosE1 = computed(() => {
  const map = new Map<string, { articulo: string; unidad: string; requerido: number; familias: number; grupos: Set<string>; pesoKg: number | null; volumenM3: number | null }>()
  const ensure = (nombre: string) => {
    const prev = map.get(nombre) || {
      articulo: nombre,
      unidad: unidadPorArticulo.value.get(nombre) || '',
      requerido: 0,
      familias: 0,
      grupos: new Set<string>(),
      pesoKg: null as number | null,
      volumenM3: null as number | null
    }
    map.set(nombre, prev)
    return prev
  }
  for (const loc of localidadesDetalle.value) {
    for (const p of loc.productos) {
      const prev = ensure(p.articulo)
      prev.requerido += p.cantidad
      prev.familias += p.familias
    }
  }
  // Peso/volumen: solo existen si el catálogo los trae en `porArticulo`.
  for (const l of localidadesE1.value) {
    for (const a of (Array.isArray(l?.porArticulo) ? l.porArticulo : [])) {
      const nombre = String(a?.articulo ?? a?.nombre ?? '').trim()
      if (!nombre) continue
      const prev = ensure(nombre)
      const pk = Number(a?.pesoKg ?? a?.pesoTotalKg ?? 0)
      const vk = Number(a?.volumenM3 ?? a?.volumenTotalM3 ?? 0)
      if (Number.isFinite(pk) && pk > 0) prev.pesoKg = (prev.pesoKg || 0) + pk
      if (Number.isFinite(vk) && vk > 0) prev.volumenM3 = (prev.volumenM3 || 0) + vk
    }
  }
  // Grupos: unión de los grupos de las familias que reciben cada producto (códigos).
  const gruposPorArticulo = new Map<string, Set<string>>()
  for (const l of localidadesE1.value) {
    for (const f of familiasDeLocalidad(l)) {
      for (const a of f.articulos) {
        const s = gruposPorArticulo.get(a.articulo) || new Set<string>()
        f.gruposCodigos.forEach((g) => s.add(g))
        gruposPorArticulo.set(a.articulo, s)
      }
    }
  }
  return [...map.values()]
    .map((p) => ({
      ...p,
      grupos: ordenarCodigosPerfiles([...(gruposPorArticulo.get(p.articulo) || [])]).map((g) => etiquetaPerfilVulnerable(g))
    }))
    .sort((a, b) => b.requerido - a.requerido || a.articulo.localeCompare(b.articulo))
})

/** Suma de cantidades por unidad de medida (Bloque A): lo único sumable con sentido. */
const unidadesE1 = computed(() => {
  const map = new Map<string, { unidad: string; cantidad: number; lineas: number }>()
  for (const l of localidadesE1.value) {
    for (const a of (Array.isArray(l?.porArticulo) ? l.porArticulo : [])) {
      const u = String(a?.unidad || 'sin unidad').trim() || 'sin unidad'
      const prev = map.get(u) || { unidad: u, cantidad: 0, lineas: 0 }
      prev.cantidad += Number(a?.requerido ?? a?.cantidad ?? 0) || 0
      prev.lineas += 1
      map.set(u, prev)
    }
  }
  return [...map.values()].sort((a, b) => b.cantidad - a.cantidad)
})

const totalUnidadesE1 = computed(() =>
  Number(resE1.value?.totales?.requerido ?? unidadesE1.value.reduce((s, u) => s + u.cantidad, 0)) || 0
)

function productosTexto(f: FamiliaE1): string {
  return f.articulos.map((a) => `${a.articulo} ×${a.cantidad}`).join(', ')
}

/** Listado plano para reportes (Bloque D): localidad × familia × producto. */
const filasReporteE1 = computed(() => {
  const filas: { localidad: string; familia: string; personas: number; grupos: string[]; producto: string; unidad: string; cantidad: number; pesoKg: string; volumenM3: string }[] = []
  for (const loc of localidadesDetalle.value) {
    if (loc.familias.length) {
      for (const f of loc.familias) {
        if (!f.articulos.length) {
          filas.push({ localidad: loc.nombre, familia: f.id, personas: f.personas, grupos: f.grupos, producto: 'Sin requerimiento calculado', unidad: '—', cantidad: 0, pesoKg: '—', volumenM3: '—' })
          continue
        }
        for (const a of f.articulos) {
          filas.push({ localidad: loc.nombre, familia: f.id, personas: f.personas, grupos: f.grupos, producto: a.articulo, unidad: unidadPorArticulo.value.get(a.articulo) || '—', cantidad: a.cantidad, pesoKg: '—', volumenM3: '—' })
        }
      }
    } else {
      for (const p of loc.productos) {
        filas.push({ localidad: loc.nombre, familia: '—', personas: loc.base.personas, grupos: p.grupos, producto: p.articulo, unidad: p.unidad || '—', cantidad: p.cantidad, pesoKg: '—', volumenM3: '—' })
      }
    }
  }
  return filas
})

const reporteCopiado = ref(false)
let tCopiado: ReturnType<typeof setTimeout> | null = null
function copiarReporteE1() {
  const head = ['Localidad', 'Familia', 'Personas', 'Grupos vulnerables', 'Producto', 'Unidad', 'Cantidad', 'Peso (kg)', 'Volumen (m3)']
  const lines = filasReporteE1.value.map((r) =>
    [r.localidad, r.familia, r.personas, r.grupos.join('; ') || '—', r.producto, r.unidad, r.cantidad, r.pesoKg, r.volumenM3].join('\t')
  )
  const tsv = [head.join('\t'), ...lines].join('\n')
  const ok = () => {
    reporteCopiado.value = true
    if (tCopiado) clearTimeout(tCopiado)
    tCopiado = setTimeout(() => (reporteCopiado.value = false), 2500)
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(tsv).then(ok).catch(() => { errorGlobal.value = 'No se pudo copiar al portapapeles.' })
  } else {
    const ta = document.createElement('textarea')
    ta.value = tsv
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy'); ok() } catch { errorGlobal.value = 'No se pudo copiar al portapapeles.' }
    ta.remove()
  }
}

const kitsE1 = computed(() => {
  const r = resE1.value
  if (!r || typeof r !== 'object') return [] as any[]
  const direct = r.kit || r.kitUsado || r.kitAplicado || r.kitSeleccionado || r.configuracionKit
  const raw = Array.isArray(r.kits) ? r.kits
    : (Array.isArray(r.kitsUsados) ? r.kitsUsados
      : (Array.isArray(r.kitsAplicados) ? r.kitsAplicados
        : (direct ? [direct] : [])))
  const out = raw.map((k: any) => {
    if (!k) return null
    if (typeof k === 'string' || typeof k === 'number') return { codigo: String(k), nombre: '', alcance: '', territorio: '' }
    return {
      codigo: k.codigo || k.codigoKit || k.cod || '',
      nombre: k.nombre || k.nombreKit || k.kit || '',
      alcance: k.alcance || k.nivel || '',
      territorio: k.territorio || k.nombreTerritorio || k.municipio || k.departamento || k.zona || ''
    }
  }).filter((k: any) => k && (k.codigo || k.nombre || k.alcance || k.territorio))

  if (!out.length) {
    const codigo = r.codigoKit || r.kitCodigo || ''
    const nombre = r.nombreKit || r.kitNombre || ''
    const alcance = r.alcanceKit || ''
    if (codigo || nombre) out.push({ codigo, nombre, alcance, territorio: '' })
  }

  // fallback: recoger desde localidades/artículos si el reporte lo trae por fila
  if (!out.length) {
    const seen = new Set<string>()
    for (const l of localidadesE1.value) {
      const candidates = [l?.kit, ...(Array.isArray(l?.kits) ? l.kits : [])]
      for (const k of candidates) {
        if (!k || typeof k !== 'object') continue
        const item = { codigo: k.codigo || k.codigoKit || '', nombre: k.nombre || k.nombreKit || '', alcance: k.alcance || '', territorio: k.territorio || '' }
        const key = `${item.codigo}|${item.nombre}|${item.alcance}`
        if ((item.codigo || item.nombre) && !seen.has(key)) { seen.add(key); out.push(item) }
      }
    }
  }
  return out
})

function etiquetaKit(k: any): string {
  const code = k?.codigo ? String(k.codigo) : ''
  const name = k?.nombre ? String(k.nombre) : ''
  const base = code && name ? `${code} — ${name}` : (name || code || 'Kit')
  const extra = [k?.alcance, k?.territorio].filter(Boolean).join(' · ')
  return extra ? `${base} (${extra})` : base
}

function basePayload() {
  const p: Record<string, any> = {}
  if (props.idSolicitud) p.idSolicitud = props.idSolicitud
  if (props.idEventoRida) p.idEventoRida = props.idEventoRida
  return p
}

async function cargarReporteNecesidades() {
  errorE1.value = ''
  cargandoE1.value = true
  try {
    if (!props.idEventoRida) throw new Error('No se encontró el evento RIDA.')
    resE1.value = await ayudaHumanitariaService.reporteQueSeNecesita(props.idEventoRida, {})
  } catch (e: any) {
    errorE1.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar el reporte de necesidades.'
  } finally {
    cargandoE1.value = false
  }
}

async function previsualizarAsignacion() {
  errorE2.value = ''
  cargandoE2.value = true
  try {
    const payload: Record<string, any> = {
      ...basePayload(),
      soloPendientes: e2.value.soloPendientes,
      prioridadMax: e2.value.prioridadMax
    }
    if (e2.value.nivelAlmacen) payload.nivelAlmacen = e2.value.nivelAlmacen
    resE2.value = await ayudaHumanitariaService.previewAsignacion(props.idSolicitud, payload)
  } catch (e: any) {
    errorE2.value = e?.response?.data?.detail || e?.message || 'No se pudo previsualizar la asignación.'
  } finally {
    cargandoE2.value = false
  }
}

let tE2: any = null
watch(() => [e2.value.nivelAlmacen, e2.value.prioridadMax, e2.value.soloPendientes], () => {
  if (tab.value !== 'e2' || !resE2.value) return
  clearTimeout(tE2)
  tE2 = setTimeout(() => { void previsualizarAsignacion() }, 250)
})
</script>

<style scoped>
.asig-card { background:#fff; border:1px solid #e5e7eb; border-radius:16px; padding:16px; display:flex; flex-direction:column; gap:14px; }
.asig-head { display:flex; justify-content:space-between; gap:12px; align-items:flex-start; flex-wrap:wrap; }
.asig-title { margin:0; font-size:16px; font-weight:800; color:#111827; }
.asig-sub { margin:4px 0 0; font-size:12.5px; color:#6b7280; max-width:900px; line-height:1.5; }
.asig-tabs { display:flex; gap:8px; flex-wrap:wrap; }
.asig-tab { border:1px solid #d1d5db; background:#fff; color:#374151; border-radius:999px; padding:7px 14px; font-size:12px; font-weight:700; cursor:pointer; }
.asig-tab.active { background:#eff6ff; border-color:#93c5fd; color:#1d4ed8; }
.asig-panel { display:flex; flex-direction:column; gap:12px; }
.asig-row { display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap; }
.asig-field { display:flex; flex-direction:column; gap:4px; }
.asig-field label { font-size:11px; font-weight:700; color:#4b5563; }
.asig-field--check { padding-bottom:8px; }
.asig-field--check label { display:flex; gap:8px; align-items:center; font-size:12px; font-weight:600; }
.asig-field--inline { min-width: 170px; }
.asig-input { min-width:180px; border:1px solid #d1d5db; border-radius:8px; padding:8px 10px; font-size:12px; background:#fff; }
.asig-input--sm { min-width: 150px; }
.asig-spacer { flex:1; }
.asig-divider { width:1px; align-self:stretch; background:#e5e7eb; margin:0 4px; }

/* Grupos vulnerables como chips + cifras con porcentaje */
.asig-perfil-celdas { display:flex; flex-wrap:wrap; gap:4px; }
.asig-perfil-mini {
  display:inline-block; font-size:10.5px; font-weight:600; color:#475569;
  background:#f1f5f9; border:1px solid #e2e8f0; border-radius:999px; padding:1px 7px;
}
.asig-perfil-nota { margin:8px 0 0; font-size:11.5px; color:#6b7280; line-height:1.5; }
.asig-cifra { font-weight:700; color:#111827; }
.asig-cifra-pct { display:block; font-size:10px; color:#9ca3af; }
.asig-sin-grupos { font-size:11px; color:#9ca3af; font-style:italic; }
.asig-sin-req td { color:#9ca3af; }
.asig-sin-req .det-strong { color:#9ca3af; }

/* Secciones por localidad (Bloque C) */
.asig-loc { border-left:3px solid #c81e45; }
.asig-loc-meta { display:block; margin-top:2px; font-size:11.5px; font-weight:600; color:#6b7280; text-transform:none; letter-spacing:0; }
.asig-sub-titulo { margin:12px 0 6px; font-size:12px; font-weight:800; color:#374151; }
.asig-bloque-head { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px; }

.asig-hint { margin:0; font-size:12px; color:#6b7280; }
.asig-error { margin:0; font-size:12px; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca; padding:8px 10px; border-radius:8px; }
.asig-ok { margin:0; font-size:12px; color:#166534; background:#ecfdf5; border:1px solid #bbf7d0; padding:8px 10px; border-radius:8px; }
.asig-kit-box { background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:12px 14px; }
.asig-kit-box--soft { background:#f8fafc; border-color:#e2e8f0; }
.asig-kit-box-head { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
.asig-kit-label { font-size:12px; font-weight:800; color:#1e3a8a; text-transform:uppercase; letter-spacing:.03em; }
.asig-kit-badge { display:inline-flex; align-items:center; padding:3px 10px; border-radius:999px; background:#dbeafe; color:#1d4ed8; font-size:11px; font-weight:700; }
.asig-kit-list { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.asig-kit-item { display:inline-flex; align-items:center; padding:7px 10px; border-radius:8px; background:#fff; border:1px solid #bfdbfe; color:#1e40af; font-size:12px; font-weight:600; }
.asig-kit-empty { margin:8px 0 0; font-size:12px; color:#475569; line-height:1.5; }

.asig-kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:10px; }
.asig-kpi { background:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:4px; }
.asig-kpi span { font-size:11px; color:#6b7280; font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
.asig-kpi strong { font-size:18px; color:#111827; }
.asig-kpi small { font-size:10.5px; color:#9ca3af; }
.asig-kpi-aviso { color:#b45309; font-weight:600; }
.asig-unidad { font-size:10.5px; color:#9ca3af; font-weight:600; }
.asig-kpi.ok strong { color:#166534; }
.asig-kpi.bad strong { color:#b91c1c; }
.asig-bloque { border:1px solid #e5e7eb; border-radius:12px; padding:12px; background:#fff; }
.asig-bloque-titulo { margin:0 0 10px; font-size:13px; font-weight:800; color:#1f2937; }
.asig-alertas { display:flex; flex-direction:column; gap:8px; }
.asig-alerta { background:#fffbeb; border:1px solid #fde68a; color:#92400e; padding:8px 10px; border-radius:8px; font-size:12px; }
.asig-faltante { color:#b91c1c; font-weight:700; }
.asig-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; }

.det-table tfoot td { border-top:2px solid #e5e7eb; background:#fbfcfe; }
.det-table small { font-weight:600; color:#9ca3af; text-transform:none; letter-spacing:0; }

/* reuse existing det-* styles context */
.det-chip { display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:800; }
.det-chip.ok { background:#ecfdf5; color:#166534; border:1px solid #bbf7d0; }
.det-chip.warn { background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; }
.det-btn { display:inline-flex; align-items:center; gap:8px; }
.det-scroll { overflow:auto; }
.det-table { width:100%; border-collapse:collapse; font-size:12px; }
.det-table th, .det-table td { padding:8px 10px; border-bottom:1px solid #eef2f7; text-align:left; vertical-align:top; }
.det-table th { font-size:11px; color:#6b7280; text-transform:uppercase; letter-spacing:.03em; background:#f9fafb; }
.det-table .num { text-align:right; white-space:nowrap; }
.det-strong { font-weight:700; color:#111827; }
.det-vacio { margin:0; color:#6b7280; font-size:13px; padding:10px 0; }
.btn { border:none; border-radius:8px; padding:8px 14px; font-size:12px; font-weight:700; cursor:pointer; }
.btn-primary { background:#2563eb; color:#fff; }
.btn-secondary { background:#fff; color:#374151; border:1px solid #d1d5db; }
.btn:disabled { opacity:.6; cursor:not-allowed; }
.loading-spinner { border:2px solid rgba(0,0,0,.1); border-top-color:currentColor; border-radius:50%; width:14px; height:14px; animation:spin .8s linear infinite; display:inline-block; }
@keyframes spin { to { transform:rotate(360deg); } }
</style>
