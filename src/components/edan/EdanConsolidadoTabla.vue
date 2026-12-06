<template>
  <div class="tabla-wrap">
    <div class="tabs-bar">
      <button
        type="button"
        class="tab-btn"
        :class="{ active: tabActual === 'consolidado' }"
        @click="tabActual = 'consolidado'"
      >
        EDAN principal <span class="tab-n">{{ props.edanes.length }}</span>
      </button>
      <button
        v-for="s in DET_SECCIONES"
        :key="s.k"
        type="button"
        class="tab-btn"
        :class="{ active: tabActual === s.k }"
        :title="`Una fila por ítem de ${s.x}`"
        @click="tabActual = s.k"
      >
        {{ s.x }} <span class="tab-n">{{ tabCounts[s.k] }}</span>
      </button>
    </div>
    <div class="tabla-scroll">
      <table class="tabla-edan">
        <thead>
          <tr v-if="tabActual === 'consolidado'" class="grupo-row">
            <th
              v-for="g in GRUPOS_TABLA"
              :key="g.t"
              :colspan="g.cols.length"
              class="grupo-th"
            >Sección {{ g.t }}</th>
          </tr>
          <tr class="cols-row" :class="{ solo: tabActual !== 'consolidado' }">
            <th
              v-for="(col, ci) in tabColumnas"
              :key="col.k"
              :class="{ 'th-ord': sortKey === col.k, 'sticky-col': ci === 0, 'th-num': col.n }"
              @click="ordenarPor(col.k)"
              :title="`Ordenar por ${col.l}`"
            >
              {{ col.l }}
              <span v-if="sortKey === col.k" class="ord-flecha">{{ sortAsc ? '▲' : '▼' }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(fila, i) in filasVisibles" :key="i">
            <td
              v-for="(col, ci) in tabColumnas"
              :key="col.k"
              :class="{ 'td-num': col.n, 'sticky-col': ci === 0 }"
            >{{ celdaTabla(fila[col.k]) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="tabla-pie">
      <span class="pie-rango">{{ rangoTexto }}</span>
      <label class="pag-tam">
        Por página
        <select v-model.number="tamPagina" class="pag-select">
          <option :value="25">25</option>
          <option :value="50">50</option>
          <option :value="100">100</option>
          <option :value="500">500</option>
        </select>
      </label>
      <div class="pag">
        <button class="tpg" :disabled="pagina === 1" @click="pagina = 1">«</button>
        <button class="tpg" :disabled="pagina === 1" @click="pagina--">‹</button>
        <span class="tpg-info">{{ pagina }} / {{ totalPaginas }}</span>
        <button class="tpg" :disabled="pagina === totalPaginas" @click="pagina++">›</button>
        <button class="tpg" :disabled="pagina === totalPaginas" @click="pagina = totalPaginas">»</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/* ════════════════════════════════════════════════════════════
   Tabla consolidada de EDANs (espejo del PDF): tabs "EDAN principal" +
   una por sección 1:N, orden, paginación y Excel multihoja.
   Componente COMPARTIDO entre /sinagersat/edanmunicipal/consolidado
   (datos autenticados, con docs/aprobaciones) y el dashboard público
   OND (/ond → pestaña "EDAN", datos de GET /api/v2/ond/edanes/detallado).
   El padre entrega la lista ya filtrada; el estado local (tab, orden,
   página) vive aquí. `nombreEstado` permite inyectar la lectura con
   catálogo de estados cuando el consumidor lo tiene (vista autenticada).
   ════════════════════════════════════════════════════════════ */
import { ref, computed, watch } from 'vue'
import * as XLSX from 'xlsx'
import { parseFechaLocal } from '../../utils/fechas'

const props = defineProps<{
  /** EDANs crudos (formato /edan/detallado camelificado), ya filtrados por el padre. */
  edanes: any[]
  /** Documentos del repositorio por id_edan (opcional; sin ésto la columna sale 0). */
  docsPorEdan?: Record<number, any[]>
  /** Resolución estado→nombre con catálogo (opcional). */
  nombreEstado?: (e: any) => string
}>()

/* Estado local de la tabla (orden + paginación): vivía en la vista antes
   de extraer el componente; aquí es donde debe estar. */
const sortKey = ref('')
const sortAsc = ref(true)
const pagina = ref(1)
const tamPagina = ref(50)

/* El padre puede disparar el Excel multihoja desde su propia barra de
   acciones (así el botón vive en el toolbar del OND / de la vista). */
defineExpose({ descargarExcel })

function norm(s: any): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function safeStr(v: any, fallback = ''): string {
  if (v == null) return fallback
  if (typeof v === 'string') return v
  if (typeof v === 'object' && v != null) return String(v.nombre ?? v.name ?? fallback)
  return String(v)
}

function tipoEvento(e: any): string {
  return safeStr(e.tipoEvento?.nombre ?? e.tipoEventoNombre ?? e.tipoEvento?.name ?? '')
}

function codigo(e: any): string {
  return safeStr(e.codigoEdan ?? e.codigo_edan, 'Sin código')
}

function municipio(e: any): string {
  return safeStr(e.municipio?.nombre ?? e.municipioNombre ?? e.municipio?.name ?? '')
}

function departamento(e: any): string {
  return safeStr(
    e.departamento?.nombre ?? e.departamentoNombre ?? e.departamento?.name
      ?? e.municipio?.departamento?.nombre ?? e.provincia?.departamento?.nombre ?? ''
  )
}

function localidades(e: any): number {
  const n = Number(e.totalLocalidades ?? e.num_localidades ?? e.localidades?.length ?? 0)
  return isFinite(n) ? n : 0
}

function formatFecha(fecha: string, hora?: string): string {
  let f = ''
  if (fecha) {
    const dt = parseFechaLocal(fecha)
    if (!isNaN(dt.getTime())) {
      f = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
    } else {
      f = fecha
    }
  }
  let h = ''
  if (hora) {
    const t = String(hora).trim()
    if (/^\d{1,2}:\d{2}/.test(t)) h = t.slice(0, 5)
    else h = t
  }
  if (f && h) return `${f} ${h}`
  return f || h
}

function docsDe(e: any): any[] {
  const id = Number(e?.idEdan ?? e?.id_edan)
  if (isFinite(id) && id > 0 && props.docsPorEdan?.[id]) return props.docsPorEdan[id]
  if (Array.isArray(e?.documentos)) return e.documentos
  return []
}

function estadoNombre(e: any): string {
  if (props.nombreEstado) return props.nombreEstado(e)
  const ed = e?.estadoEdan ?? e?.estado_edan ?? e?.estado
  if (ed && typeof ed === 'object') return String(ed.nombre ?? ed.name ?? 'Sin estado')
  if (typeof ed === 'string') return ed
  return 'Sin estado'
}

/* ═══════ VISTA TABLA: espejo del PDF (1 fila = 1 EDAN consolidado) ═══════ */

interface ColTabla { k: string; l: string; n?: boolean; w?: boolean }
interface GrupoTabla { t: string; cols: ColTabla[] }

const GRUPOSET = [
  ['0-5', 'f05', 'h05', 'd05', 'o05'],
  ['6-18', 'f618', 'h618', 'd618', 'o618'],
  ['19-60', 'f1960', 'h1960', 'd1960', 'o1960'],
  ['60+', 'f60', 'h60', 'd60', 'o60']
] as const

const PROT_GRUPOS = [
  [1, 'p1', 'Niñas/Niños 0-5'],
  [2, 'p2', 'Niñas/Niños 6-12'],
  [3, 'p3', 'Adolescentes'],
  [4, 'p4', 'Muj. Lactantes'],
  [5, 'p5', 'Muj. Embarazadas'],
  [6, 'p6', 'Adultos Mayores'],
  [7, 'p7', 'Discapacidad'],
  [8, 'p8', 'Enf. Inhabilitante']
] as const

const HU_ITEMS = [
  ['huAlimentos', 'alimentos', 'Alimentos'],
  ['huRefugio', 'refugio_vivienda', 'Refugio/Vivienda'],
  ['huRopaCama', 'ropa_cama', 'Ropa de Cama'],
  ['huHigiene', 'articulos_higiene', 'Art. Higiene'],
  ['huCocina', 'articulos_cocina', 'Art. Cocina'],
  ['huPrendas', 'prendas_vestir', 'Prendas Vestir'],
  ['huHerram', 'herramientas', 'Herramientas'],
  ['huAgua', 'almacenamiento_agua', 'Alm. Agua'],
  ['huBanos', 'banos', 'Baños']
] as const

const GRUPOS_TABLA: GrupoTabla[] = [
  { t: '1. Datos Generales', cols: [
    { k: 'codigo', l: 'Código EDAN' }, { k: 'estado', l: 'Estado' },
    { k: 'departamento', l: 'Departamento' }, { k: 'provincia', l: 'Provincia' }, { k: 'municipio', l: 'Municipio' },
    { k: 'numLocalidades', l: 'N° Localidades', n: true },
    { k: 'alcalde', l: 'Nombre Alcalde' }, { k: 'alcaldeCelular', l: 'Celular Alcalde' },
    { k: 'fechaLlenado', l: 'Fecha Llenado' }, { k: 'fechaEvento', l: 'Fecha Evento' }, { k: 'horaEvento', l: 'Hora Evento' },
    { k: 'tipoEvento', l: 'Tipo Evento' }
  ] },
  { t: '2. Población Afectada/Damnificada', cols: [
    { k: 'poblacionAfectada', l: 'Población Afectada', n: true },
    { k: 'familiasAfectadas', l: 'Familias Afectadas', n: true },
    { k: 'familiasDamnificadas', l: 'Familias Damnificadas', n: true }
  ] },
  { t: '3.2 Impacto en la Población', cols: [
    ...GRUPOSET.flatMap(([, f, h, d, o], i) => [
      { k: f, l: `Fallec. ${GRUPOSET[i][0]}`, n: true },
      { k: h, l: `Heridos ${GRUPOSET[i][0]}`, n: true },
      { k: d, l: `Desap. ${GRUPOSET[i][0]}`, n: true },
      { k: o, l: `Obs. ${GRUPOSET[i][0]}` }
    ]),
    { k: 'fTot', l: 'TOTAL Fallec.', n: true },
    { k: 'hTot', l: 'TOTAL Heridos', n: true },
    { k: 'dTot', l: 'TOTAL Desap.', n: true }
  ] },
  { t: '3.3 Primera Respuesta', cols: [
    { k: 'prBusqueda', l: 'Búsqueda' }, { k: 'prSalvamento', l: 'Salvamento/Rescate' }, { k: 'prEvacuacion', l: 'Evacuación' },
    { k: 'prObs', l: 'Obs. Primera Respuesta' }
  ] },
  { t: '4. Salud', cols: [
    { k: 'saludEstN', l: 'N° Establecimientos', n: true },
    { k: 'saludEstParcial', l: 'Daño Parcial' }, { k: 'saludEstTotal', l: 'Daño Total' },
    { k: 'saludMedicos', l: 'Médicos Af.', n: true }, { k: 'saludEnfermeras', l: 'Enfermeras Af.', n: true }, { k: 'saludOtros', l: 'Otros Af.', n: true },
    { k: 'saludPersonas', l: 'Botiquines por Nro de personas', n: true },
    { k: 'saludOtras', l: 'Otras Necesidades' }
  ] },
  { t: '5.1 Daños en Infraestructura Vial', cols: [
    { k: 'vialesN', l: 'N° Tramos', n: true },
    { k: 'vialesKmParcial', l: 'Daño Parcial (Km.)', n: true }, { k: 'vialesKmTotal', l: 'Daño Total (Km.)', n: true }
  ] },
  { t: '5.2 Daños en Infraestructura Pública', cols: [
    { k: 'infraPubN', l: 'N° Estructuras', n: true },
    { k: 'infraPubParcial', l: 'Daño Parcial' }, { k: 'infraPubTotal', l: 'Daño Total' }
  ] },
  { t: '6. Servicios Básicos', cols: [
    { k: 'sivLuzP', l: 'Luz Parcial' }, { k: 'sivLuzT', l: 'Luz Total' },
    { k: 'sivAguaP', l: 'Agua Parcial' }, { k: 'sivAguaT', l: 'Agua Total' },
    { k: 'sivAlcantP', l: 'Alcantarillado Parcial' }, { k: 'sivAlcantT', l: 'Alcantarillado Total' },
    { k: 'sivGasP', l: 'Gas Parcial' }, { k: 'sivGasT', l: 'Gas Total' },
    { k: 'sivTelecP', l: 'Telecom. Parcial' }, { k: 'sivTelecT', l: 'Telecom. Total' }
  ] },
  { t: '7. Impacto en Educación', cols: [
    { k: 'eduN', l: 'N° U.E.', n: true },
    { k: 'eduParcial', l: 'Daño Parcial' }, { k: 'eduTotal', l: 'Daño Total' },
    { k: 'eduSusp', l: 'Suspensión de Clases' }, { k: 'eduMaterial', l: 'Pérdida de Material Educativo/Equipo' },
    { k: 'eduAlbergue', l: 'Funciona como Albergue' },
    { k: 'eduEstudiantes', l: 'N° Estudiantes Afectados', n: true }, { k: 'eduProfesores', l: 'N° Profesores Afectados', n: true },
    { k: 'eduAdmin', l: 'N° Administrativos Afectados', n: true }
  ] },
  { t: '8. Impacto en Vivienda', cols: [
    { k: 'viviendasRegistradas', l: 'N° de Viviendas', n: true },
    { k: 'viviendaParcial', l: 'Viviendas Parcial', n: true }, { k: 'viviendaTotal', l: 'Viviendas Total', n: true }
  ] },
  { t: '9. Impacto Agropecuario', cols: [
    { k: 'agriHasAfectadas', l: 'Has. Afectadas', n: true }, { k: 'agriHasPerdidas', l: 'Has. Perdidas', n: true },
    { k: 'pecAfectados', l: 'Animales Afectados', n: true }, { k: 'pecMuertos', l: 'Animales Muertos', n: true },
    { k: 'infraProdParcial', l: 'Infra Prod. Parcial', n: true }, { k: 'infraProdTotal', l: 'Infra Prod. Total', n: true }
  ] },
  { t: '10. Impacto en Protección', cols: [
    ...PROT_GRUPOS.flatMap(([, pk, label]) => [
      { k: `${pk}M`, l: `${label} M`, n: true },
      { k: `${pk}H`, l: `${label} H`, n: true },
      { k: `${pk}T`, l: `${label} Total`, n: true }
    ]),
    { k: 'protApoyo', l: 'Apoyo Psicológico' }, { k: 'protReposicion', l: 'Reposición Documentos' }
  ] },
  { t: '11. Necesidades Humanitarias', cols: HU_ITEMS.map(([k, , l]) => ({ k, l })) },
  { t: 'Gestión', cols: [
    { k: 'idEdan', l: 'ID', n: true }, { k: 'uuidEdan', l: 'UUID EDAN' },
    { k: 'ugrUsuario', l: 'UGR Usuario' }, { k: 'ugrNombre', l: 'UGR Nombre' },
    { k: 'documentos', l: 'Documentos (n°)', n: true }
  ] }
]

const columnasFlat = computed<ColTabla[]>(() => GRUPOS_TABLA.flatMap((g) => g.cols))

/** Primer valor no nulo entre varias claves (el listado llega camelCase; se aceptan variantes snake). */
function kv(o: any, ...keys: string[]): any {
  if (o == null) return null
  for (const k of keys) {
    const v = o[k]
    if (v !== undefined && v !== null) return v
  }
  return null
}

/** Sección de una localidad del documento detallado: arreglo u objeto, en loc o loc.cabecera. */
function docSec(loc: any, ...keys: string[]): any[] {
  for (const k of keys) {
    const v = loc?.[k] ?? loc?.cabecera?.[k] ?? loc?.secciones?.[k]
    if (Array.isArray(v)) return v
    if (v && typeof v === 'object') return [v]
  }
  return []
}

/**
 * Agrega un EDAN consolidado a una fila plana con la MISMA lógica de
 * agregación que `edanPdf.ts`: booleanos (salud, viales, servicios,
 * educación) → conteo de Sí; enteros (vivienda, infra productiva,
 * hectáreas, animales) → sumas; flags → OR entre localidades.
 */
function resumenEdanFila(e: any): Record<string, any> {
  const r: Record<string, any> = {}
  const locals: any[] = Array.isArray(e.localidades) ? e.localidades : []
  const n = (v: any) => Number(v) || 0
  const si = (v: any) => (v ? 'Sí' : 'No')

  /* 1. Datos Generales */
  r.codigo = codigo(e)
  r.estado = estadoNombre(e)
  r.departamento = departamento(e)
  r.provincia = safeStr(kv(e.provincia, 'nombre') ?? e.provinciaNombre ?? kv(e.municipio?.provincia, 'nombre') ?? '')
  r.municipio = municipio(e)
  r.numLocalidades = localidades(e)
  const alcalde = e.usuarioAlcalde ?? e.usuario_alcalde ?? {}
  r.alcalde = safeStr(alcalde.nombre ?? e.nombreAlcalde ?? '')
  r.alcaldeCelular = safeStr(alcalde.celular ?? alcalde.fono ?? e.fonoAlcalde ?? '')
  r.fechaLlenado = formatFecha(String(kv(e, 'fechaLlenado', 'fecha_llenado') ?? ''))
  r.fechaEvento = formatFecha(String(kv(e, 'fechaEvento', 'fecha_evento') ?? ''))
  r.horaEvento = String(kv(e, 'horaEvento', 'hora_evento') ?? '').slice(0, 5)
  r.tipoEvento = tipoEvento(e)

  /* 2. Población */
  r.poblacionAfectada = n(kv(e, 'totalPoblacionAfectada', 'total_poblacion_afectada'))
  r.familiasAfectadas = n(kv(e, 'totalFamiliasAfectadas', 'total_familias_afectadas'))
  r.familiasDamnificadas = n(kv(e, 'totalFamiliasDamnificadas', 'total_familias_damnificadas'))

  /* 3.2 Impacto poblacional por grupo etario (suma entre localidades;
     observaciones = set único unido con '; ', igual que el PDF) */
  const et = [0, 1, 2, 3].map(() => ({ f: 0, h: 0, d: 0, obs: new Set<string>() }))
  for (const loc of locals) {
    for (const it of docSec(loc, 'impactoPoblacion', 'impacto_poblacion')) {
      const gid = Number(kv(it, 'idGrupoEtario', 'id_grupo_etario') ?? 0)
      if (gid >= 1 && gid <= 4) {
        const g = et[gid - 1]
        g.f += n(kv(it, 'fallecidos')); g.h += n(kv(it, 'heridos')); g.d += n(kv(it, 'desaparecidos'))
        const ob = String(kv(it, 'observaciones') ?? '').trim()
        if (ob) g.obs.add(ob)
      }
    }
  }
  et.forEach((g, i) => {
    const [, fk, hk, dk, ok] = GRUPOSET[i]
    r[fk] = g.f; r[hk] = g.h; r[dk] = g.d; r[ok] = [...g.obs].join(' · ')
  })
  r.fTot = et.reduce((a, g) => a + g.f, 0)
  r.hTot = et.reduce((a, g) => a + g.h, 0)
  r.dTot = et.reduce((a, g) => a + g.d, 0)

  /* 3.3 Primera respuesta (OR; observaciones deduplicadas unidas con '; ', como el PDF) */
  let prB = false, prS = false, prE = false
  const prObs = new Set<string>()
  for (const loc of locals) {
    const pr = docSec(loc, 'necesidadPrimeraRespuesta', 'necesidad_primera_respuesta', 'primeraRespuesta', 'primera_respuesta')[0]
    if (!pr) continue
    if (kv(pr, 'busqueda')) prB = true
    if (kv(pr, 'salvamento')) prS = true
    if (kv(pr, 'evacuacion', 'evacuación')) prE = true
    const ob = String(kv(pr, 'observaciones') ?? '').trim()
    if (ob) prObs.add(ob)
  }
  r.prBusqueda = si(prB); r.prSalvamento = si(prS); r.prEvacuacion = si(prE)
  r.prObs = [...prObs].join(' · ')

  /* 4. Salud — el nivel se lee de `nivel_atencion` (texto libre según OpenAPI
     v2, ej: '1er Nivel', '2do Nivel', '3er Nivel'; NO existe `nivel` numérico).
     En la tabla se muestra como TEXTO: niveles únicos de los establecimientos
     del EDAN, unidos con ' · '. `botiquines` no es columna de la API: se omite;
     la cifra de personas (numero_personas) se muestra como
     'Botiquines por Nro de personas'. */
  let estP = 0, estT = 0, estN = 0, med = 0, enf = 0, otr = 0, pers = 0
  const otrasSalud = new Set<string>()
  for (const loc of locals) {
    for (const s of docSec(loc, 'establecimientosSalud', 'establecimientos_salud', 'saludEstablecimientos', 'salud_establecimientos')) {
      estN++
      if (kv(s, 'danoParcial', 'dano_parcial')) estP++
      if (kv(s, 'danoTotal', 'dano_total')) estT++
      med += n(kv(s, 'medicosAfectados', 'medicos_afectados'))
      enf += n(kv(s, 'enfermerasAfectadas', 'enfermerasAfectados', 'enfermeras_afectadas', 'enfermeras_afectados'))
      otr += n(kv(s, 'otrosAfectados', 'otros_afectados'))
    }
    for (const ns of docSec(loc, 'necesidadSalud', 'necesidad_salud', 'saludNecesidades', 'salud_necesidades')) {
      pers += n(kv(ns, 'numeroPersonas', 'numero_personas'))
      const on = String(kv(ns, 'otrasNecesidades', 'otras_necesidades') ?? '').trim()
      if (on) otrasSalud.add(on)
    }
  }
  if (!pers) {
    const ns = e.necesidadSalud ?? e.necesidad_salud ?? e.resumenSecciones?.necesidadSalud ?? e.resumenSecciones?.necesidad_salud
    if (ns && !Array.isArray(ns)) pers = n(kv(ns, 'numeroPersonas', 'numero_personas'))
  }
  r.saludEstN = estN
  r.saludEstParcial = si(estP > 0); r.saludEstTotal = si(estT > 0)
  r.saludMedicos = med; r.saludEnfermeras = enf; r.saludOtros = otr
  r.saludPersonas = pers; r.saludOtras = [...otrasSalud].join(' · ')

  /* 5.1/5.2 — la tabla principal solo lleva escalares (sumas de km, Sí/No por
     OR y N° de filas); el detalle por fila va en la expansión y en las hojas
     del Excel (detalleEdan) */
  let kmP = 0, kmT = 0, ipP = false, ipT = false, vialesN = 0, infraPubN = 0
  for (const loc of locals) {
    for (const d of docSec(loc, 'danosViales', 'danos_viales')) {
      vialesN++
      const km = n(kv(d, 'kmDanio', 'kmDano', 'km_danio', 'km_dano'))
      if (kv(d, 'danoParcial', 'dano_parcial')) kmP += km
      if (kv(d, 'danoTotal', 'dano_total')) kmT += km
    }
    for (const d of docSec(loc, 'danosInfraPublica', 'danos_infra_publica')) {
      infraPubN++
      if (kv(d, 'danoParcial', 'dano_parcial')) ipP = true
      if (kv(d, 'danoTotal', 'dano_total')) ipT = true
    }
  }
  r.vialesN = vialesN; r.vialesKmParcial = kmP; r.vialesKmTotal = kmT
  r.infraPubN = infraPubN
  r.infraPubParcial = si(ipP); r.infraPubTotal = si(ipT)

  /* 6. Servicios básicos — OR por tipo (booleans según ServicioBasicoDetalleDoc);
     necesidades/observaciones por servicio van en su pestaña/hoja */
  const svc: Record<string, { p: boolean; t: boolean }> = {
    luz: { p: false, t: false }, agua: { p: false, t: false }, alcant: { p: false, t: false }, gas: { p: false, t: false }, telec: { p: false, t: false }
  }
  const SVC_KEYS: Array<[string, string]> = [
    ['energia_electrica', 'luz'], ['agua_potable', 'agua'], ['alcantarillado', 'alcant'], ['gas_domiciliario', 'gas'], ['telecomunicaciones', 'telec']
  ]
  for (const loc of locals) {
    for (const s of docSec(loc, 'serviciosBasicos', 'servicios_basicos')) {
      const tipo = norm(String(kv(s, 'tipo', 'tipoServicio', 'tipo_servicio') ?? ''))
      const hit = SVC_KEYS.find(([api]) => norm(api) === tipo)
      if (!hit) continue
      if (kv(s, 'danoParcial', 'dano_parcial')) svc[hit[1]].p = true
      if (kv(s, 'danoTotal', 'dano_total')) svc[hit[1]].t = true
    }
  }
  const SVC_OUT: Array<[string, string]> = [
    ['luz', 'sivLuz'], ['agua', 'sivAgua'], ['alcant', 'sivAlcant'], ['gas', 'sivGas'], ['telec', 'sivTelec']
  ]
  for (const [k, pre] of SVC_OUT) {
    r[`${pre}P`] = si(svc[k].p); r[`${pre}T`] = si(svc[k].t)
  }

  /* 7. Educación — en la tabla principal: flags booleans (OR; los nullable
     suspension/perdida/albergue cuentan null como No) + sumas de personas.
     El detalle por UE va en su pestaña y en la hoja del Excel */
  let ueP = false, ueT = false, susp = false, mat = false, alb = false, estu = 0, prof = 0, adm = 0, eduN = 0
  for (const loc of locals) {
    for (const u of docSec(loc, 'unidadesEducativas', 'unidades_educativas')) {
      eduN++
      if (kv(u, 'danoParcial', 'dano_parcial')) ueP = true
      if (kv(u, 'danoTotal', 'dano_total')) ueT = true
      if (kv(u, 'suspensionClases', 'suspension_clases')) susp = true
      if (kv(u, 'perdidaMaterial', 'perdida_material')) mat = true
      if (kv(u, 'funcionaAlbergue', 'funciona_albergue', 'albergue')) alb = true
      estu += n(kv(u, 'estudiantes')); prof += n(kv(u, 'profesores')); adm += n(kv(u, 'administrativos', 'administrativosAfectados', 'administrativos_afectados'))
    }
  }
  r.eduN = eduN
  r.eduParcial = si(ueP); r.eduTotal = si(ueT); r.eduSusp = si(susp); r.eduMaterial = si(mat); r.eduAlbergue = si(alb)
  r.eduEstudiantes = estu; r.eduProfesores = prof; r.eduAdmin = adm

  /* 8. Vivienda (enteros → suma). N° total de viviendas relevadas: si la API
     incluye la hija `viviendas[]` (tipo_dano TOTAL|PARCIAL) se cuenta esa; si
     no, parcial + total (el trigger del backend los hace equivalentes: 3 viv
     → 2T/1P). */
  let vivP = 0, vivT = 0, vivR = 0
  for (const loc of locals) {
    for (const v of docSec(loc, 'danosVivienda', 'danos_vivienda')) {
      const dp = n(kv(v, 'danoParcial', 'dano_parcial'))
      const dt = n(kv(v, 'danoTotal', 'dano_total'))
      vivP += dp; vivT += dt
      const hijas = Array.isArray(v.viviendas) ? v.viviendas.length : 0
      vivR += hijas || dp + dt
    }
  }
  r.viviendasRegistradas = vivR
  r.viviendaParcial = vivP; r.viviendaTotal = vivT

  /* 9. Agropecuario */
  let haA = 0, haP = 0, anA = 0, anM = 0, ipaP = 0, ipaT = 0
  for (const loc of locals) {
    for (const a of docSec(loc, 'danosAgricultura', 'danos_agricultura')) {
      haA += n(kv(a, 'hectareasAfectadas', 'hectareas_afectadas'))
      haP += n(kv(a, 'hectareasPerdidas', 'hectareas_perdidas'))
    }
    for (const p of docSec(loc, 'danosPecuarios', 'danos_pecuarios')) {
      anA += n(kv(p, 'animalesAfectados', 'animales_afectados'))
      anM += n(kv(p, 'animalesMuertos', 'animales_muertos'))
    }
    for (const p of docSec(loc, 'infraProductiva', 'infra_productiva')) {
      ipaP += n(kv(p, 'danoParcial', 'dano_parcial'))
      ipaT += n(kv(p, 'danoTotal', 'dano_total'))
    }
  }
  r.agriHasAfectadas = haA; r.agriHasPerdidas = haP
  r.pecAfectados = anA; r.pecMuertos = anM
  r.infraProdParcial = ipaP; r.infraProdTotal = ipaT

  /* 10. Protección: 8 grupos vulnerables (catálogo oficial de la API, ids 1-8;
     suma entre localidades) + flags (OR) */
  const prot = [1, 2, 3, 4, 5, 6, 7, 8].map(() => ({ m: 0, h: 0, t: 0 }))
  let apoyo = false, repos = false
  for (const loc of locals) {
    for (const p of docSec(loc, 'proteccion')) {
      const gid = Number(kv(p, 'idGrupoVulnerableCatalogo', 'id_grupo_vulnerable_catalogo', 'idGrupoVulnerable', 'id_grupo_vulnerable') ?? 0)
      if (gid >= 1 && gid <= 8) {
        prot[gid - 1].m += n(kv(p, 'mujeres')); prot[gid - 1].h += n(kv(p, 'hombres')); prot[gid - 1].t += n(kv(p, 'total'))
      }
      if (kv(p, 'apoyoPsicologico', 'apoyo_psicologico')) apoyo = true
      if (kv(p, 'reposicionDocumentos', 'reposicion_documentos')) repos = true
    }
  }
  prot.forEach((g, i) => {
    const [, pk] = PROT_GRUPOS[i]
    r[`${pk}M`] = g.m; r[`${pk}H`] = g.h; r[`${pk}T`] = g.t
  })
  r.protApoyo = si(apoyo); r.protReposicion = si(repos)

  /* 11. Necesidades humanitarias (OR por ítem) */
  const hum: Record<string, boolean> = {}
  HU_ITEMS.forEach(([, api]) => { hum[api] = false })
  for (const loc of locals) {
    const nh = docSec(loc, 'necesidadHumanitaria', 'necesidad_humanitaria')[0]
    if (!nh) continue
    for (const [, api] of HU_ITEMS) {
      const camel = api.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
      if (nh[api] || nh[camel]) hum[api] = true
    }
  }
  HU_ITEMS.forEach(([k, api]) => { r[k] = si(hum[api]) })

  /* Gestión */
  r.idEdan = Number(kv(e, 'idEdan', 'id_edan') ?? 0) || ''
  r.uuidEdan = safeStr(kv(e, 'uuidEdan', 'uuid_edan'))
  const ugr = e.usuarioUgr ?? e.usuario_ugr ?? {}
  r.ugrUsuario = safeStr(ugr.usuario ?? '')
  r.ugrNombre = safeStr(ugr.nombre ?? '')
  r.documentos = docsDe(e).length
  r._raw = e
  return r
}

const filasTabla = computed(() => props.edanes.map(resumenEdanFila))

function celdaTabla(v: any): string {
  if (v === null || v === undefined || v === '') return ''
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  return String(v)
}

function ordenarPor(col: string) {
  if (sortKey.value === col) sortAsc.value = !sortAsc.value
  else { sortKey.value = col; sortAsc.value = true }
  pagina.value = 1
}

const filasOrdenadas = computed(() => {
  const rows = [...filasTabla.value]
  if (!sortKey.value) return rows
  const k = sortKey.value
  rows.sort((a, b) => {
    const va = a[k]; const vb = b[k]
    if (typeof va === 'number' && typeof vb === 'number') return va - vb
    if (va == null) return 1
    if (vb == null) return -1
    return String(va).localeCompare(String(vb), 'es')
  })
  return sortAsc.value ? rows : rows.reverse()
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(tabFilas.value.length / tamPagina.value)))
const filasVisibles = computed(() => {
  const ini = (pagina.value - 1) * tamPagina.value
  return tabFilas.value.slice(ini, ini + tamPagina.value)
})
const rangoTexto = computed(() => {
  const t = tabFilas.value.length
  if (!t) return ''
  const ini = (pagina.value - 1) * tamPagina.value + 1
  return `Mostrando ${ini}–${Math.min(ini + tamPagina.value - 1, t)} de ${t.toLocaleString('es-BO')}`
})

watch(() => props.edanes, () => {
  if ((pagina.value - 1) * tamPagina.value >= tabFilas.value.length) pagina.value = 1
})
watch(tamPagina, () => { pagina.value = 1 })

/* ── Detalle 1:N por EDAN (pestañas en la web + hojas en el Excel) ── */

interface DetSeccion {
  /** clave del objeto devuelto por detalleEdan */
  k: string
  /** título descriptivo de la sección (pestaña) */
  t: string
  /** nombre de la hoja en el Excel */
  x: string
  /** [clave, etiqueta] — clave del objeto de fila y encabezado visible */
  cols: Array<[string, string]>
}

const DET_SECCIONES: DetSeccion[] = [
  { k: 'salud', t: '4. Salud — establecimientos (4.2 por localidad)', x: '4. Salud', cols: [
    ['nombre', 'Nombre Centro de Salud'], ['localidadCom', 'Localidad/Comunidad'], ['nivel', 'Nivel de Atención'],
    ['parcial', 'Daño Parcial'], ['total', 'Daño Total'], ['medicos', 'N° Médicos'], ['enfermeras', 'N° Enfermeras'], ['otros', 'N° Otros'],
    ['nsPersonas', 'Personas con atención inmediata (4.2)'], ['nsOtras', 'Otras necesidades (4.2)'], ['nsObs', 'Observaciones (4.2)']
  ] },
  { k: 'viales', t: '5.1 Daños en Infraestructura Vial', x: '5.1 Viales', cols: [
    ['localidad', 'Localidad'], ['tipo', 'Tipo'], ['tramo', 'Tramo'], ['kmParcial', 'Daño Parcial (Km)'], ['kmTotal', 'Daño Total (Km)'],
    ['nec', 'Necesidades Inmediatas'], ['obs', 'Observaciones']
  ] },
  { k: 'infra', t: '5.2 Daños en Infraestructura Pública', x: '5.2 Infra Públ.', cols: [
    ['localidad', 'Localidad'], ['comunidad', 'Comunidad'], ['tipo', 'Tipo de Estructura'],
    ['parcial', 'Daño Parcial'], ['total', 'Daño Total'], ['obs', 'Observaciones']
  ] },
  { k: 'servicios', t: '6. Servicios Básicos', x: '6. Servicios', cols: [
    ['localidad', 'Localidad'], ['servicio', 'Servicio'], ['parcial', 'Daño Parcial'], ['total', 'Daño Total'],
    ['nec', 'Necesidades Inmediatas'], ['obs', 'Observaciones']
  ] },
  { k: 'edu', t: '7. Impacto en Educación', x: '7. Educación', cols: [
    ['localidad', 'Localidad'], ['nombre', 'Establecimiento'], ['comunidad', 'Comunidad'],
    ['parcial', 'Daño Parcial'], ['total', 'Daño Total'], ['susp', 'Suspensión de Clases'], ['material', 'Pérdida de Material'], ['albergue', 'Funciona como Albergue'],
    ['estudiantes', 'N° Estudiantes'], ['profesores', 'N° Profesores'], ['administrativos', 'N° Administrativos'], ['obs', 'Observaciones']
  ] },
  { k: 'vivienda', t: '8. Impacto en Vivienda', x: '8. Vivienda', cols: [
    ['localidad', 'Localidad'], ['comunidad', 'Comunidad'], ['registradas', 'N° de Viviendas'], ['parcial', 'Viviendas Parcial'], ['total', 'Viviendas Total'],
    ['nec', 'Necesidades'], ['obs', 'Observaciones']
  ] },
  { k: 'agri', t: '9.1 Agricultura', x: '9.1 Agricultura', cols: [
    ['localidad', 'Localidad'], ['cultivo', 'Tipo de Cultivo'], ['haAfectadas', 'Has. Afectadas'], ['haPerdidas', 'Has. Perdidas'],
    ['nec', 'Necesidades'], ['obs', 'Observaciones']
  ] },
  { k: 'pec', t: '9.2 Pecuario', x: '9.2 Pecuario', cols: [
    ['localidad', 'Localidad'], ['especie', 'Especie'], ['raza', 'Raza'], ['afectados', 'Animales Afectados'], ['muertos', 'Animales Muertos'],
    ['nec', 'Necesidades'], ['obs', 'Observaciones']
  ] },
  { k: 'infraProd', t: '9.3 Infraestructura Productiva', x: '9.3 Infra Prod.', cols: [
    ['localidad', 'Localidad'], ['tipo', 'Tipo'], ['parcial', 'Parcial (N°)'], ['total', 'Total (N°)']
  ] },
  { k: 'prot', t: '10. Impacto en Protección', x: '10. Protección', cols: [
    ['localidad', 'Localidad'], ['grupo', 'Grupo vulnerable'], ['mujeres', 'Mujeres'], ['hombres', 'Hombres'], ['total', 'Total'],
    ['apoyo', 'Apoyo psicosocial'], ['repos', 'Reposición Documentos'], ['obs', 'Observaciones']
  ] },
  { k: 'hu', t: '11. Necesidades Humanitarias', x: '11. Necesidades Hum.', cols: [
    ['localidad', 'Localidad'], ['ayuda', 'Ayuda Humanitaria'], ['obs', 'Observación']
  ] },
  { k: 'coms', t: '12. Comunidades / Localidades del EDAN', x: '12. Comunidades', cols: [
    ['localidad', 'Localidad'], ['estado', 'Estado Localidad'], ['fechaLlenado', 'Fecha Llenado'], ['fechaEvento', 'Fecha Evento'],
    ['poblacion', 'Población Afectada'], ['familiasAfectadas', 'Familias Afectadas'], ['familiasDamnificadas', 'Familias Damnificadas']
  ] }
]

/**
 * Extrae las filas 1:N reales de cada sección del EDAN (una fila de salida por
 * fila de la API), con los mismos nombres de campo que la plantilla del PDF.
 */
function detalleEdan(e: any): Record<string, any[]> {
  const locals: any[] = Array.isArray(e.localidades) ? e.localidades : []
  const bool = (v: any) => (v ? 'Sí' : 'No')
  const num0 = (v: any) => { const x = Number(v); return Number.isFinite(x) ? x : 0 }
  const txt = (v: any) => String(v ?? '').trim()
  const salud: any[] = [], viales: any[] = [], infra: any[] = [], servicios: any[] = []
  const edu: any[] = [], vivienda: any[] = [], agri: any[] = [], pec: any[] = [], infraProd: any[] = []
  const prot: any[] = [], hu: any[] = [], coms: any[] = []

  for (const loc of locals) {
    const c = loc?.cabecera ?? {}
    const locNombre = txt(loc.localidad ?? c.localidad ?? '')
    const nsRow = docSec(loc, 'necesidadSalud', 'necesidad_salud', 'saludNecesidades', 'salud_necesidades')[0] ?? {}
    const nsPers = num0(kv(nsRow, 'numeroPersonas', 'numero_personas'))
    const nsOtras = txt(kv(nsRow, 'otrasNecesidades', 'otras_necesidades'))
    const nsObs = txt(kv(nsRow, 'observaciones'))

    const ests = docSec(loc, 'establecimientosSalud', 'establecimientos_salud', 'saludEstablecimientos', 'salud_establecimientos')
    for (const s of ests) {
      salud.push({
        nombre: txt(kv(s, 'nombreEstablecimiento', 'nombre_establecimiento', 'nombre')) || '—',
        // regla del modal PDF (edanFormularioHtml.ts:114): comunidad || localidad padre
        localidadCom: txt(kv(s, 'comunidad')) || locNombre,
        nivel: txt(kv(s, 'nivelAtencion', 'nivel_atencion')),
        parcial: bool(kv(s, 'danoParcial', 'dano_parcial')), total: bool(kv(s, 'danoTotal', 'dano_total')),
        medicos: num0(kv(s, 'medicosAfectados', 'medicos_afectados')),
        enfermeras: num0(kv(s, 'enfermerasAfectadas', 'enfermerasAfectados', 'enfermeras_afectadas', 'enfermeras_afectados')),
        otros: num0(kv(s, 'otrosAfectados', 'otros_afectados')),
        nsPersonas: nsPers, nsOtras, nsObs
      })
    }
    // 4.2 "de la mano con 4.1": localidad con necesidades pero sin establecimientos
    if (!ests.length && (nsPers || nsOtras || nsObs)) {
      salud.push({ nombre: '— (solo necesidades)', localidadCom: locNombre, nivel: '', parcial: 'No', total: 'No', medicos: 0, enfermeras: 0, otros: 0, nsPersonas: nsPers, nsOtras, nsObs })
    }

    for (const d of docSec(loc, 'danosViales', 'danos_viales')) {
      const km = num0(kv(d, 'kmDanio', 'kmDano', 'km_danio', 'km_dano'))
      let tipo = 'Vía de Acceso'
      if (kv(d, 'via')) tipo = 'Vía'; else if (kv(d, 'puente')) tipo = 'Puente'
      viales.push({
        localidad: locNombre, tipo, tramo: txt(kv(d, 'tramo')),
        kmParcial: kv(d, 'danoParcial', 'dano_parcial') ? km : '',
        kmTotal: kv(d, 'danoTotal', 'dano_total') ? km : '',
        nec: txt(kv(d, 'necesidadesInmediatas', 'necesidades_inmediatas')), obs: txt(kv(d, 'observaciones'))
      })
    }
    for (const d of docSec(loc, 'danosInfraPublica', 'danos_infra_publica')) {
      infra.push({
        localidad: locNombre, comunidad: txt(kv(d, 'comunidad')), tipo: txt(kv(d, 'tipoEstructura', 'tipo_estructura')),
        parcial: bool(kv(d, 'danoParcial', 'dano_parcial')), total: bool(kv(d, 'danoTotal', 'dano_total')), obs: txt(kv(d, 'observaciones'))
      })
    }
    const SVC_LABELS: Record<string, string> = {
      energia_electrica: 'Luz eléctrica', agua_potable: 'Agua Potable', alcantarillado: 'Alcantarillado',
      gas_domiciliario: 'Gas domiciliario', telecomunicaciones: 'Telecomunicaciones'
    }
    for (const s of docSec(loc, 'serviciosBasicos', 'servicios_basicos')) {
      const t = txt(kv(s, 'tipo', 'tipoServicio', 'tipo_servicio'))
      servicios.push({
        localidad: locNombre, servicio: SVC_LABELS[norm(t)] ?? t,
        parcial: bool(kv(s, 'danoParcial', 'dano_parcial')), total: bool(kv(s, 'danoTotal', 'dano_total')),
        nec: txt(kv(s, 'necesidadesInmediatas', 'necesidades_inmediatas')), obs: txt(kv(s, 'observaciones'))
      })
    }
    for (const u of docSec(loc, 'unidadesEducativas', 'unidades_educativas')) {
      edu.push({
        localidad: locNombre, nombre: txt(kv(u, 'nombreEstablecimiento', 'nombre_establecimiento', 'nombre')) || '—',
        comunidad: txt(kv(u, 'comunidad')) || locNombre,
        parcial: bool(kv(u, 'danoParcial', 'dano_parcial')), total: bool(kv(u, 'danoTotal', 'dano_total')),
        susp: bool(kv(u, 'suspensionClases', 'suspension_clases')), material: bool(kv(u, 'perdidaMaterial', 'perdida_material')),
        albergue: bool(kv(u, 'funcionaAlbergue', 'funciona_albergue', 'albergue')),
        estudiantes: num0(kv(u, 'estudiantes')), profesores: num0(kv(u, 'profesores')),
        administrativos: num0(kv(u, 'administrativos', 'administrativosAfectados', 'administrativos_afectados')),
        obs: txt(kv(u, 'observaciones'))
      })
    }
    for (const v of docSec(loc, 'danosVivienda', 'danos_vivienda')) {
      const dp = num0(kv(v, 'danoParcial', 'dano_parcial'))
      const dt = num0(kv(v, 'danoTotal', 'dano_total'))
      const hijas = Array.isArray(v.viviendas) ? v.viviendas.length : 0
      vivienda.push({
        localidad: locNombre, comunidad: txt(kv(v, 'comunidad')) || locNombre,
        registradas: hijas || dp + dt,
        parcial: dp, total: dt,
        nec: txt(kv(v, 'necesidadesInmediatas', 'necesidades_inmediatas')), obs: txt(kv(v, 'observaciones'))
      })
    }
    for (const a of docSec(loc, 'danosAgricultura', 'danos_agricultura')) {
      agri.push({
        localidad: locNombre, cultivo: txt(kv(a, 'tipoCultivo', 'tipo_cultivo', 'cultivo')),
        haAfectadas: num0(kv(a, 'hectareasAfectadas', 'hectareas_afectadas')), haPerdidas: num0(kv(a, 'hectareasPerdidas', 'hectareas_perdidas')),
        nec: txt(kv(a, 'necesidadesInmediatas', 'necesidades_inmediatas')), obs: txt(kv(a, 'observaciones'))
      })
    }
    for (const p of docSec(loc, 'danosPecuarios', 'danos_pecuarios')) {
      const esp = kv(p, 'especie')
      const espTxt = esp && typeof esp === 'object' ? txt(esp.nombre) : txt(esp)
      pec.push({
        localidad: locNombre, especie: espTxt, raza: txt(kv(p, 'raza')),
        afectados: num0(kv(p, 'animalesAfectados', 'animales_afectados')), muertos: num0(kv(p, 'animalesMuertos', 'animales_muertos')),
        nec: txt(kv(p, 'necesidadesInmediatas', 'necesidades_inmediatas')), obs: txt(kv(p, 'observaciones'))
      })
    }
    for (const p of docSec(loc, 'infraProductiva', 'infra_productiva')) {
      // sin `observaciones`: el schema InfraProductivaDoc solo trae tipo/dano_parcial/dano_total
      infraProd.push({
        localidad: locNombre, tipo: txt(kv(p, 'tipo')),
        parcial: num0(kv(p, 'danoParcial', 'dano_parcial')), total: num0(kv(p, 'danoTotal', 'dano_total'))
      })
    }
    /* 10. Protección: una fila por grupo vulnerable × localidad. El nombre real
       viene del objeto anidado `grupo` (GrupoVulnerableDoc); fallback = catálogo
       oficial ids 1-8, y si el id no está, se muestra tal cual (no se bota). */
    for (const p of docSec(loc, 'proteccion')) {
      const gid = Number(kv(p, 'idGrupoVulnerableCatalogo', 'id_grupo_vulnerable_catalogo', 'idGrupoVulnerable', 'id_grupo_vulnerable') ?? 0)
      const gObj = kv(p, 'grupo')
      const gName = (gObj && typeof gObj === 'object' ? txt(gObj.nombre ?? gObj.name) : txt(gObj))
        || (PROT_GRUPOS.find(([id]) => id === gid)?.[2] as string | undefined)
        || (gid ? `Grupo ${gid}` : '—')
      const mm = num0(kv(p, 'mujeres'))
      const hh = num0(kv(p, 'hombres'))
      prot.push({
        localidad: locNombre, grupo: gName,
        mujeres: mm, hombres: hh, total: num0(kv(p, 'total')) || mm + hh,
        apoyo: bool(kv(p, 'apoyoPsicologico', 'apoyo_psicologico')),
        repos: bool(kv(p, 'reposicionDocumentos', 'reposicion_documentos')),
        obs: txt(kv(p, 'observaciones'))
      })
    }
    /* 11. Necesidades humanitarias: una fila por ayuda marcada (1:1 por
       localidad; su obs_<item> solo viaja si el item es true, igual que el PDF) */
    const nhRow = docSec(loc, 'necesidadHumanitaria', 'necesidad_humanitaria')[0]
    if (nhRow) {
      for (const [, api, label] of HU_ITEMS) {
        const camel = api.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
        if (!nhRow[api] && !nhRow[camel]) continue
        const obsCamel = 'obs' + camel.charAt(0).toUpperCase() + camel.slice(1)
        hu.push({ localidad: locNombre, ayuda: label, obs: txt(kv(nhRow, 'obs_' + api, obsCamel)) })
      }
    }
    const est = kv(c, 'estadoLocalidad', 'estado_localidad') ?? kv(loc, 'estadoLocalidad', 'estado_localidad') ?? kv(c, 'edanLocalidadEstado', 'edan_localidad_estado')
    coms.push({
      localidad: locNombre || '—',
      estado: est && typeof est === 'object' ? txt(est.nombre) : est != null ? String(est) : '',
      fechaLlenado: formatFecha(txt(kv(c, 'fechaLlenado', 'fecha_llenado') ?? kv(loc, 'fechaLlenado', 'fecha_llenado'))),
      fechaEvento: formatFecha(txt(kv(c, 'fechaEvento', 'fecha_evento') ?? kv(loc, 'fechaEvento', 'fecha_evento'))),
      poblacion: num0(kv(c, 'totalPoblacionAfectada', 'total_poblacion_afectada') ?? kv(loc, 'totalPoblacionAfectada', 'total_poblacion_afectada')),
      familiasAfectadas: num0(kv(c, 'totalFamiliasAfectadas', 'total_familias_afectadas') ?? kv(loc, 'totalFamiliasAfectadas', 'total_familias_afectadas')),
      familiasDamnificadas: num0(kv(c, 'totalFamiliasDamnificadas', 'total_familias_damnificadas') ?? kv(loc, 'totalFamiliasDamnificadas', 'total_familias_damnificadas'))
    })
  }
  return { salud, viales, infra, servicios, edu, vivienda, agri, pec, infraProd, prot, hu, coms }
}

/* ── Pestañas: "Consolidado" (escalar) + una por sección 1:N (una fila por ítem) ── */
const tabActual = ref('consolidado')

/** Filas de la pestaña activa: consolidado → resumen escalar; sección → ítems 1:N. */
const tabFilas = computed(() => {
  if (tabActual.value === 'consolidado') return filasOrdenadas.value
  const sec = DET_SECCIONES.find((s) => s.k === tabActual.value)
  if (!sec) return filasOrdenadas.value
  const out: any[] = []
  for (const e of props.edanes) {
    const ctx = { codigo: codigo(e), idEdan: Number(kv(e, 'idEdan', 'id_edan') ?? 0) || '', municipio: municipio(e) }
    for (const rw of detalleEdan(e)[sec.k] ?? []) out.push({ ...ctx, ...rw })
  }
  if (!sortKey.value) return out
  const k = sortKey.value
  out.sort((a, b) => {
    const va = a[k]; const vb = b[k]
    if (typeof va === 'number' && typeof vb === 'number') return va - vb
    if (va == null) return 1
    if (vb == null) return -1
    return String(va).localeCompare(String(vb), 'es')
  })
  return sortAsc.value ? out : out.reverse()
})

/** Columnas visibles de la pestaña activa (contexto EDAN + campos de la sección). */
const tabColumnas = computed(() => {
  if (tabActual.value === 'consolidado') return columnasFlat.value
  const sec = DET_SECCIONES.find((s) => s.k === tabActual.value)
  if (!sec) return columnasFlat.value
  const esNum = (l: string) =>
    /(^N°|°\)|\(Km|Km\.\)|Has\.|Animales|Médicos|Enfermeras|^Otros$|Población|^Familias|Estudiantes|Profesores|Administrativos|Personas|Viviendas|Parcial \(N°\)|Total \(N°\)|Fallecid|Herid|Desaparecid|^Mujeres$|^Hombres$|^Total$)/.test(l)
  return [
    { k: 'codigo', l: 'Código EDAN' },
    { k: 'idEdan', l: 'ID', n: true },
    { k: 'municipio', l: 'Municipio' },
    ...sec.cols.map(([k, l]) => ({ k, l, n: esNum(l) || undefined }))
  ]
})

/** Nº de filas 1:N por pestaña (respeta los filtros activos). */
const tabCounts = computed(() => {
  const m: Record<string, number> = {}
  DET_SECCIONES.forEach((s) => { m[s.k] = 0 })
  for (const e of props.edanes) {
    const d = detalleEdan(e)
    for (const s of DET_SECCIONES) m[s.k] += (d[s.k] ?? []).length
  }
  return m
})

watch(tabActual, () => { sortKey.value = ''; sortAsc.value = true; pagina.value = 1 })
watch(() => props.edanes, () => { tabActual.value = 'consolidado' })

function descargarExcel() {
  const flat = columnasFlat.value
  if (!flat.length || !filasOrdenadas.value.length) return
  const wb = XLSX.utils.book_new()

  /* Hoja 1 — 1 fila por EDAN (escalares) con doble encabezado combinado */
  const h1: any[] = []
  const h2: string[] = []
  const merges: any[] = []
  let c = 0
  for (const g of GRUPOS_TABLA) {
    h1.push(`Sección ${g.t}`)
    for (let i = 1; i < g.cols.length; i++) h1.push('')
    merges.push({ s: { r: 0, c }, e: { r: 0, c: c + g.cols.length - 1 } })
    h2.push(...g.cols.map((x) => x.l))
    c += g.cols.length
  }
  const cel = (v: any) => (typeof v === 'boolean' ? (v ? 'Sí' : 'No') : v ?? '')
  const aoa: any[][] = [h1, h2]
  for (const fila of filasOrdenadas.value) aoa.push(flat.map((col) => cel(fila[col.k])))
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!merges'] = merges
  ws['!cols'] = flat.map((col) => (col.w ? { wch: 42 } : { wch: Math.min(30, Math.max(9, col.l.length + 2)) }))
  XLSX.utils.book_append_sheet(wb, ws, 'EDAN principal')

  /* Hojas de detalle 1:N — una fila por ítem; el Código EDAN se repite */
  const bucket: Record<string, any[]> = {}
  DET_SECCIONES.forEach((s) => { bucket[s.x] = [] })
  for (const fila of filasOrdenadas.value) {
    const raw = (fila as any)._raw
    if (!raw) continue
    const d = detalleEdan(raw)
    for (const s of DET_SECCIONES) {
      for (const rw of d[s.k] ?? []) bucket[s.x].push({ codigo: fila.codigo, idEdan: fila.idEdan, municipio: fila.municipio, ...rw })
    }
  }
  /* Una hoja por pestaña visible — SIEMPRE, aunque la sección no tenga
     ítems en el filtro actual (la hoja queda solo con encabezados), para
     que el Excel espeje exactamente la barra de tabs. */
  for (const s of DET_SECCIONES) {
    const rows = bucket[s.x]
    const keys = ['codigo', 'idEdan', 'municipio', ...s.cols.map(([k]) => k)]
    const head = ['Código EDAN', 'ID', 'Municipio', ...s.cols.map(([, l]) => l)]
    const w: any[][] = [head, ...rows.map((rw) => keys.map((k) => cel(rw[k])))]
    const ws2 = XLSX.utils.aoa_to_sheet(w)
    ws2['!cols'] = head.map((h) => ({ wch: Math.min(36, Math.max(10, String(h).length + 2)) }))
    XLSX.utils.book_append_sheet(wb, ws2, s.x)
  }
  XLSX.writeFile(wb, `EDAN_principal_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

</script>

<style scoped>
.btn-excel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid #bbf7d0;
  border-radius: var(--radius);
  background: #f0fdf4;
  color: #15803d;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: var(--transition);
}
.btn-excel:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; }
.btn-excel:disabled { opacity: 0.45; cursor: not-allowed; }

.tabla-wrap {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.tabla-scroll { overflow: auto; max-height: 640px; }
.tabla-edan { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.tabla-edan thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f8fafc;
  border-bottom: 2px solid var(--gray-200);
  padding: 9px 12px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--gray-500);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}
.tabla-edan thead th:hover { color: var(--primary); background: #eff6ff; }
.tabla-edan thead th.th-ord { color: var(--primary); }
.ord-flecha { font-size: 9px; }
.tabla-edan tbody td {
  padding: 8px 12px;
  border-bottom: 1px solid #f1f5f9;
  color: var(--gray-800);
  white-space: nowrap;
}
.tabla-edan tbody tr { cursor: default; }
.tabla-edan tbody tr:hover { background: #f8fafc; }

/* Encabezado en dos niveles (grupos del PDF + columnas) */
.tabla-edan thead tr.grupo-row th {
  top: 0;
  z-index: 4;
  background: var(--gray-800, #1f2937);
  color: #fff;
  text-align: center;
  padding: 5px 10px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  border-right: 1px solid rgba(255, 255, 255, 0.18);
  border-bottom: 1px solid rgba(255, 255, 255, 0.25);
  cursor: default;
}
.tabla-edan thead tr.grupo-row th:hover { color: #fff; background: var(--gray-800, #1f2937); }
.tabla-edan thead tr.cols-row th { top: 26px; }
.tabla-edan thead th.th-num { text-align: right; }
.tabla-edan tbody td.td-num { text-align: right; font-variant-numeric: tabular-nums; }
.tabla-edan th.sticky-col { left: 0; z-index: 5; }
.tabla-edan td.sticky-col {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--white);
  font-weight: 600;
  box-shadow: 1px 0 0 var(--gray-200);
}
.tabla-edan tbody tr:hover td.sticky-col { background: #f8fafc; }

/* pestañas de secciones 1:N */
.tabs-bar {
  display: flex;
  flex-wrap: nowrap;
  gap: 2px;
  padding: 8px 10px 0;
  border-bottom: 2px solid var(--gray-200);
  background: #f8fafc;
  overflow-x: auto;
  scrollbar-width: thin;
}
.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  margin-bottom: -2px;
}
.tab-btn:hover { color: var(--gray-800); background: #eef2f7; }
.tab-btn.active {
  background: var(--white);
  color: var(--primary);
  border-color: var(--gray-200);
  box-shadow: inset 0 2px 0 var(--primary);
}
.tab-n {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}
.tab-btn.active .tab-n { background: var(--primary); color: #fff; }
.tabla-edan thead tr.cols-row.solo th { top: 0; }
.tabla-pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-top: 1px solid var(--gray-200);
  background: #f8fafc;
}
.pie-rango { font-size: 12px; color: var(--gray-500); font-weight: 500; }
.pag { display: flex; align-items: center; gap: 6px; }
.pag-tam {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gray-500);
}
.pag-select {
  padding: 4px 6px;
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  font-size: 12px;
  background: var(--white);
  color: var(--gray-700);
  cursor: pointer;
}
.tpg {
  width: 28px; height: 28px;
  border: 1px solid var(--gray-200);
  border-radius: 7px;
  background: var(--white);
  cursor: pointer;
  font-size: 13px;
  color: var(--gray-600);
}
.tpg:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.tpg:disabled { opacity: 0.4; cursor: not-allowed; }
.tpg-info { font-size: 12px; font-weight: 700; color: var(--gray-700); padding: 0 6px; }
</style>
