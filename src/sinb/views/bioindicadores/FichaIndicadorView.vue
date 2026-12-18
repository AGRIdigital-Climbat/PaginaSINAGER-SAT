<template>
  <div class="sinb-ficha-indicador" :style="estiloGrupo">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">{{ tituloPagina }}</h1>
        <p class="sinb-page-sub">Ficha técnica, distribución geográfica y galería de fotos del indicador.</p>
      </div>
      <div class="sinb-page-actions">
        <button type="button" class="manual-btn" style="--manual-accent:#15803D" @click="mostrarManual = true" title="Ver manual de la ficha del indicador">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <span v-if="grupoNombre !== '—'" class="ficha-grupo-badge">{{ grupoNombre }}</span>
        <span
          v-if="estado !== '—'"
          :class="estado === 'ACTIVO' ? 'ficha-estado-badge' : 'sinb-badge sinb-badge-outline'"
        >{{ etiquetaEstado }}</span>
        <router-link :to="enlaceGaleria" class="btn btn-ghost btn-sm">Ver en galería</router-link>
        <router-link v-if="escritura" :to="{ path: '/sinb/catalogos', query: { recurso: 'indicador' } }" class="btn btn-ghost btn-sm">✎ Editar en catálogos</router-link>
      </div>
    </div>

    <div v-if="!id" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="empty-state-title">No se pudo resolver el indicador</p>
      <p class="empty-state-text">La dirección no incluye un identificador válido. Vuelva a la lista y seleccione un indicador.</p>
      <router-link to="/sinb/bioindicadores/indicadores" class="btn btn-primary btn-sm" style="margin-top:10px">Ir al listado</router-link>
    </div>

    <template v-else>
      <div v-if="error" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudo cargar la ficha del indicador</p>
        <p class="empty-state-text">{{ error }}</p>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px">
          <button type="button" class="btn btn-primary btn-sm" @click="recargarTodo">Reintentar</button>
          <router-link to="/sinb/bioindicadores/indicadores" class="btn btn-ghost btn-sm">Volver al listado</router-link>
        </div>
      </div>

      <!-- KPIs -->
      <div class="sinb-kpi-grid">
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
          <div><div class="sinb-kpi-value">{{ fotos.length }}</div><div class="sinb-kpi-label">Fotos en galería</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg></div>
          <div><div class="sinb-kpi-value">{{ personasQueSubieron }}</div><div class="sinb-kpi-label">Personas que subieron</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          <div><div class="sinb-kpi-value" style="font-size:17px">{{ ultimaFecha }}</div><div class="sinb-kpi-label">Última fecha de carga</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></div>
          <div><div class="sinb-kpi-value">{{ reportesInd.length }}</div><div class="sinb-kpi-label">Reportes que lo mencionan</div></div>
        </div>
      </div>

      <!-- Ficha técnica completa -->
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Ficha técnica</span>
          <span class="sinb-badge sinb-badge-outline">
            {{ consentimiento ? '🔒 Requiere consentimiento' : 'Sin consentimiento requerido' }}
          </span>
        </div>
        <div class="ficha-campos">
          <div><p class="sinb-field-label">Código</p><p class="sinb-field-value ficha-codigo">{{ codigo }}</p></div>
          <div><p class="sinb-field-label">Nombre científico</p><p class="sinb-field-value"><i>{{ nombreCientifico }}</i></p></div>
          <div><p class="sinb-field-label">Nombre común</p><p class="sinb-field-value">{{ nombreComun }}</p></div>
          <div><p class="sinb-field-label">Grupo biocultural</p><p class="sinb-field-value">{{ grupoNombre }}</p></div>
          <div><p class="sinb-field-label">Estado</p><p class="sinb-field-value">{{ etiquetaEstado }}</p></div>
          <div><p class="sinb-field-label">Identificador</p><p class="sinb-field-value ficha-id">{{ id }}</p></div>
        </div>
        <div class="ficha-desc-bloque">
          <p class="sinb-field-label">Descripción</p>
          <p v-if="descripcion !== '—'" class="ficha-desc">{{ descripcion }}</p>
          <p v-else class="ficha-desc ficha-desc-vacia">
            Sin descripción registrada.
            <router-link v-if="escritura" :to="{ path: '/sinb/catalogos', query: { recurso: 'indicador' } }">Agrérela en Catálogos › Indicador natural →</router-link>
          </p>
        </div>
      </div>

      <!-- Mapa + galería -->
      <div class="ficha-media">
        <!-- Distribución geográfica -->
        <section class="sinb-chart-card ficha-col">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Distribución geográfica</span>
            <span class="ficha-grupo-badge">{{ capaIndicadorTexto }}</span>
          </div>
          <div class="ficha-mapa-caja">
            <div ref="mapaEl" class="ficha-mapa" />
            <div v-if="cargandoMapa" class="ficha-mapa-overlay">Cargando mapa base SIN-B…</div>
            <div v-else-if="mapaError" class="ficha-mapa-overlay ficha-mapa-error">{{ mapaError }}</div>
          </div>
          <div class="ficha-leyenda">
            <span class="ley-item"><i class="ley-cuadro" style="background:var(--b2, #818CF8);border-color:var(--b1, #4F46E5);border-radius:50%" /> Reportes que mencionan el indicador</span>
            <span class="ley-item ley-aviso">◌ Distribución del indicador: {{ leyendaIndicador }}</span>
          </div>
        </section>

        <!-- Galería de fotos -->
        <section class="sinb-chart-card ficha-col">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Galería de fotos</span>
            <div class="sinb-chart-tools">
              <span class="sinb-badge sinb-badge-outline">{{ fotos.length }} foto{{ fotos.length === 1 ? '' : 's' }}</span>
              <button type="button" class="btn btn-primary btn-sm" :disabled="cargandoFotos" @click="abrirSubir">＋ Subir foto</button>
            </div>
          </div>

          <div v-if="cargandoFotos && !fotos.length" class="empty-state">
            <p class="empty-state-text">Cargando fotos…</p>
          </div>

          <div v-else-if="fotosGrid.lista.length" ref="galEl" class="fotos-grid">
            <article v-for="f in fotosGrid.lista" :key="String(f.id)" class="foto-card">
              <div class="foto-media" role="button" tabindex="0" title="Ver en pantalla completa" @click="abrirFs(f)" @keyup.enter="abrirFs(f)">
                <img
                  v-if="srcFoto(f) && !f._sinImagen"
                  :src="srcFoto(f)"
                  :alt="t(f.descripcion, 'Foto del indicador')"
                  loading="lazy"
                  @error="f._sinImagen = true"
                />
                <div v-else class="foto-fallback">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                </div>
                <button
                  v-if="esDuenio(f)"
                  type="button"
                  class="foto-borrar foto-editar"
                  title="Editar la descripción (solo quien la subió)"
                  @click.stop="pedirEditar(f)"
                >
                  ✎
                </button>
                <button
                  v-if="esDuenio(f)"
                  type="button"
                  class="foto-borrar"
                  title="Eliminar esta foto (solo el dueño)"
                  @click.stop="pedirBorrar(f)"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
              <div class="foto-cuerpo">
                <p class="foto-desc">{{ t(f.descripcion, 'Sin descripción') }}</p>
                <div class="foto-pie">
                  <span>{{ fechaCorta(f) }}</span>
                  <span class="foto-formato">{{ formatoFoto(f) }}</span>
                </div>
                <p class="foto-quien">Subida por {{ nombreDe(f.usuario) || '—' }}</p>
              </div>
            </article>

            <article
              v-if="fotosGrid.extra > 0"
              class="foto-card foto-mas"
              role="button"
              tabindex="0"
              title="Ver todas las fotos en pantalla completa"
              @click="fotosGrid.primera && abrirFs(fotosGrid.primera)"
              @keyup.enter="fotosGrid.primera && abrirFs(fotosGrid.primera)"
            >
              <b>+{{ fotosGrid.extra }}</b>
              <span>fotos más</span>
              <i>Abrir visor →</i>
            </article>
          </div>

          <div v-else class="empty-state">
            <p class="empty-state-title">Sin fotos todavía</p>
            <p class="empty-state-text">Este indicador aún no tiene fotografías. Suba la primera con el botón «＋ Subir foto».</p>
          </div>
        </section>
      </div>

      <!-- Línea de tiempo del indicador natural -->
      <section class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Línea de tiempo del indicador</span>
          <span class="tl-resumen">
            <span class="tl-badge">{{ carsDel.length }} caract.</span>
            <span class="tl-badge">{{ comprDel.length }} compr.</span>
            <span class="tl-badge">{{ sigsDel.length }} signif.</span>
          </span>
        </div>

        <div class="tl-filtros">
          <button type="button" class="tl-filtro" :class="{ on: filtroTl === 'todo' }" @click="filtroTl = 'todo'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            Todos · {{ eventosTodosTl.length }}
          </button>
          <button type="button" class="tl-filtro" :class="{ on: filtroTl === 'foto' }" @click="filtroTl = 'foto'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6"/></svg>
            Fotos · {{ tlCounts.fotos }}
          </button>
          <button type="button" class="tl-filtro" :class="{ on: filtroTl === 'reporte' }" @click="filtroTl = 'reporte'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 10-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>
            Reportes · {{ tlCounts.reportes }}
          </button>
          <button type="button" class="tl-filtro" :class="{ on: filtroTl === 'catalogo' }" @click="filtroTl = 'catalogo'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v18H6a2 2 0 01-2-2z"/><path d="M9 7h7M9 11h7"/></svg>
            Catálogo · {{ tlCounts.catalogo }}
          </button>
        </div>

        <div v-if="!eventosTl.length && (cargandoCadena || cargandoReportes || cargandoFotos)" class="empty-state">
          <p class="empty-state-text">Cargando la línea de tiempo…</p>
        </div>

        <ol v-else-if="eventosTl.length" class="tl-lista">
          <li v-for="ev in eventosTl" :key="ev.id" class="tl-evento">
            <span class="tl-punto" :style="{ background: ev.color }"></span>
            <article class="tl-tarjeta">
              <header class="tl-cab">
                <span class="tl-fecha">{{ fechaLarga(ev.ts) }}<em v-if="ev.hora"> · {{ ev.hora }}</em></span>
                <span class="tl-tipo" :style="{ color: ev.color, background: ev.fondo, borderColor: ev.color }">{{ ev.etiqueta }}</span>
              </header>
              <p class="tl-titulo">{{ ev.titulo }}</p>
              <p v-if="ev.meta" class="tl-meta">{{ ev.meta }}</p>

              <div
                v-if="ev.tipo === 'foto' && ev.foto"
                class="tl-foto"
                role="button"
                tabindex="0"
                title="Abrir en pantalla completa"
                @click="abrirFs(ev.foto!)"
                @keyup.enter="abrirFs(ev.foto!)"
              >
                <img
                  v-if="srcFoto(ev.foto) && !ev.foto._sinImagen"
                  :src="srcFoto(ev.foto)"
                  alt="Miniatura de la foto"
                  @error="ev.foto && (ev.foto._sinImagen = true)"
                />
                <span v-else class="tl-foto-alt">🖼</span>
                <span class="tl-foto-txt">Ver en pantalla completa →</span>
              </div>

              <button
                v-if="ev.tipo === 'reporte' && ev.reporte"
                type="button"
                class="btn btn-ghost btn-sm tl-ver"
                @click="detalle = ev.reporte"
              >
                Ver reporte →
              </button>
            </article>
          </li>
        </ol>

        <div v-else class="empty-state">
          <p class="empty-state-title">Sin eventos en la línea de tiempo</p>
          <p class="empty-state-text">Todavía no hay fotos, reportes ni registros de catálogo para este indicador.</p>
          <router-link v-if="escritura" :to="{ path: '/sinb/catalogos', query: { recurso: 'caracteristica' } }" class="btn btn-primary btn-sm" style="margin-top:10px">Añadir características →</router-link>
        </div>
      </section>
    </template>

    <!-- Modal: subir foto -->
    <Teleport to="body">
      <Transition name="sub-fade">
        <div v-if="modalSubir" class="sub-overlay" @click.self="cerrarSubir">
          <div class="sub-modal" role="dialog" :aria-label="'Subir foto a ' + titulo" :style="estiloGrupo">
            <h2 class="sub-titulo">Subir foto a «{{ titulo }}»</h2>

            <label class="sub-campo">
              <span class="sub-label">Imagen <b>*</b></span>
              <input type="file" :accept="FOTO_ACCEPT" class="sub-input" @change="onArchivo" />
            </label>

            <div v-if="previewUrl" class="sub-preview">
              <img :src="previewUrl" alt="Vista previa" />
            </div>

            <label class="sub-campo">
              <span class="sub-label">Descripción <b>*</b></span>
                <textarea
                  v-model="descripcionSubir"
                  class="sub-textarea"
                  rows="3"
                  maxlength="500"
                  placeholder="¿Qué muestra la foto? (obligatorio, máx. 500 caracteres)"
                />
            </label>

            <p class="sub-ayuda">Formatos JPG, PNG, WEBP, GIF, BMP, TIFF o HEIC · máximo 10 MB.</p>
            <p v-if="errorSubida" class="sub-error">{{ errorSubida }}</p>

            <div class="sub-acciones">
              <button type="button" class="btn btn-ghost btn-sm" :disabled="subiendo" @click="cerrarSubir">Cancelar</button>
              <button type="button" class="btn btn-primary btn-sm" :disabled="subiendo || !archivo" @click="subirFoto">
                {{ subiendo ? 'Subiendo…' : 'Subir foto' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Visor a pantalla completa (zoom + siguiente/anterior) -->
    <Teleport to="body">
      <Transition name="fs-fade">
        <div
          v-if="fs && fsFoto"
          class="fs-overlay"
          @click.self="cerrarFs"
          @wheel.prevent="onRueda"
          @mousedown="empezarArrastre"
        >
          <button type="button" class="fs-cerrar" aria-label="Cerrar visor" @click="cerrarFs">✕</button>
          <span class="fs-contador">{{ fsIdx + 1 }}/{{ fotos.length }}</span>

          <button type="button" class="fs-nav fs-ant" aria-label="Foto anterior" :disabled="fotos.length < 2" @click.stop="irFs(-1)">‹</button>

          <div class="fs-media" :class="{ 'fs-zoomed': fsZoom > 1 }" @dblclick.stop="zoomDoble">
            <img
              v-if="srcFoto(fsFoto) && !fsFoto._sinImagen"
              :src="srcFoto(fsFoto)"
              :alt="t(fsFoto.descripcion, 'Foto del indicador')"
              :style="{ transform: `translate(${fsX}px, ${fsY}px) scale(${fsZoom})` }"
              draggable="false"
              @error="fsFoto._sinImagen = true"
            />
            <div v-else class="fs-fallback">Sin vista previa disponible</div>
          </div>

          <button type="button" class="fs-nav fs-sig" aria-label="Foto siguiente" :disabled="fotos.length < 2" @click.stop="irFs(1)">›</button>

          <div class="fs-zoom-ctrls">
            <button type="button" aria-label="Alejar" title="Alejar (−)" @click.stop="zoomFs(1 / 1.25)">−</button>
            <span class="fs-zoom-nivel">{{ Math.round(fsZoom * 100) }}%</span>
            <button type="button" aria-label="Acercar" title="Acercar (+)" @click.stop="zoomFs(1.25)">＋</button>
            <button type="button" aria-label="Restablecer zoom" title="Restablecer (0)" @click.stop="resetZoom">⟳</button>
          </div>

          <div class="fs-info">
            <div class="fs-info-txt">
              <p class="fs-desc">{{ t(fsFoto.descripcion, 'Sin descripción') }}</p>
              <p class="fs-meta">
                Subida por {{ nombreDe(fsFoto.usuario) || '—' }} · {{ fechaCorta(fsFoto) }} · {{ formatoFoto(fsFoto) }}
                <span class="fs-pista">← → navegar · rueda/+ − zoom · Esc cerrar</span>
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal: editar descripción de la foto (sólo el autor) -->
    <Teleport to="body">
      <Transition name="sub-fade">
        <div v-if="modalEdit" class="sub-overlay" @click.self="cerrarEdit">
          <div class="sub-modal" role="dialog" aria-label="Editar descripción de la foto" :style="estiloGrupo">
            <h2 class="sub-titulo">Editar descripción de la foto</h2>

            <div v-if="fotoEdit && srcFoto(fotoEdit)" class="sub-preview">
              <img :src="srcFoto(fotoEdit)" alt="Foto a editar" />
            </div>

            <label class="sub-campo">
              <span class="sub-label">Descripción <b>*</b></span>
              <textarea
                v-model="descEdit"
                class="sub-textarea"
                rows="3"
                maxlength="500"
                placeholder="¿Qué muestra la foto? (obligatorio, máx. 500 caracteres)"
              />
            </label>

            <p class="sub-ayuda">Sólo quien subió la foto puede editarla. Máximo 500 caracteres.</p>
            <p v-if="errorEdit" class="sub-error">{{ errorEdit }}</p>

            <div class="sub-acciones">
              <button type="button" class="btn btn-ghost btn-sm" :disabled="editando" @click="cerrarEdit">Cancelar</button>
              <button type="button" class="btn btn-primary btn-sm" :disabled="editando || !descEdit.trim()" @click="guardarEdit">
                {{ editando ? 'Guardando…' : 'Guardar cambios' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Detalle del pronóstico de largo plazo (desde "Ver reporte" del mapa) -->
    <SinbDetalleModal
      :visible="!!detalle"
      tipo="estacional"
      :item="detalle"
      :b1="pal.b1"
      :b2="pal.b2"
      @close="detalle = null"
    />

    <!-- Modal: eliminar foto -->
    <SinbConfirmModal
      :visible="modalBorrar"
      etiqueta="foto"
      :nombre="fotoSel ? t(fotoSel.descripcion, '') : ''"
      :cargando="borrando"
      :texto="'La foto se <strong>elimina físicamente</strong> del servidor junto con su descripción; solo puede hacerlo quien la subió.'"
      :alerta="'⚠ Esta acción es <strong>irreversible</strong>: la foto no se puede recuperar desde la pantalla.'"
      @cancelar="modalBorrar = false"
      @confirmar="borrarFoto"
    />
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT / SIN-B"
      :perfil="manualPerfil"
      badge="Ficha indicador"
      portada-sub="Guía de la ficha técnica del indicador natural"
      accent="#15803D"
      anchor-id="manual-sinb-ficha-indicador"
      titulo="Manual de ficha del indicador"
      titulo-line1="Manual de"
      titulo-line2="Ficha del indicador"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import {
  fotosIndicador, subirFotoIndicador, editarFotoIndicador, eliminarFotoIndicador,
  validarFoto, formatoFoto, limpiarCacheFotos, FOTO_ACCEPT,
  type FotoIndicador
} from '../../api/galeria'
import { indicadoresNaturales, listarTodoCatalogo } from '../../api/catalogos'
import { comunidadesGeoJson } from '../../api/mapas'
import { listarTodosEstacionalesCacheado } from '../../api/pronosticos'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { puedeEscribir } from '../../utils/roles'
import { palParaNombre } from '../../utils/paletaGrupo'
import SinbConfirmModal from '../../components/modales/SinbConfirmModal.vue'
import SinbDetalleModal from '../../components/modales/SinbDetalleModal.vue'
import ManualModal from '../../../components/rida/ManualModal.vue'
import { manualSinbFichaIndicadorPages } from '../../../utils/manualSinb'

/* ═══ Ficha completa del indicador natural (`props: true`
   → /sinb/bioindicadores/indicador/:id).
     · Ficha técnica  ← GET /sinb/indicador-natural/{id} (grupo anidado).
     · Fotos          ← GET/POST/DELETE /sinb/indicador-natural/{id}/fotos.
     · Mapa base      ← GET /sinb/mapa/{municipios,comunidades}/geojson + capa
                        del indicador (lista para reportes con ubicación).
     · Cadena         ← catálogos /sinb/{caracteristica,comportamiento,significado}
                        filtrados en cliente por id_indicador_natural. ═══ */

const props = defineProps<{ id?: string }>()
const route = useRoute()
const auth = useSinbAuthStore()
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.nombre || auth.rol || 'Usuario SIN-B')
const manualPaginas = manualSinbFichaIndicadorPages

const id = computed(() => String(props.id ?? route.params.id ?? ''))
const escritura = computed(() => puedeEscribir(auth.idRol))

const cargando = ref(false)
const error = ref('')

/* ─── Datos del indicador ─── */
const info = ref<any>(null)

const codigo = computed(() => t(info.value?.codigo))
const nombreCientifico = computed(() => t(info.value?.nombre_cientifico))
const nombreComun = computed(() => t(info.value?.nombre_comun))
const grupoNombre = computed(() => t(info.value?.grupo?.nombre ?? info.value?.grupo_nombre))
/** Paleta del grupo del indicador: colorea badges, KPIs, mapa, botones y cadena. */
const pal = computed(() => palParaNombre(grupoNombre.value))
const estiloGrupo = computed(() => ({
  '--b1': pal.value.b1,
  '--b2': pal.value.b2,
  '--fondo': pal.value.fondo,
  '--borde': pal.value.borde
}))
const descripcion = computed(() => t(info.value?.descripcion))
const estado = computed(() => t(info.value?.estado, ''))
const etiquetaEstado = computed(() => {
  const mapa: Record<string, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo', ELIMINADO: 'Eliminado' }
  return mapa[String(estado.value).toUpperCase()] || t(estado.value)
})
const consentimiento = computed(
  () => info.value?.requiere_consentimiento === true || info.value?.requiere_consentimiento === 1 || info.value?.requiere_consentimiento === 'true'
)
const titulo = computed(() => {
  if (nombreComun.value !== '—') return nombreComun.value
  if (nombreCientifico.value !== '—') return nombreCientifico.value
  return codigo.value !== '—' ? `${codigo.value} · Indicador natural` : 'Ficha de indicador'
})
/** Título de página con prefijo "Indicador natural: …"
    (los fallbacks ya son descriptivos y no se duplican). */
const tituloPagina = computed(() => {
  const t0 = titulo.value
  if (t0 === 'Ficha de indicador' || t0 === `${codigo.value} · Indicador natural`) return t0
  return `Indicador natural: ${t0}`
})

const enlaceGaleria = computed(() => `/sinb/bioindicadores/galeria?indicador=${encodeURIComponent(id.value)}`)

/* ─── Fotos ─── */
const fotos = ref<(FotoIndicador & { _sinImagen?: boolean })[]>([])
const cargandoFotos = ref(false)

/* Capacidad de la grilla: la tarjeta de la galería se estira a la altura del
   mapa (align-items: stretch); se mide el contenedor y sólo se renderizan las
   fotos que caben, con un último ítem «+N fotos» en vez de desbordar. */
const GAL_FILA_H = 194
const GAL_COL_MIN = 150
const GAL_HUECO = 12

const galEl = ref<HTMLElement | null>(null)
const galCols = ref(2)
const galFilas = ref(2)
let galRO: ResizeObserver | null = null

function medirGal() {
  const el = galEl.value
  if (!el) return
  galCols.value = Math.max(1, Math.floor((el.clientWidth + GAL_HUECO) / (GAL_COL_MIN + GAL_HUECO)))
  galFilas.value = Math.max(1, Math.floor((el.clientHeight + GAL_HUECO) / (GAL_FILA_H + GAL_HUECO)))
}

watch(galEl, (el) => {
  galRO?.disconnect()
  galRO = null
  if (el) {
    medirGal()
    if (typeof ResizeObserver !== 'undefined') {
      galRO = new ResizeObserver(() => medirGal())
      galRO.observe(el)
    }
  }
})

const galCap = computed(() => galCols.value * galFilas.value)

const fotosGrid = computed(() => {
  const arr = fotos.value
  const cap = galCap.value
  if (arr.length <= cap) return { lista: arr, extra: 0, primera: null as FotoVista | null }
  const lista = arr.slice(0, Math.max(1, cap - 1))
  return { lista, extra: arr.length - lista.length, primera: arr[lista.length] ?? null }
})

const personasQueSubieron = computed(() => {
  const s = new Set<string>()
  for (const f of fotos.value) {
    const k = String(f.id_usuario_subio ?? nombreDe(f.usuario))
    if (k && k !== 'null' && k !== 'undefined' && k !== '—') s.add(k)
  }
  return s.size
})

/** Reportes de pronóstico largo que mencionan este indicador
    (cadena_biocultural.id_indicador_natural) — alimentan el mapa y el KPI. */
const reportesInd = ref<any[]>([])
const cargandoReportes = ref(false)
/** Detalle del reporte elegido en el popup del mapa (modal con color del grupo). */
const detalle = ref<any | null>(null)

const ultimaFecha = computed(() => {
  const ts: number[] = []
  for (const f of fotos.value) {
    const v = f.creado_en ?? null
    if (!v) continue
    const n = new Date(String(v)).getTime()
    if (Number.isFinite(n)) ts.push(n)
  }
  if (!ts.length) return '—'
  return new Date(Math.max(...ts)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
})

function esDuenio(f: FotoIndicador): boolean {
  const yo = auth.user?.userId
  if (yo == null || f?.id_usuario_subio == null) return false
  return Number(yo) === Number(f.id_usuario_subio)
}

function fechaCorta(f: FotoIndicador): string {
  const v = f.creado_en
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}

function srcFoto(f: FotoIndicador): string {
  const r = f?.path_foto ?? f?.url_descarga ?? ''
  return r ? sinbDownloadUrl(r) : ''
}

/* ─── Utilidades defensivas ─── */
function t(v: any, alt = '—'): string {
  return v != null && v !== '' && typeof v !== 'object' ? String(v) : alt
}

function nombreDe(obj: any): string {
  if (obj == null || obj === '') return ''
  if (typeof obj === 'string') return obj
  if (typeof obj !== 'object') return String(obj)
  for (const k of ['nombre', 'nombre_comun', 'usuario', 'name', 'codigo']) {
    const v = obj[k]
    if (v != null && v !== '') return String(v)
  }
  return ''
}

/* ─── Cadena biocultural ─── */
const cadenaCars = ref<any[]>([])
const cadenaComps = ref<any[]>([])
const cadenaSigs = ref<any[]>([])
const cargandoCadena = ref(false)

const carsDel = computed(() =>
  cadenaCars.value.filter(
    (c) => String(c?.id_indicador_natural ?? c?.indicador?.id ?? '') === id.value
  )
)
const comprDel = computed(() => {
  const ids = new Set(carsDel.value.map((c) => String(c?.id ?? '')))
  return cadenaComps.value.filter((b) => ids.has(String(b?.id_caracteristica ?? '')))
})
const sigsDel = computed(() => {
  const ids = new Set(comprDel.value.map((b) => String(b?.id ?? '')))
  return cadenaSigs.value.filter((s) => ids.has(String(s?.id_comportamiento ?? '')))
})

function compsDe(carId: any) {
  return cadenaComps.value.filter((b) => String(b?.id_caracteristica ?? '') === String(carId))
}
function sigsDe(compId: any) {
  return cadenaSigs.value.filter((s) => String(s?.id_comportamiento ?? '') === String(compId))
}

/* ─── Línea de tiempo del indicador natural ─── */
const filtroTl = ref<'todo' | 'foto' | 'reporte' | 'catalogo'>('todo')

type EventoTl = {
  id: string
  ts: number
  hora: string
  tipo: 'indicador' | 'foto' | 'reporte' | 'catalogo'
  etiqueta: string
  color: string
  fondo: string
  titulo: string
  meta: string
  foto?: FotoVista
  reporte?: any
}

function tsDe(v: any): number {
  const t = new Date(String(v ?? '')).getTime()
  return Number.isFinite(t) ? t : 0
}

function fechaLarga(ts: number): string {
  if (!ts) return 'Fecha no registrada'
  return new Date(ts).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function horaDe(v: any): string {
  const d = new Date(String(v ?? ''))
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
}

const tlRespaldo = { color: '#334155', fondo: '#F1F5F9' }

const tlColores = computed(() => ({
  indicador: { color: pal.value.b1, fondo: pal.value.fondo },
  foto: { color: pal.value.b1, fondo: pal.value.fondo },
  reporte: { color: '#B45309', fondo: '#FEF3C7' },
  catalogo: { ...tlRespaldo },
}))

const eventosTodosTl = computed<EventoTl[]>(() => {
  const out: EventoTl[] = []
  const col = tlColores.value
  const reg = (e: EventoTl) => out.push(e)

  const inf: any = info.value
  if (inf?.creado_en) {
    reg({
      id: 'ind-' + String(inf.id ?? ''),
      ts: tsDe(inf.creado_en),
      hora: horaDe(inf.creado_en),
      tipo: 'indicador',
      etiqueta: 'Indicador',
      ...col.indicador,
      titulo: `Indicador registrado: «${t(inf.nombre_cientifico ?? inf.nombre_comun, inf.codigo ?? 'sin nombre')}»`,
      meta: `Código ${t(inf.codigo, '—')} · Grupo ${t(inf.grupo?.nombre, '—')}`,
    })
  }

  for (const f of fotos.value) {
    reg({
      id: 'f-' + String(f.id ?? ''),
      ts: tsDe(f.creado_en),
      hora: horaDe(f.creado_en),
      tipo: 'foto',
      etiqueta: 'Foto',
      ...col.foto,
      titulo: t(f.descripcion, 'Foto subida al indicador'),
      meta: `Subida por ${nombreDe(f.usuario) || '—'} · ${formatoFoto(f)}`,
      foto: f,
    })
  }

  for (const r of reportesInd.value) {
    reg({
      id: 'r-' + String(r?.id ?? r?.codigo ?? ''),
      ts: tsDe(r?.fecha_emision ?? r?.periodo_inicio ?? r?.creado_en),
      hora: horaDe(r?.fecha_emision ?? r?.creado_en),
      tipo: 'reporte',
      etiqueta: 'Reporte',
      ...col.reporte,
      titulo: `El reporte ${t(r?.codigo, 'estacional')} menciona este indicador`,
      meta: [tituloComunidad(String(r?.codigo_comunidad ?? '')), t(r?.estado, '')].filter(Boolean).join(' · '),
      reporte: r,
    })
  }

  for (const c of carsDel.value) {
    reg({
      id: 'c-' + String(c.id ?? ''),
      ts: tsDe(c.creado_en),
      hora: horaDe(c.creado_en),
      tipo: 'catalogo',
      etiqueta: 'Característica',
      ...col.catalogo,
      titulo: t(c.caracteristica, 'Característica sin texto'),
      meta: 'Catálogo SIN-B · característica de este indicador',
    })
    for (const b of compsDe(c.id)) {
      reg({
        id: 'b-' + String(b.id ?? ''),
        ts: tsDe(b.creado_en),
        hora: horaDe(b.creado_en),
        tipo: 'catalogo',
        etiqueta: 'Comportamiento',
        ...col.catalogo,
        titulo: t(b.comportamiento, 'Comportamiento sin texto'),
        meta: `Catálogo SIN-B · de la característica «${t(c.caracteristica, '—')}»`,
      })
      for (const s of sigsDe(b.id)) {
        reg({
          id: 's-' + String(s.id ?? ''),
          ts: tsDe(s.creado_en),
          hora: horaDe(s.creado_en),
          tipo: 'catalogo',
          etiqueta: 'Significado',
          ...col.catalogo,
          titulo: t(s.significado, 'Significado sin texto'),
          meta: `Catálogo SIN-B · del comportamiento «${t(b.comportamiento, '—')}»${s.categoria ? ` · ${s.categoria}` : ''}`,
        })
      }
    }
  }

  return out.sort((a, b) => b.ts - a.ts || a.id.localeCompare(b.id))
})

const eventosTl = computed(() => {
  if (filtroTl.value === 'todo') return eventosTodosTl.value
  return eventosTodosTl.value.filter((e) => e.tipo === filtroTl.value)
})

const tlCounts = computed(() => ({
  fotos: fotos.value.length,
  reportes: reportesInd.value.length,
  catalogo: carsDel.value.length + comprDel.value.length + sigsDel.value.length,
}))

/* ─── Modal subir foto ─── */
const modalSubir = ref(false)
const archivo = ref<File | null>(null)
const previewUrl = ref('')
const descripcionSubir = ref('')
const subiendo = ref(false)
const errorSubida = ref('')

function abrirSubir() {
  archivo.value = null
  descripcionSubir.value = ''
  errorSubida.value = ''
  liberarPreview()
  modalSubir.value = true
}

function liberarPreview() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
  }
}

function cerrarSubir() {
  if (subiendo.value) return
  modalSubir.value = false
  liberarPreview()
}

function onArchivo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  errorSubida.value = validarFoto(file)
  archivo.value = errorSubida.value ? null : file
  liberarPreview()
  if (archivo.value) previewUrl.value = URL.createObjectURL(archivo.value)
}

async function subirFoto() {
  const aviso = validarFoto(archivo.value)
  if (aviso) { errorSubida.value = aviso; return }
  const desc = descripcionSubir.value.trim()
  if (!desc) { errorSubida.value = 'La descripción es obligatoria.'; return }
  subiendo.value = true
  errorSubida.value = ''
  try {
    await subirFotoIndicador(id.value, archivo.value!, desc)
    limpiarCacheFotos(id.value)
    modalSubir.value = false
    liberarPreview()
    await recargarFotos()
  } catch (e) {
    errorSubida.value = mensajeError(e)
  } finally {
    subiendo.value = false
  }
}

/* ─── Visor a pantalla completa (zoom + siguiente/anterior) ─── */
type FotoVista = FotoIndicador & { _sinImagen?: boolean }
const fs = ref(false)
const fsIdx = ref(0)
const fsZoom = ref(1)
const fsX = ref(0)
const fsY = ref(0)
const fsFoto = computed<FotoVista | null>(() => fotos.value[fsIdx.value] ?? null)

function resetZoom() {
  fsZoom.value = 1
  fsX.value = 0
  fsY.value = 0
}

function abrirFs(f: FotoVista) {
  const i = fotos.value.findIndex((x) => String(x.id) === String(f.id))
  fsIdx.value = i >= 0 ? i : 0
  resetZoom()
  fs.value = true
  document.body.style.overflow = 'hidden'
}

function cerrarFs() {
  fs.value = false
  resetZoom()
  document.body.style.overflow = ''
}

function irFs(d: number) {
  const n = fotos.value.length
  if (n < 2) return
  fsIdx.value = (fsIdx.value + d + n) % n
  resetZoom()
}

function zoomFs(factor: number) {
  const z = Math.round(Math.min(5, Math.max(1, fsZoom.value * factor)) * 100) / 100
  fsZoom.value = z
  if (z <= 1) { fsX.value = 0; fsY.value = 0 }
}

function onRueda(e: WheelEvent) {
  if (!fs.value) return
  zoomFs(e.deltaY < 0 ? 1.15 : 1 / 1.15)
}

function zoomDoble() {
  if (fsZoom.value > 1) resetZoom()
  else { fsZoom.value = 2; fsX.value = 0; fsY.value = 0 }
}

let arrastrando = false
let arrX = 0
let arrY = 0
let arrOX = 0
let arrOY = 0

function empezarArrastre(e: MouseEvent) {
  if (!fs.value || fsZoom.value <= 1 || e.button !== 0) return
  arrastrando = true
  arrX = e.clientX
  arrY = e.clientY
  arrOX = fsX.value
  arrOY = fsY.value
  document.addEventListener('mousemove', moverArrastre)
  document.addEventListener('mouseup', terminarArrastre)
}

function moverArrastre(e: MouseEvent) {
  if (!arrastrando) return
  fsX.value = arrOX + (e.clientX - arrX)
  fsY.value = arrOY + (e.clientY - arrY)
}

function terminarArrastre() {
  arrastrando = false
  document.removeEventListener('mousemove', moverArrastre)
  document.removeEventListener('mouseup', terminarArrastre)
}

function onTeclaFs(e: KeyboardEvent) {
  if (!fs.value) return
  const enInput = ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)
  if (enInput && e.key !== 'Escape') return
  if (e.key === 'Escape') { cerrarFs(); e.preventDefault() }
  else if (e.key === 'ArrowRight') { irFs(1); e.preventDefault() }
  else if (e.key === 'ArrowLeft') { irFs(-1); e.preventDefault() }
  else if (e.key === '+' || e.key === '=') { zoomFs(1.25); e.preventDefault() }
  else if (e.key === '-' || e.key === '_') { zoomFs(1 / 1.25); e.preventDefault() }
  else if (e.key === '0') { resetZoom(); e.preventDefault() }
}

/* ─── Modal editar foto (sólo el autor: quien crea/edita lo suyo) ─── */
const modalEdit = ref(false)
const fotoEdit = ref<FotoIndicador | null>(null)
const descEdit = ref('')
const editando = ref(false)
const errorEdit = ref('')

function pedirEditar(f: FotoIndicador) {
  if (!esDuenio(f)) return
  fotoEdit.value = f
  descEdit.value = t(f.descripcion, '')
  errorEdit.value = ''
  modalEdit.value = true
}

function cerrarEdit() {
  if (editando.value) return
  modalEdit.value = false
  fotoEdit.value = null
  descEdit.value = ''
  errorEdit.value = ''
}

async function guardarEdit() {
  const f = fotoEdit.value
  const desc = descEdit.value.trim()
  if (!f?.id || !esDuenio(f)) return
  if (!desc) { errorEdit.value = 'La descripción es obligatoria.'; return }
  editando.value = true
  errorEdit.value = ''
  try {
    await editarFotoIndicador(id.value, String(f.id), desc)
    limpiarCacheFotos(id.value)
    modalEdit.value = false
    fotoEdit.value = null
    await recargarFotos()
  } catch (e) {
    errorEdit.value = mensajeError(e)
  } finally {
    editando.value = false
  }
}

/* ─── Modal eliminar foto ─── */
const modalBorrar = ref(false)
const fotoSel = ref<FotoIndicador | null>(null)
const borrando = ref(false)

function pedirBorrar(f: FotoIndicador) {
  fotoSel.value = f
  modalBorrar.value = true
}

async function borrarFoto() {
  if (!fotoSel.value?.id) return
  borrando.value = true
  try {
    await eliminarFotoIndicador(id.value, String(fotoSel.value.id))
    limpiarCacheFotos(id.value)
    modalBorrar.value = false
    fotoSel.value = null
    await recargarFotos()
  } catch (e) {
    /* el aviso se muestra en el modal de confirmación como error de red */
    window.alert(mensajeError(e))
    modalBorrar.value = false
  } finally {
    borrando.value = false
  }
}

/* ─── Mapa base SIN-B + capa del indicador (reportes de largo plazo) ─── */
const mapaEl = ref<HTMLElement | null>(null)
const cargandoMapa = ref(false)
const mapaError = ref('')

/** Nº de reportes que mencionan el indicador (contador del encabezado del mapa). */
const capaIndicadorTexto = computed(() => {
  if (cargandoReportes.value) return 'Cargando reportes…'
  const n = reportesInd.value.length
  return n ? `${n} reporte${n === 1 ? '' : 's'}` : 'Sin reportes'
})

/** Comunidades distintas (con reporte) del indicador — texto de la leyenda. */
const comunidadesReporte = computed(() => {
  const s = new Set<string>()
  for (const r of reportesInd.value) {
    const cc = String(r?.codigo_comunidad ?? '')
    if (cc) s.add(cc)
  }
  return s.size
})

const leyendaIndicador = computed(() => {
  if (cargandoReportes.value) return 'cargando reportes…'
  if (!reportesInd.value.length) return 'sin reportes con ubicación todavía'
  return `${reportesInd.value.length} reporte${reportesInd.value.length === 1 ? '' : 's'} en ${comunidadesReporte.value} comunidad${comunidadesReporte.value === 1 ? '' : 'es'}`
})

let map: any = null
let capaIndicador: any = null
let Llib: any = null
/** id de comunidad → [lat, lng] y sus datos (del geojson de comunidades). */
let coordsComunidades: Map<string, [number, number]> | null = null
let datosComunidades: Map<string, { nombre: string; municipio: string; provincia: string; departamento: string }> | null = null

async function iniciarMapa() {
  const el = mapaEl.value
  if (!el || map) return
  cargandoMapa.value = true
  mapaError.value = ''
  try {
    await import('leaflet/dist/leaflet.css')
    const L: any = await import('leaflet')
    Llib = L
    map = L.map(el, { zoomControl: true, attributionControl: false, scrollWheelZoom: false })
      .setView([-17.7833, -63.1821], 6)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)
    capaIndicador = L.layerGroup().addTo(map)

    // Sin capa de polígonos: sólo tiles OSM. Las comunidades NO se pintan
    // (sólo se usan para ubicar los reportes del indicador).
    const com = await comunidadesGeoJson().then(
      (v: any) => ({ ok: true as const, v }),
      () => ({ ok: false as const, v: null as any })
    )
    if (com.ok && com.v?.features?.length) {
      coordsComunidades = new Map()
      datosComunidades = new Map()
      for (const ft of com.v.features) {
        const cid = String(ft?.id ?? ft?.properties?.codigo_ine ?? '')
        const c = ft?.geometry?.coordinates
        const p = ft?.properties ?? {}
        if (cid && ft?.geometry?.type === 'Point' && Array.isArray(c)) {
          coordsComunidades.set(cid, [Number(c[1]), Number(c[0])])
          datosComunidades.set(cid, {
            nombre: String(p.nombre ?? ''),
            municipio: String(p.municipio ?? ''),
            provincia: String(p.provincia ?? ''),
            departamento: String(p.departamento ?? '')
          })
        }
      }
    }
    if (!com.ok) {
      mapaError.value = 'No se pudo cargar la base geográfica del SIN-B.'
    }
    // Capa de distribución del indicador: llena cuando existan reportes con
    // ubicación (endpoint de distribución aún no publicado). Hoy: vacía.
    await nextTick(() => map?.invalidateSize())
    pintarCapaIndicador()
    // Re-centra una vez más tras el primer layout (evita un fitBounds
    // calculado con el contenedor aún sin medir).
    window.setTimeout(() => {
      if (!map) return
      map.invalidateSize()
      pintarCapaIndicador()
    }, 250)
  } catch {
    mapaError.value = 'No se pudo inicializar el mapa.'
  } finally {
    cargandoMapa.value = false
  }
}

/** Capa de distribución del indicador: UN marcador por comunidad con reportes.
    El marcador es un círculo del color del grupo con el CONTADOR de reportes,
    y el popup lista TODOS los reportes del punto (badge de estado, fecha
    legible, periodo y mención); cada fila abre el detalle del reporte. */
function pintarCapaIndicador() {
  if (!capaIndicador || !map || !Llib) return
  const L = Llib
  capaIndicador.clearLayers()

  const porComunidad = new Map<string, any[]>()
  for (const r of reportesInd.value) {
    const cc = String(r?.codigo_comunidad ?? '')
    if (!cc) continue
    const arr = porComunidad.get(cc) ?? []
    arr.push(r)
    porComunidad.set(cc, arr)
  }

  const puntos: [number, number][] = []
  for (const [cc, lista] of porComunidad) {
    lista.sort((a, b) => String(b?.fecha_emision ?? '').localeCompare(String(a?.fecha_emision ?? '')))
    let coords = coordsComunidades?.get(cc) ?? null
    if (!coords) {
      const ctx = lista[0]?.contexto
      const lat = Number(ctx?.latitud)
      const lng = Number(ctx?.longitud)
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) coords = [lat, lng]
    }
    if (!coords) continue
    puntos.push(coords)

    const titulo = tituloComunidad(cc)
    const m = L.marker(coords, {
      icon: L.divIcon({
        className: 'punto-indicador-caja',
        html: `<div class="punto-indicador" style="--b1:${escHtml(pal.value.b1)};--b2:${escHtml(pal.value.b2)}"><b>${lista.length}</b></div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -13]
      })
    })
    m.bindPopup(() => htmlPopupComunidad(lista, titulo), { minWidth: 250, maxWidth: 330 })
    m.on('popupopen', (e: any) => {
      const el = e.popup?.getElement?.()
      if (!el) return
      el.querySelectorAll('.pup-item').forEach((a: Element, i: number) => {
        a.addEventListener('click', (ev) => {
          ev.preventDefault()
          detalle.value = lista[i] ?? null
          m.closePopup()
        })
      })
    })
    capaIndicador.addLayer(m)
  }

  // Encuadre: si hay reportes, ajustar a ellos; si no, la base ya puso Bolivia.
  if (puntos.length) {
    const b = L.latLngBounds(puntos)
    if (b.isValid()) map.fitBounds(b, { padding: [40, 40], maxZoom: 11 })
  }
}

function tituloComunidad(cc: string): string {
  const d = datosComunidades?.get(cc)
  if (!d) return `Comunidad ${cc}`
  return [d.nombre, d.municipio, d.provincia].filter(Boolean).join(' · ')
}

function escHtml(s: any): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/* Estado del reporte → [etiqueta, clase de badge] (colores del design system). */
const ESTADOS_REP: Record<string, [string, string]> = {
  EMITIDO: ['Emitido', 'emi'],
  EN_REVISION: ['En revisión', 'rev'],
  ACEPTADO: ['Aceptado', 'ace'],
  RECHAZADO: ['Rechazado', 'rec']
}

function htmlBadgeEstado(e: any): string {
  const k = String(e ?? '').toUpperCase()
  const par = ESTADOS_REP[k]
  const txt = par ? par[0] : (k ? k.replace(/_/g, ' ') : 'Sin estado')
  const cls = par ? par[1] : 'sin'
  return `<span class="pup-est pup-est--${cls}">${escHtml(txt)}</span>`
}

function fechaEmisionCorta(r: any): string {
  const v = r?.fecha_emision ?? r?.creado_en
  if (!v) return '—'
  try {
    const dt = new Date(String(v))
    if (Number.isNaN(dt.getTime())) return String(v).slice(0, 10)
    return dt.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return String(v)
  }
}

/** 'nov 2026 → mar 2027' (mes-año; vacío si no trae periodo). */
function periodoCorto(r: any): string {
  if (!r?.periodo_inicio && !r?.periodo_fin) return ''
  const f = (v: any) => {
    if (!v) return '—'
    try {
      const dt = new Date(String(v))
      if (Number.isNaN(dt.getTime())) return String(v).slice(0, 7)
      return dt.toLocaleDateString('es-BO', { month: 'short', year: 'numeric' })
    } catch {
      return String(v)
    }
  }
  return `${f(r?.periodo_inicio)} → ${f(r?.periodo_fin)}`
}

function htmlItemReporte(r: any): string {
  const cb = r?.cadena_biocultural ?? {}
  const mencion = [cb?.caracteristica, cb?.comportamiento].filter(Boolean).join(' · ')
  const per = periodoCorto(r)
  return (
    `<a class="pup-item" href="/sinb/pronostico/estacionales/${escHtml(String(r?.id ?? ''))}">` +
    `<div class="pup-item-top"><b>${escHtml(r?.codigo ?? 'Reporte')}</b>${htmlBadgeEstado(r?.estado)}</div>` +
    `<div class="pup-item-meta">Emitido ${escHtml(fechaEmisionCorta(r))}${per ? ` · ${escHtml(per)}` : ''}</div>` +
    (mencion ? `<div class="pup-item-mencion">${escHtml(mencion)}</div>` : '') +
    `<span class="pup-item-ver">Ver reporte →</span>` +
    `</a>`
  )
}

function htmlPopupComunidad(lista: any[], titulo: string): string {
  const n = lista.length
  return (
    `<div class="pup" style="--b1:${escHtml(pal.value.b1)};--b2:${escHtml(pal.value.b2)}">` +
    `<div class="pup-head">` +
    `<div class="pup-titulo">${escHtml(titulo)}</div>` +
    `<span class="pup-n">${n} reporte${n === 1 ? '' : 's'}</span>` +
    `</div>` +
    `<div class="pup-lista">${lista.map(htmlItemReporte).join('')}</div>` +
    `</div>`
  )
}

/* ─── Carga de datos ─── */
async function cargarInfo() {
  info.value = null
  if (!id.value) return
  try {
    info.value = await indicadoresNaturales.obtener(id.value)
  } catch {
    info.value = null
  }
}

async function recargarFotos() {
  cargandoFotos.value = true
  try {
    const { items } = await fotosIndicador(id.value)
      fotos.value = items.map((f) => ({ ...f, _sinImagen: false }))
      pintarCapaIndicador()
    error.value = ''
  } catch (e) {
    fotos.value = []
    error.value = mensajeError(e)
  } finally {
    cargandoFotos.value = false
  }
}

async function cargarCadena() {
  cargandoCadena.value = true
  const rs = await Promise.allSettled([
    listarTodoCatalogo('/sinb/caracteristica'),
    listarTodoCatalogo('/sinb/comportamiento'),
    listarTodoCatalogo('/sinb/significado')
  ])
  cadenaCars.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  cadenaComps.value = rs[1].status === 'fulfilled' ? rs[1].value : []
  cadenaSigs.value = rs[2].status === 'fulfilled' ? rs[2].value : []
  cargandoCadena.value = false
}

/** Reportes de largo plazo que mencionan este indicador (cadena_biocultural). */
async function cargarReportes() {
  cargandoReportes.value = true
  try {
    const todos = await listarTodosEstacionalesCacheado()
    reportesInd.value = todos.filter(
      (r: any) => String(r?.cadena_biocultural?.id_indicador_natural ?? '') === id.value
    )
  } catch {
    reportesInd.value = []
  } finally {
    cargandoReportes.value = false
  }
  pintarCapaIndicador()
}

async function recargarTodo() {
  error.value = ''
  await Promise.allSettled([cargarInfo(), recargarFotos(), cargarReportes()])
  await nextTick()
  void iniciarMapa()
}

onMounted(async () => {
  window.addEventListener('keydown', onTeclaFs)
  auth.asegurarCargado()
  if (!id.value) return
  cargando.value = true
  await recargarTodo()
  void cargarCadena()
  cargando.value = false
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onTeclaFs)
  terminarArrastre()
  galRO?.disconnect()
  galRO = null
  document.body.style.overflow = ''
  liberarPreview()
  if (map) {
    map.remove()
    map = null
    capaIndicador = null
  }
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

/* ── Color del grupo (heredado de la paleta del indicador natural) ── */
.ficha-grupo-badge {
  display: inline-flex; align-items: center;
  background: var(--fondo, #f0fdf4); border: 1px solid var(--b1, #15803d);
  color: var(--b1, #15803d); border-radius: 999px;
  padding: 3px 10px; font-size: 11px; font-weight: 800; letter-spacing: .03em;
  max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ficha-estado-badge {
  display: inline-flex; align-items: center;
  background: var(--b1, #15803d); border: 1px solid var(--b1, #15803d);
  color: #fff; border-radius: 999px;
  padding: 3px 10px; font-size: 11px; font-weight: 800; letter-spacing: .03em;
}
.sinb-ficha-indicador .sinb-kicker { color: var(--b1, #15803d); }
.sinb-ficha-indicador .btn-ghost { border-color: var(--borde, #bbf7d0); color: var(--b1, #15803d); }
.sinb-ficha-indicador .btn-ghost:hover:not(:disabled) {
  color: var(--b1, #15803d); border-color: var(--b1, #15803d); background: var(--fondo, #f0fdf4);
}
.sinb-kpi-icon { background: var(--fondo, #f0fdf4); color: var(--b1, #15803d); }
.sinb-ficha-indicador .sinb-kpi-value { color: var(--b1, #15803d); }
.sinb-ficha-indicador .sinb-chart-card { border-top: 3px solid var(--b1, #15803d); }
.sinb-chart-title { display: inline-flex; align-items: center; gap: 8px; }
.sinb-chart-title::before {
  content: ''; width: 5px; height: 15px; border-radius: 3px;
  background: var(--b1, #15803d); flex-shrink: 0;
}
.sinb-ficha-indicador .btn-primary { background: var(--b1, #15803d); border-color: var(--b1, #15803d); }
.sinb-ficha-indicador .btn-primary:hover { background: var(--b1, #15803d); border-color: var(--b1, #15803d); filter: brightness(.9); }

/* ── Ficha técnica ── */
.ficha-campos { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px 20px; margin-top: 4px; }
.ficha-codigo { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: .05em; }
.ficha-id { font-size: 12px; word-break: break-all; color: var(--gray-400, #9ca3af); }
.ficha-desc-bloque { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--gray-200, #e5e7eb); }
.ficha-desc { margin: 6px 0 0; font-size: 14px; line-height: 1.6; color: var(--gray-700, #374151); white-space: pre-wrap; }
.ficha-desc-vacia { color: var(--gray-400, #9ca3af); font-style: italic; }
.ficha-desc-vacia a { color: var(--b1, #15803d); font-weight: 700; font-style: normal; text-decoration: underline; text-underline-offset: 2px; }

/* ── Grid mapa + galería ── */
  .ficha-media { display: grid; grid-template-columns: 5fr 7fr; gap: 16px; align-items: stretch; }
  @media (max-width: 900px) { .ficha-media { grid-template-columns: 1fr; } }
  .ficha-col { min-width: 0; display: flex; flex-direction: column; }

/* ── Mapa ── */
.ficha-mapa-caja { position: relative; border-radius: 12px; overflow: hidden; border: 1px solid var(--gray-200, #e5e7eb); background: var(--gray-100, #f3f4f6); }
.ficha-mapa { height: 420px; width: 100%; }
@media (max-width: 640px) { .ficha-mapa { height: 300px; } }
.ficha-mapa-overlay {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  background: rgba(248, 250, 252, .9); color: var(--gray-500, #6b7280);
  font-size: 13px; font-weight: 700; text-align: center; padding: 16px; pointer-events: none;
}
.ficha-mapa-error { color: #b45309; }

/* ── Marcardor-contador y popup del mapa (los inyecta Leaflet sin atributos
      de scope → todo vía :deep sobre .ficha-mapa) ── */
.ficha-mapa :deep(.punto-indicador-caja) { background: transparent; border: 0; }
.ficha-mapa :deep(.punto-indicador) {
  width: 30px; height: 30px; border-radius: 999px;
  background: radial-gradient(circle at 32% 30%, var(--b1), var(--b2));
  border: 2px solid #fff;
  box-shadow: 0 3px 10px rgba(9, 13, 20, .35);
  display: flex; align-items: center; justify-content: center;
  transition: transform .12s ease;
}
.ficha-mapa :deep(.punto-indicador-caja:hover .punto-indicador) { transform: scale(1.12); }
.ficha-mapa :deep(.punto-indicador b) {
  color: #fff; font-size: 12.5px; font-weight: 900; line-height: 1;
  text-shadow: 0 1px 2px rgba(0, 0, 0, .35);
}

.ficha-mapa :deep(.leaflet-popup-content-wrapper) {
  border-radius: 14px; padding: 0; overflow: hidden;
  box-shadow: 0 18px 44px rgba(2, 6, 23, .28);
}
.ficha-mapa :deep(.leaflet-popup-content) { margin: 0; }

.ficha-mapa :deep(.pup-head) {
  padding: 10px 12px;
  background: linear-gradient(135deg, var(--b1), var(--b2));
  color: #fff;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.ficha-mapa :deep(.pup-titulo) { font-size: 12.5px; font-weight: 800; line-height: 1.3; }
.ficha-mapa :deep(.pup-n) {
  flex: 0 0 auto; font-size: 10.5px; font-weight: 800;
  background: rgba(255, 255, 255, .22); border: 1px solid rgba(255, 255, 255, .35);
  border-radius: 999px; padding: 2px 8px; white-space: nowrap;
}
.ficha-mapa :deep(.pup-lista) { max-height: 250px; overflow-y: auto; padding: 5px; }
.ficha-mapa :deep(.pup-lista::-webkit-scrollbar) { width: 6px; }
.ficha-mapa :deep(.pup-lista::-webkit-scrollbar-thumb) { background: #d1d5db; border-radius: 999px; }
.ficha-mapa :deep(.pup-item) {
  display: block; padding: 8px 9px; border-radius: 10px;
  text-decoration: none; color: inherit; cursor: pointer;
}
.ficha-mapa :deep(.pup-item + .pup-item) { margin-top: 2px; border-top: 1px solid #eef2f7; }
.ficha-mapa :deep(.pup-item:hover) { background: #f1f5f9; }
.ficha-mapa :deep(.pup-item-top) {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.ficha-mapa :deep(.pup-item-top b) { font-size: 12.5px; color: #0f172a; }
.ficha-mapa :deep(.pup-item-meta) { margin-top: 2px; font-size: 11.5px; font-weight: 600; color: #64748b; }
.ficha-mapa :deep(.pup-item-mencion) { margin-top: 3px; font-size: 11.5px; color: #334155; }
.ficha-mapa :deep(.pup-item-ver) {
  display: inline-block; margin-top: 4px;
  font-size: 11px; font-weight: 800; color: var(--b2);
}
.ficha-mapa :deep(.pup-est) {
  flex: 0 0 auto; font-size: 10px; font-weight: 800;
  padding: 2px 8px; border-radius: 999px; white-space: nowrap;
}
.ficha-mapa :deep(.pup-est--emi) { background: #dbeafe; color: #1d4ed8; }
.ficha-mapa :deep(.pup-est--rev) { background: #fef3c7; color: #b45309; }
.ficha-mapa :deep(.pup-est--ace) { background: #dcfce7; color: #15803d; }
.ficha-mapa :deep(.pup-est--rec) { background: #fee2e2; color: #b91c1c; }
.ficha-mapa :deep(.pup-est--sin) { background: #e5e7eb; color: #4b5563; }
.ficha-leyenda { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 10px; font-size: 11.5px; color: var(--gray-500, #6b7280); }
.ley-item { display: inline-flex; align-items: center; gap: 6px; }
.ley-cuadro { width: 11px; height: 11px; border: 1.5px solid; display: inline-block; }
.ley-aviso { color: var(--gray-400, #9ca3af); font-style: italic; }

/* ── Galería de fotos ── */
.sinb-chart-tools { display: flex; align-items: center; gap: 8px; }
  .fotos-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px; margin-top: 4px;
    flex: 1; min-height: 0; overflow: hidden; align-content: start;
  }
  .foto-card {
    display: flex; flex-direction: column;
    height: 194px;
    background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
    border-radius: 12px; overflow: hidden;
    transition: border-color .15s, box-shadow .15s, transform .15s;
  }
.foto-card:hover { border-color: var(--b1, #2ecc71); box-shadow: 0 6px 18px rgba(9, 13, 20, .08); transform: translateY(-2px); }
  .foto-media { position: relative; height: 104px; background: var(--gray-50, #f9fafb); }
.foto-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-fallback {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--fondo, #f0fdf4), #fff);
  color: var(--b1, #15803d);
}
.foto-borrar {
  position: absolute; top: 6px; right: 6px;
  width: 26px; height: 26px; border-radius: 8px; border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  background: rgba(17, 24, 39, .65); color: #fff;
  opacity: 0; transition: opacity .15s, background .15s;
}
.foto-card:hover .foto-borrar, .foto-borrar:focus-visible { opacity: 1; }
.foto-borrar:hover { background: #DC2626; }
.foto-editar {
  right: 38px; font-size: 13px; font-weight: 800; line-height: 1;
}
.foto-editar:hover { background: var(--b1, #15803d); }

/* ── Visor a pantalla completa (zoom + siguiente/anterior) ── */
.fs-overlay {
  position: fixed; inset: 0; z-index: 1500;
  background: rgba(14, 14, 14, .94);
  display: flex; align-items: center; justify-content: center;
}
.fs-media {
  max-width: 94vw; max-height: 74vh;
  display: flex; align-items: center; justify-content: center;
  transition: transform .12s ease; will-change: transform;
  user-select: none;
}
.fs-media img { max-width: 94vw; max-height: 74vh; object-fit: contain; display: block; border-radius: 4px; box-shadow: 0 24px 60px rgba(0, 0, 0, .55); pointer-events: none; }
.fs-media.fs-zoomed { cursor: grab; }
.fs-media.fs-zoomed:active { cursor: grabbing; }
.fs-fallback { color: #94a3b8; font-size: 14px; padding: 48px; }
.fs-cerrar {
  position: absolute; top: 14px; right: 16px; z-index: 3;
  width: 40px; height: 40px; border-radius: 999px; border: 0;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 20px; font-weight: 700; line-height: 1; cursor: pointer;
}
.fs-cerrar:hover { background: #DC2626; color: #fff; }
.fs-contador {
  position: absolute; top: 20px; left: 20px; z-index: 3;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 999px;
}
.fs-nav {
  position: absolute; top: 50%; transform: translateY(-50%); z-index: 3;
  width: 48px; height: 48px; border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, .3); background: rgba(15, 23, 42, .72);
  color: #e2e8f0; font-size: 30px; line-height: 1; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s ease;
}
.fs-nav:hover { background: rgba(15, 23, 42, .95); border-color: rgba(226, 232, 240, .5); }
.fs-ant { left: 16px; }
.fs-sig { right: 16px; }
.fs-nav:disabled { opacity: .38; cursor: default; }
.fs-nav:disabled:hover { background: rgba(15, 23, 42, .72); border-color: rgba(148, 163, 184, .3); }
.fs-zoom-ctrls {
  position: absolute; bottom: 92px; left: 50%; transform: translateX(-50%); z-index: 3;
  display: flex; align-items: center; gap: 6px;
  background: rgba(15, 23, 42, .78); border: 1px solid rgba(148, 163, 184, .28);
  padding: 6px 10px; border-radius: 999px;
}
.fs-zoom-ctrls button {
  width: 32px; height: 32px; border-radius: 999px; border: 0;
  background: transparent; color: #e2e8f0; font-size: 17px; font-weight: 800; cursor: pointer;
}
.fs-zoom-ctrls button:hover { background: rgba(148, 163, 184, .25); }
.fs-zoom-nivel { color: #cbd5e1; font-size: 12.5px; font-weight: 800; min-width: 44px; text-align: center; }
.fs-info {
  position: absolute; bottom: 0; left: 0; right: 0; z-index: 3;
  padding: 16px 20px 16px;
  background: linear-gradient(to top, rgba(2, 6, 23, .96), rgba(2, 6, 23, 0));
  color: #cbd5e1;
}
.fs-desc { margin: 0; font-size: 14.5px; font-weight: 700; color: #f1f5f9; }
.fs-meta { margin: 6px 0 0; font-size: 12.5px; color: #94a3b8; font-weight: 600; }
.fs-pista { opacity: .7; margin-left: 14px; }
.fs-fade-enter-active, .fs-fade-leave-active { transition: opacity .18s ease; }
.fs-fade-enter-from, .fs-fade-leave-to { opacity: 0; }

/* ── Línea de tiempo del indicador natural ── */
.tl-resumen { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.tl-badge {
  font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px;
  background: var(--fondo, #f0fdf4); color: var(--b1, #15803d);
  border: 1px solid var(--borde, #bbf7d0); white-space: nowrap;
}
.tl-filtros { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 4px; }
.tl-filtro {
  display: inline-flex; align-items: center; gap: 6px;
  border: 1px solid var(--borde, #bbf7d0); background: #fff; color: var(--gray-600, #4b5563);
  border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.tl-filtro svg { width: 13px; height: 13px; flex: none; }
.tl-filtro:hover { border-color: var(--b1, #15803d); color: var(--b1, #15803d); }
.tl-filtro.on { background: var(--b1, #15803d); border-color: var(--b1, #15803d); color: #fff; }
.tl-lista {
  list-style: none; margin: 14px 0 0; padding: 2px 8px 4px 6px; position: relative;
  display: flex; flex-direction: column; gap: 14px;
  max-height: 460px; overflow-y: auto; overscroll-behavior: contain;
  scrollbar-width: thin; scrollbar-color: var(--borde, #bbf7d0) transparent;
}
.tl-lista::-webkit-scrollbar { width: 8px; }
.tl-lista::-webkit-scrollbar-thumb { background: var(--borde, #bbf7d0); border-radius: 999px; }
.tl-lista::-webkit-scrollbar-track { background: transparent; }
.tl-lista::before { content: none; }
.tl-evento { position: relative; padding-left: 34px; }
.tl-evento::before {
  content: ''; position: absolute; left: 13px; top: -14px; bottom: -14px;
  width: 2px; background: var(--borde, #bbf7d0);
}
.tl-evento:first-child::before { top: 6px; }
.tl-evento:last-child::before { content: none; }
.tl-punto {
  position: absolute; left: 7px; top: 18px; width: 14px; height: 14px;
  border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 2px var(--borde, #bbf7d0);
}
.tl-tarjeta {
  background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px;
  padding: 12px 14px; transition: border-color .15s ease, box-shadow .15s ease;
}
.tl-tarjeta:hover { border-color: var(--borde, #bbf7d0); box-shadow: 0 4px 14px rgba(15, 23, 42, .07); }
.tl-cab { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.tl-fecha { font-size: 12px; font-weight: 800; color: var(--gray-500, #6b7280); }
.tl-fecha em { font-style: normal; font-weight: 600; color: var(--gray-400, #9ca3af); }
.tl-tipo {
  font-size: 10.5px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase;
  border: 1px solid; border-radius: 999px; padding: 2px 9px; white-space: nowrap;
}
.tl-titulo { margin: 8px 0 0; font-size: 14.5px; font-weight: 700; color: var(--gray-900, #111827); line-height: 1.45; }
.tl-meta { margin: 4px 0 0; font-size: 12.5px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.tl-foto {
  display: flex; align-items: center; gap: 12px; margin-top: 10px; cursor: pointer;
  background: var(--gray-50, #f9fafb); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 10px; padding: 8px; transition: border-color .15s ease;
}
.tl-foto:hover, .tl-foto:focus-visible { border-color: var(--b1, #15803d); }
.tl-foto img { width: 74px; height: 56px; object-fit: cover; border-radius: 6px; display: block; background: #e5e7eb; }
.tl-foto-alt {
  width: 74px; height: 56px; display: flex; align-items: center; justify-content: center;
  font-size: 24px; background: var(--gray-100, #f3f4f6); border-radius: 6px;
}
.tl-foto-txt { font-size: 12.5px; font-weight: 800; color: var(--b1, #15803d); }
.tl-ver { margin-top: 10px; }
  .foto-cuerpo { padding: 7px 10px 8px; display: flex; flex-direction: column; gap: 2px; flex: 1; min-height: 0; overflow: hidden; }
.foto-desc {
  margin: 0; font-size: 12.5px; color: var(--gray-700, #374151); line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.foto-pie { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11.5px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.foto-formato { font-weight: 800; color: var(--b1, #15803d); letter-spacing: .04em; }
  .foto-quien { margin: 0; font-size: 11px; color: var(--gray-400, #9ca3af); }

  /* Último ítem de la grilla: «+N fotos» (abre el visor a pantalla completa) */
  .foto-mas {
    align-items: center; justify-content: center; text-align: center; cursor: pointer;
    background: var(--fondo, #f0fdf4); border: 1.5px dashed var(--b1, #15803d);
    color: var(--b1, #15803d); gap: 2px; padding: 10px;
    font-family: inherit;
  }
  .foto-mas b { font-size: 30px; line-height: 1; }
  .foto-mas span { font-size: 13px; font-weight: 800; }
  .foto-mas i { font-size: 10.5px; font-style: normal; font-weight: 700; opacity: .75; margin-top: 4px; }
  .foto-mas:hover, .foto-mas:focus-visible {
    background: var(--b1, #15803d); border-color: var(--b1, #15803d); color: #fff;
    transform: translateY(-2px); box-shadow: 0 6px 18px rgba(9, 13, 20, .12);
  }

/* ── Cadena biocultural ── */
.cadena-lista { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.cadena-nodo {
  border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px;
  background: var(--gray-50, #f9fafb); overflow: hidden;
}
.cadena-nodo[open] { background: var(--white, #fff); border-color: var(--b1, #bbf7d0); }
.cadena-resumen {
  display: flex; align-items: center; gap: 10px; cursor: pointer;
  padding: 11px 14px; font-size: 13.5px; font-weight: 700; color: var(--gray-800, #1f2937);
  list-style: none;
}
.cadena-resumen::-webkit-details-marker { display: none; }
.cadena-resumen::before {
  content: '▸'; color: var(--b1, #15803d); font-size: 12px; transition: transform .15s;
}
.cadena-nodo[open] > .cadena-resumen::before { transform: rotate(90deg); }
.cadena-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px; font-weight: 800; color: var(--b1, #9ca3af);
  background: var(--fondo, #f3f4f6); border-radius: 6px; padding: 2px 7px;
}
.cadena-txt { flex: 1; min-width: 0; }
.cadena-cnt {
  font-size: 11px; font-weight: 800; color: var(--b1, #15803d);
  background: var(--fondo, #f0fdf4); border: 1px solid var(--borde, #bbf7d0);
  border-radius: 999px; padding: 2px 9px; white-space: nowrap;
}
  .cadena-hijos { padding: 2px 14px 14px 40px; display: flex; flex-direction: column; gap: 10px; }
  .cadena-fecha {
    font-size: 10.5px; font-weight: 700; color: var(--gray-400, #9ca3af);
    letter-spacing: .02em; white-space: nowrap;
  }
.cadena-comport { border-left: 2px solid var(--borde, #bbf7d0); padding-left: 12px; }
.cadena-comport-txt { margin: 0; font-size: 13px; color: var(--gray-700, #374151); line-height: 1.5; }
.cadena-sigs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.cadena-sig {
  font-size: 11.5px; font-weight: 700; color: var(--gray-600, #4b5563);
  background: var(--gray-100, #f3f4f6); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 999px; padding: 3px 10px;
}
.cadena-sig i { font-style: normal; color: var(--gray-400, #9ca3af); font-weight: 600; }
.cadena-nosig { margin: 5px 0 0; font-size: 11.5px; color: var(--gray-400, #9ca3af); font-style: italic; }

/* ── Modal subir foto ── */
.sub-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, .55);
  display: flex; align-items: center; justify-content: center;
  z-index: 1300; padding: 24px;
}
.sub-modal {
  background: #fff; border-radius: 18px; width: min(460px, 100%);
  padding: 24px; box-shadow: 0 25px 50px -12px rgba(15, 23, 42, .35);
  border-top: 4px solid var(--b1, #15803d);
}
.sub-titulo { margin: 0 0 16px; font-size: 16.5px; font-weight: 800; color: var(--b1, #111827); word-break: break-word; }
.sub-campo { display: block; margin-bottom: 12px; }
.sub-label { display: block; font-size: 12px; font-weight: 800; color: var(--gray-500, #6b7280); margin-bottom: 5px; text-transform: uppercase; letter-spacing: .04em; }
.sub-label b { color: #DC2626; }
.sub-input { width: 100%; font-size: 13.5px; padding: 9px 10px; border: 1.5px solid var(--gray-200, #e5e7eb); border-radius: 10px; background: var(--gray-50, #f9fafb); }
.sub-textarea { width: 100%; font-size: 13.5px; font-family: inherit; padding: 9px 10px; border: 1.5px solid var(--gray-200, #e5e7eb); border-radius: 10px; background: var(--gray-50, #f9fafb); resize: vertical; }
.sub-input:focus, .sub-textarea:focus { outline: none; border-color: var(--b1, #2ecc71); background: #fff; }
.sub-preview { margin-bottom: 12px; border-radius: 10px; overflow: hidden; border: 1px solid var(--gray-200, #e5e7eb); max-height: 190px; display: flex; justify-content: center; background: var(--gray-50, #f9fafb); }
.sub-preview img { max-height: 190px; width: auto; max-width: 100%; object-fit: contain; }
.sub-ayuda { margin: 0 0 10px; font-size: 11.5px; color: var(--gray-400, #9ca3af); }
.sub-error { margin: 0 0 10px; font-size: 12.5px; color: #B91C1C; font-weight: 700; }
.sub-acciones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }
.sub-fade-enter-active, .sub-fade-leave-active { transition: opacity .18s ease; }
.sub-fade-enter-from, .sub-fade-leave-to { opacity: 0; }

@media (max-width: 480px) {
  .sub-modal { padding: 20px 16px 16px; }
  .sub-acciones { flex-direction: column-reverse; }
  .sub-acciones .btn { width: 100%; }
}
.manual-btn{--manual-accent:#15803D;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center;white-space:nowrap}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
