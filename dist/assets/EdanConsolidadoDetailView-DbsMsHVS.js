const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/config-JH1uyW9x.js","assets/rolldown-runtime-QTnfLwEv.js"])))=>i.map(i=>d[i]);
import{D as e,I as t,K as n,L as r,M as i,Q as a,R as o,T as s,_t as c,c as l,d as u,g as d,h as f,i as p,k as m,l as h,m as g,p as _,s as v,t as y,u as b,vt as x,w as S,yt as C}from"./_plugin-vue_export-helper-CB4DQ27b.js";import{c as w,d as T,s as E}from"./runtime-dom.esm-bundler-J3IaKcSO.js";import{d as D,o as ee}from"./config-JH1uyW9x.js";import{B as te,M as ne,V as re,f as ie}from"./index-BdRmmCHH.js";import{t as ae}from"./edanLocalidades-BQV9U_5x.js";import{n as oe,r as O}from"./edanV2-C-yeP0sj.js";import{i as se,n as ce,r as le,t as ue}from"./edanGrupos-Cje6BrEd.js";import{a as de}from"./fechas-C_Ox2O-G.js";import{t as fe}from"./catalogos-c61ECsP2.js";import{t as pe}from"./RidaPdfVerModal-BQXrmzm0.js";import{a as me,i as k,r as A}from"./repositorio-Cz1K0zsA.js";import{n as he,t as ge}from"./firmaDigital-CFYuiX6D.js";import{t as j}from"./ManualModal-CDT2Brpa.js";import{t as _e}from"./usuarios-CXOJbnO7.js";import{t as ve}from"./useEstadosEdan-BT2jN6Kz.js";import{t as ye}from"./EdanPdfPreview-DKOV2F7Q.js";import{t as be}from"./FotogramaEvidencia-B7opTaz1.js";import{i as xe,r as Se,t as Ce}from"./fotosEdan-CZ5A16kI.js";import{i as we}from"./fotoItems-DzoKIfA8.js";var Te=`<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generador Formulario EDAN Bolivia - PDF Oficial</title>
    <!-- Tailwind CSS -->
    <script src="__BASE_URL__vendor-edan/js/tailwind.js"><\/script>
    <!-- Vue 3 CDN -->
    <script src="__BASE_URL__vendor-edan/js/vue.global.js"><\/script>
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="__BASE_URL__vendor-edan/css/fontawesome.min.css">
    <!-- html2pdf.js for direct PDF download -->
    <script src="__BASE_URL__vendor-edan/js/html2pdf.bundle.min.js"><\/script>

    <style>
        @import url('__BASE_URL__vendor-edan/css/roboto.css');

        body {
            font-family: 'Roboto', sans-serif;
            background-color: #334155;
            color: #0f172a;
        }

        .edan-document {
            font-family: 'Roboto Condensed', 'Roboto', sans-serif;
        }

        /* Printable Sheet Styling */
        .page-sheet {
            width: 215.9mm;
            min-height: 279mm;
            padding: 8mm 10mm;
            margin: 0 auto 24px auto;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        /* Flujo controlado por JS: las secciones viven aquí, se miden y se empaquetan en hojas carta */
        #edan-flow-host {
            width: 215.9mm;
            margin: 0 auto;
            padding: 8mm 10mm;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            display: block;
        }
        #edan-flow-host > div {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        /* Hojas reales generadas por JS: altura fija carta para que html2pdf calcule las páginas */
        .edan-dyn-page {
            height: 279.4mm;
            min-height: 0;
        }
        .page-sheet > .edan-page-content,
        .edan-dyn-page .edan-page-content {
            flex: 1 1 auto;
            min-height: 0;
        }
        .edan-dyn-page .edan-page-footer {
            margin-top: 8px;
        }

        /* Durante la exportación se elimina el espaciado entre hojas para que html2pdf
           alinee cada hoja = 1 página sin bandas ni cortes */
        #pdf-container.is-exporting .page-sheet {
            margin: 0 auto !important;
        }
        #pdf-container.is-exporting .edan-dyn-page,
        #pdf-container.is-exporting .page-sheet {
            height: 279.4mm !important;
            min-height: 279.4mm !important;
        }

        /* Exact Orange Palette for EDAN Bolivia */
        .bg-edan-orange {
            background-color: #E67E22 !important;
        }
        .text-edan-orange {
            color: #E67E22 !important;
        }
        .border-edan-orange {
            border-color: #E67E22 !important;
        }
        .bg-edan-light-orange {
            background-color: #FFF7ED !important;
        }
        .text-edan-orange-dark {
            color: #000000 !important;
        }

        /* ═══ Variables globales: ENUNCIADO vs RESPUESTA ═══ */
        :root {
            --edan-enunciado-color: #475569;
            --edan-enunciado-size: 8.5pt;
            --edan-respuesta-color: #000000;
            --edan-respuesta-size: 9pt;
            --edan-table-border-color: #94a3b8;
            --edan-encabezado-bg: #FBEAD9;
        }

        /* Form Table Grid lines */
        .edan-table {
            border-collapse: collapse;
            width: 100%;
            font-size: 8.5pt;
        }
        .edan-table th, .edan-table td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 2.5px 4px;
            vertical-align: middle;
        }
        .edan-table th {
            background-color: var(--edan-encabezado-bg);
            color: var(--edan-enunciado-color);
            font-weight: 700;
            text-align: center;
        }
        .edan-table td {
            color: var(--edan-respuesta-color);
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }
        .edan-table td.edan-vacio {
            height: 14px;
        }
        .edan-table tr.fila-prueba td {
            height: 14px;
        }
        .edan-table td.edan-parent-td {
            padding: 8px 10px;
        }
        /* Enunciados (rótulos) se mantienen; las respuestas se normalizan:
           negrita, semibold, tamaños grandes y colores de daño → texto normal negro */
        .edan-table td.font-bold,
        .edan-table td.font-semibold {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        .edan-table td.text-amber-700,
        .edan-table td.text-rose-700 {
            color: var(--edan-respuesta-color) !important;
        }
        .edan-table td.bg-slate-50 {
            background-color: #FAFBFC;
            color: #334155;
            font-size: var(--edan-enunciado-size);
            font-weight: 700;
            text-align: right;
            padding-right: 8px;
        }
        .edan-table td.text-\\[7\\.5pt\\] {
            font-size: 7.5pt;
            font-weight: 400;
        }

        /* Tabla del encabezado (título + código EDAN) */
        .edan-header-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-header-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 8px;
            vertical-align: middle;
        }
        /* Codigo EDAN en la cabecera: negrita garantizada (html2canvas) */
        .edan-codigo-valor {
            font-family: Roboto, 'Segoe UI', Arial, sans-serif;
            font-weight: 700 !important;
            font-synthesis: weight;
        }
        .edan-titulo-doc {
            font-size: 9.5pt !important;
            font-weight: 800 !important;
            text-transform: uppercase;
            letter-spacing: -0.01em;
            line-height: 1.2;
            color: #000000 !important;
        }

        /* Tabla excepción (Responsable): sin fondo naranja ni bordes */
        .edan-plain-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-plain-tabla th {
            border: none;
            padding: 4px 6px;
            vertical-align: middle;
            background: transparent;
            font-weight: 700;
            font-size: 8pt;
            color: #334155;
            text-align: center;
        }
        .edan-plain-tabla th.edan-th-nombre {
            font-size: 8pt !important;
        }
        .edan-plain-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 6px;
            vertical-align: middle;
            color: #000000;
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }

        /* Compact print field text */
        .field-label {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-subtitle {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-value {
            font-size: var(--edan-respuesta-size);
            color: var(--edan-respuesta-color);
            font-weight: 400;
        }
        .field-value.font-bold,
        .field-value.font-semibold,
        .field-value.text-base {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        /* Valores del bloque "Responsable" → texto normal negro */
        .respuesta {
            font-size: var(--edan-respuesta-size) !important;
            color: var(--edan-respuesta-color) !important;
            font-weight: 400 !important;
        }

        /* Checkbox styling */
        .edan-checkbox {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 13px;
            height: 13px;
            border: 1.5px solid #000;
            font-weight: bold;
            font-size: 9pt;
            line-height: 1;
        }

        /* Print media overrides */
        @media print {
            @page {
                size: letter portrait;
                margin: 0;
            }
            body {
                background: white !important;
                padding: 0 !important;
            }
            .no-print {
                display: none !important;
            }
            .page-sheet {
                width: 100% !important;
                min-height: 279mm !important;
                height: auto !important;
                max-height: none !important;
                padding: 6mm 8mm !important;
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always !important;
                page-break-inside: auto !important;
            }
            .page-sheet:last-child {
                page-break-after: auto !important;
            }
            #edan-flow-host > div {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .edan-dyn-page {
                height: 279.4mm !important;
                min-height: 279.4mm !important;
                max-height: none !important;
                padding: 8mm 10mm !important;
                page-break-after: always !important;
                overflow: visible !important;
            }
            .edan-dyn-page .edan-page-content,
            .edan-dyn-page .edan-page-footer {
                page-break-inside: avoid !important;
            }
            .edan-table {
                page-break-inside: auto !important;
            }
            .edan-table tr {
                page-break-inside: avoid !important;
            }
        }
    </style>
</head>
<body class="min-h-screen">
    <div id="app" class="flex flex-col min-h-screen">

        <!-- TOP TOOLBAR (NO-PRINT) -->
        <header class="no-print bg-slate-900 text-white border-b border-slate-700 sticky top-0 z-50 shadow-md">
            <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-lg bg-edan-orange flex items-center justify-center font-bold text-lg shadow">
                        <i class="fa-solid fa-file-pdf"></i>
                    </div>
                    <div>
                        <h1 class="font-bold text-base md:text-lg leading-tight">Generador EDAN Bolivia - Vista PDF</h1>
                        <p class="text-xs text-slate-400">Evaluación de Daños y Análisis de Necesidades (Formulario Oficial)</p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <!-- Zoom controls -->
                    <div class="flex items-center bg-slate-800 rounded border border-slate-700 px-1">
                        <button @click="zoomOut" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Reducir"><i class="fa-solid fa-minus"></i></button>
                        <span class="text-xs px-2 text-slate-300 font-mono">{{ Math.round(zoomLevel * 100) }}%</span>
                        <button @click="zoomIn" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Aumentar"><i class="fa-solid fa-plus"></i></button>
                    </div>

                </div>
            </div>
        </header>

        <div class="flex-1 flex overflow-hidden">

            <!-- DOCUMENT CANVAS PREVIEW CONTAINER -->
            <main class="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center bg-slate-700">
                <div class="edan-document transition-transform origin-top" :style="{ transform: \`scale(\${zoomLevel})\` }" id="pdf-container">

                    <!-- PAGE 1 OF 4 -->
                    <div class="page-sheet" id="edan-page1-sheet">
                        <div id="edan-page1-body" class="edan-page-content">
                            <!-- Header Bar / Logos -->
                            <div class="border-b-2 border-black pb-1 mb-2 edan-sheet-header">
                                <!-- Fila 1: logos -->
                                <div class="flex items-center justify-between">
                                    <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-12 w-12 object-contain">
                                    <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-14 w-14 object-contain mx-auto">
                                    <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-12 w-12 object-contain">
                                </div>
                                <!-- Fila 2: título + código EDAN -->
                                <table class="edan-header-tabla mt-1">
                                    <tr>
                                        <td class="w-[62%]">
                                            <span class="edan-titulo-doc">EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES (EDAN)</span>
                                        </td>
                                        <td class="w-[38%] text-center">
                                            <span class="text-slate-700 font-bold text-[8.5pt]">Código EDAN: </span>
                                            <span class="edan-codigo-valor text-[11pt] text-slate-900">{{ edanData.data?.codigo_edan || 'S/C' }}</span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 1. DATOS GENERALES -->
                            <div class="mb-2 edan-block">
                                <table class="edan-table">
                                    <tr>
                                        <td class="edan-parent-td">
                                            <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                                1. DATOS GENERALES
                                            </div>

                                            <div class="flex gap-1 mt-1">
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Departamento:</td>
                                            <td>{{ edanData.data?.departamento?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Provincia:</td>
                                            <td>{{ edanData.data?.provincia?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Municipio:</td>
                                            <td>{{ edanData.data?.municipio?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">N° Localidades afectadas:</td>
                                            <td class="text-center">{{ edanData.data?.num_localidades || 0 }}</td>
                                        </tr>
                                    </table>
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50" style="text-align: center;" colspan="2">Nombre del alcalde municipal</td>
                                            <td class="bg-slate-50" style="text-align: center;">Celular</td>
                                        </tr>
                                        <tr>
                                            <td style="text-align: center;" colspan="2">{{ edanData.data?.usuario_alcalde?.nombre || edanData.data?.alc_nombre || 'Sin registrar' }}</td>
                                            <td style="text-align: center;">{{ edanData.data?.usuario_alcalde?.celular || edanData.data?.alc_celular || '---' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha llenado formulario</td>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha evento adverso</td>
                                            <td class="bg-slate-50 w-[30%]" style="text-align: center;">Hora evento adverso</td>
                                        </tr>
                                        <tr>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_llenado) }}</td>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_evento) }}</td>
                                            <td class="w-[30%]" style="text-align: center;">{{ edanData.data?.hora_evento || '--:--' }}</td>
                                        </tr>
                                    </table>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA
                                </div>
                                <table class="edan-table">
                                    <tbody>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.1. Total Población Afectada:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_poblacion_afectada || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.2. Total de Familias Afectadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_afectadas || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.3. Total de Familias damnificadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_damnificadas || 0 }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 3. INFORMACIÓN DEL MUNICIPIO AFECTADO -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    3. INFORMACIÓN DEL MUNICIPIO AFECTADO
                                </div>

                                <!-- 3.1. Tipo de Evento Adverso -->
                                <div class="mb-2">
                                    <p class="field-subtitle mb-1">3.1. Tipo de Evento Adverso.</p>
                                    <table class="edan-table">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Evento:</td>
                                            <td>{{ activeEvent?.nombre || '----------------' }}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>

                                <!-- 3.2. Impacto en la Población por el Desastre o Emergencia -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 0)">
                                    <p class="field-subtitle mb-1">3.2. Impacto en la Población por el Desastre o Emergencia.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Grupo Etario</th>
                                                <th class="w-[15%]">Nro. Fallecidos</th>
                                                <th class="w-[15%]">Nro. Heridos</th>
                                                <th class="w-[15%]">Nro. Desaparecidos</th>
                                                <th class="w-[25%]">Observaciones:</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="group in populationImpactData" :key="group.id">
                                                <td class="font-medium bg-slate-50">{{ group.nombre }}</td>
                                                <td class="text-center font-bold">{{ group.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ group.heridos }}</td>
                                                <td class="text-center font-bold">{{ group.desaparecidos }}</td>
                                                <td class="text-[7.5pt]">{{ group.observaciones }}</td>
                                            </tr>
                                            <tr class="font-bold bg-slate-100" style="border-top: 2px solid #64748b; border-bottom: 2px solid #64748b;">
                                                <td class="bg-slate-100 font-bold text-center">TOTAL</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.heridos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.desaparecidos }}</td>
                                                <td class="bg-slate-100"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 3.3. Necesidades en Primera Respuesta -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 1)">
                                    <p class="field-subtitle mb-1">3.3. Necesidades en Primera Respuesta</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[35%]">Equipo</th>
                                                <th class="w-[25%]">Requerimiento (Si/No)</th>
                                                <th class="w-[40%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="req in firstResponseReqs" :key="req.name">
                                                <td class="font-medium bg-slate-50">{{ req.name }}</td>
                                                <td class="text-center font-bold">
                                                    <span :class="req.value ? 'text-black' : 'text-slate-400'">{{ req.value ? 'SI' : 'NO' }}</span>
                                                </td>
                                                <td class="text-[7.5pt]">{{ req.obs }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </td>
                                </tr>
                            </table>
                                </div>

                            <!-- 4. SALUD -->
                            <div class="mb-2 edan-block" v-if="grupoActivo(1)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    4. SALUD
                                </div>

                                <!-- 4.1 Daños en Servicios de Salud -->
                                <div class="mb-2" v-if="seccionActiva(1, 0)">
                                    <p class="field-subtitle mb-1">4.1. Daños en Servicios de Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[22%]">Nombre del Establecimiento de Salud</th>
                                                <th rowspan="2" class="w-[18%]">Localidad/Comunidad</th>
                                                <th colspan="3" class="w-[18%]">Nivel de Atención</th>
                                                <th rowspan="2" class="w-[8%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="3" class="w-[22%]">Personal de Salud Afectado</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">1er</th>
                                                <th class="w-[6%]">2do</th>
                                                <th class="w-[6%]">3er</th>
                                                <th class="w-[7%]">N° Med.</th>
                                                <th class="w-[7%]">N° Enf.</th>
                                                <th class="w-[8%]">N° Otros</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in healthServicesList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.localidad }}</td>
        <td class="text-center">{{ item.nivel1 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel2 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel3 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.medicos || 0 }}</td>
        <td class="text-center">{{ item.enfermeras || 0 }}</td>
        <td class="text-center">{{ item.otros || 0 }}</td>
    </tr>
    <tr v-if="healthServicesList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 4.2 Necesidades en Salud -->
                                <div v-if="seccionActiva(1, 1) && isSaludRelevantEvent">
                                    <p class="field-subtitle mb-1">4.2 Necesidades en Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[22%]">Localidad / Comunidad</th>
                                                <th colspan="4" class="w-[28%]">Botiquín (Nro. Personas que requieren atención inmediata)</th>
                                                <th rowspan="2" class="w-[25%]">Otras Necesidades</th>
                                                <th rowspan="2" class="w-[25%]">Observaciones</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[7%]">Incendio</th>
                                                <th class="w-[7%]">Inundación</th>
                                                <th class="w-[7%]">Sequia</th>
                                                <th class="w-[7%]">Otras</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, index) in healthNeedsList" :key="item.id_edan_localidad ?? index">
                                                <td class="font-medium bg-slate-50">{{ item.localidad }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'incendio' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'inundacion' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'sequia' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'otras' ? item.personas : 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.otras_necesidades || 'Ninguna' }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones || '' }}</td>
                                            </tr>
                                            <tr v-if="healthNeedsList.length === 0" class="empty"><td colspan="7"></td></tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>
                        </div>

                        <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                            <div class="text-[7pt] text-slate-500 font-mono">
                                Código EDAN: {{ edanData.data?.codigo_edan || 'S/C' }}
                            </div>
                            <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                            <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                                <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                            </div>
                        </div>

                        </div>

                    <!-- SECCIONES DE IMPACTO (5-12): JS las mide y las empaqueta en hojas carta -->
                    <div id="edan-flow-host">

                            <!-- 5. IMPACTO EN INFRAESTRUCTURAS -->
                            <div class="mb-3" v-if="grupoActivo(2)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    5. IMPACTO EN INFRAESTRUCTURAS
                                </div>

                                <!-- 5.1 Daños en Infraestructura Vial -->
                                <div class="mb-2" v-if="seccionActiva(2, 0)">
                                    <p class="field-subtitle mb-1">5.1 Daños en Infraestructura Vial.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[22%]">Vias de Acceso/Puentes</th>
                                                <th class="w-[20%]">Tramo Loc./Loc.</th>
                                                <th class="w-[12%]">Daño Parcial (Km.)</th>
                                                <th class="w-[12%]">Daño Total (Km.)</th>
                                                <th class="w-[17%]">Necesidades Inmediatas</th>
                                                <th class="w-[17%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in vialDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.via ? 'Vía de Acceso' : (item.puente ? 'Puente' : 'Camino Principal') }}</td>
        <td>{{ item.tramo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? item.km_danio : '-' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? item.km_danio : '-' }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="vialDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 5.2 Daños en Infraestructura Pública -->
                                <div v-if="seccionActiva(2, 1)">
                                    <p class="field-subtitle mb-1">5.2 Daños en Infraestructura Pública.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Localidad / Comunidad</th>
                                                <th class="w-[25%]">Tipo de Estructura</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[21%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in publicInfraList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="font-semibold">{{ item.tipo_estructura }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="publicInfraList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 6. IMPACTO EN SERVICIOS BÁSICOS -->
                            <div class="mb-3" v-if="grupoActivo(3)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    6. IMPACTO EN SERVICIOS BÁSICOS
                                </div>
                                <div v-if="seccionActiva(3, 0)">
                                    <p class="field-subtitle mb-1">6.1. Daño en Servicios Básicos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[25%]">Descripción</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[26%]">Necesidades Inmediatas</th>
                                                <th class="w-[25%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="srv in basicServicesData" :key="srv.key">
                                                <td class="font-medium bg-slate-50">{{ srv.name }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_parcial ? 'X' : '' }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_total ? 'X' : '' }}</td>
                                                <td class="text-[7.5pt]">{{ srv.necesidades }}</td>
                                                <td class="text-[7.5pt]">{{ srv.observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 7. IMPACTO EN EDUCACIÓN -->
                            <div class="mb-3" v-if="grupoActivo(4)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    7. IMPACTO EN EDUCACIÓN
                                </div>

                                <!-- 7.1 Daños en Unidades Educativas -->
                                <div class="mb-2" v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.1. Daños en Unidades Educativas.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[25%]">Nombre del Establecimiento Educativo</th>
                                                <th rowspan="2" class="w-[20%]">Comunidad</th>
                                                <th rowspan="2" class="w-[9%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="2" class="w-[12%]">Suspensión de clases</th>
                                                <th colspan="2" class="w-[12%]">Se perdió material ed.</th>
                                                <th colspan="2" class="w-[10%]">Funciona albergue</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[5%]">SI</th>
                                                <th class="w-[5%]">NO</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationDamageList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ item.funciona_albergue ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.funciona_albergue ? 'X' : '' }}</td>
    </tr>
    <tr v-if="educationDamageList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 7.2 Afectación a Alumnos, Profesores y Administrativos -->
                                <div v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.2. Afectación a Alumnos, Profesores y Administrativos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Establecimiento Educativo</th>
                                                <th class="w-[15%]">N° Estudiantes</th>
                                                <th class="w-[15%]">N° Profesores</th>
                                                <th class="w-[15%]">N° Adminis.</th>
                                                <th class="w-[10%]">Total afectados</th>
                                                <th class="w-[15%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationPeopleList" :key="idx">
        <td>{{ item.nombre }}</td>
        <td class="text-center">{{ item.estudiantes || 0 }}</td>
        <td class="text-center">{{ item.profesores || 0 }}</td>
        <td class="text-center">{{ item.administrativos || 0 }}</td>
        <td class="text-center font-bold">{{ (item.estudiantes || 0) + (item.profesores || 0) + (item.administrativos || 0) }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="educationPeopleList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 8. IMPACTO EN VIVIENDA -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(5)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    8. IMPACTO EN VIVIENDA
                                </div>
                                <p class="field-subtitle mb-1">8.1. Daños en Vivienda.</p>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[30%]">Comunidad</th>
                                            <th class="w-[18%]">N° Viviendas Daño Parcial</th>
                                            <th class="w-[18%]">N° Viviendas Daño Total</th>
                                            <th class="w-[17%]">Necesidades Inmediatas</th>
                                            <th class="w-[17%]">Observaciones</th>
                                        </tr>
                                    </thead>
<tbody>
    <tr v-for="(item, idx) in housingDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.comunidad }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.dano_total || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="housingDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 9. IMPACTO AGROPECUARIO -->
                            <div class="mb-3" v-if="grupoActivo(6)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    9. IMPACTO AGROPECUARIO
                                </div>

                                <!-- 9.1 Daños y Necesidades en Agricultura -->
                                <div class="mb-2" v-if="seccionActiva(6, 0)">
                                    <p class="field-subtitle mb-1">9.1. Daños y Necesidades en Agricultura.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Tipo Cultivo</th>
                                                <th class="w-[15%]">Has. Afectadas</th>
                                                <th class="w-[15%]">Has. Perdidas</th>
                                                <th class="w-[20%]">Necesidades Inmediatas</th>
                                                <th class="w-[20%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, idx) in agricultureDamageList" :key="idx">
                                                <td class="text-center">{{ idx + 1 }}</td>
                                                <td class="font-semibold">{{ item.tipo_cultivo }}</td>
                                                <td class="text-center font-bold text-amber-700">{{ item.hectareas_afectadas || 0 }}</td>
                                                <td class="text-center font-bold text-rose-700">{{ item.hectareas_perdidas || 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones }}</td>
                                            </tr>
                                            <tr v-if="agricultureDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
                                            <tr v-if="agricultureDamageList.length > 0" class="bg-slate-100 font-bold">
                                                <td colspan="2" class="text-right uppercase px-2">TOTAL Has.</td>
                                                <td class="text-center text-amber-800">{{ totalAgriAfectadas }}</td>
                                                <td class="text-center text-rose-800">{{ totalAgriPerdidas }}</td>
                                                <td colspan="2"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 9.2 Daños y Necesidades Pecuarias & 9.3 Infraestructura Productiva -->
                                    <div class="mb-2" v-if="seccionActiva(6, 1)">
                                        <p class="field-subtitle mb-1">9.2. Daños y Necesidades Pecuarias.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[25%]">Tipo (Especie)</th>
                                                    <th class="w-[18%]">Raza</th>
                                                    <th class="w-[18%]">N° Animales Afectados</th>
                                                    <th class="w-[18%]">N° Animales Muertos</th>
                                                    <th class="w-[21%]">Necesidades Inmediatas</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in livestockDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.especie?.nombre || item.tipo || 'Especie' }}</td>
        <td>{{ item.raza || 'Criolla' }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.animales_afectados || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.animales_muertos || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
    </tr>
    <tr v-if="livestockDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                        </table>
                                    </div>

                                    <div class="mb-2" v-if="seccionActiva(6, 2)">
                                        <p class="field-subtitle mb-1">9.3. Daño Infra. Productiva.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[40%]">Tipo</th>
                                                    <th class="w-[30%]">N° Daño Parcial</th>
                                                    <th class="w-[30%]">N° Daño Total</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in productiveInfraList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.tipo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold">{{ item.dano_total || 0 }}</td>
    </tr>
    <tr v-if="productiveInfraList.length === 0" class="empty"><td colspan="3"></td></tr>
</tbody>
                                        </table>
                                    </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 10. IMPACTO EN PROTECCIÓN -->
                            <div class="mb-3" v-if="grupoActivo(7)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    10. IMPACTO EN PROTECCIÓN
                                </div>
                                <div v-if="seccionActiva(7, 0)">
                                    <p class="field-subtitle mb-1">10.1. Necesidades de Protección.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[4%]">N°</th>
                                                <th class="w-[28%]">Población en situación de mayor vulnerabilidad</th>
                                                <th class="w-[10%]">N° Mujeres</th>
                                                <th class="w-[10%]">N° Hombres</th>
                                                <th class="w-[8%]">Total</th>
                                                <th class="w-[12%]">Apoyo Psicosocial</th>
                                                <th class="w-[14%]">Necesidad Reposición Doc.</th>
                                                <th class="w-[14%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(vun, idx) in protectionCatalog" :key="vun.id">
                                                <td class="text-center font-bold bg-slate-50">{{ idx + 1 }}</td>
                                                <td class="font-medium bg-slate-50">{{ vun.nombre }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).mujeres }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).hombres }}</td>
                                                <td class="text-center font-bold bg-slate-100">{{ getProtectionGroupData(vun.id).total }}</td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).apoyo ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).apoyo ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).reposicion ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).reposicion ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-[7.5pt]">{{ getProtectionGroupData(vun.id).observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 11. NECESIDADES HUMANITARIAS -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(8)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    11. NECESIDADES HUMANITARIAS
                                </div>
                                <div v-if="humanitarianItemsLeft.length > 0 || humanitarianItemsRight.length > 0">
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[1%] whitespace-nowrap">Ayuda Humanitaria</th>
                                                <th class="w-[1%] whitespace-nowrap">SI</th>
                                                <th>Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, i) in humanitarianItemsLeft" :key="'L' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                            <tr v-for="(item, i) in humanitarianItemsRight" :key="'R' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS -->
                            <div class="mb-4">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS
                                </div>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[5%]">N°</th>
                                            <th class="w-[95%]">Com./Loc./Barrio</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-if="affectedLocalitiesList.length === 0" class="empty"><td colspan="2"></td></tr>
                                        <tr v-for="(l, i) in affectedLocalitiesList" :key="i">
                                            <td class="text-center font-bold bg-slate-50">{{ i + 1 }}</td>
                                            <td>{{ l?.nombre || l?.etiqueta_lugar || l?.etiqueta || '' }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <div class="mb-4">
                                <table class="edan-plain-tabla">
                                    <thead>
                                        <tr>
                                            <th class="whitespace-nowrap edan-th-nombre">Nombre y apellido del responsable de llenar el formulario:</th>
                                            <th class="whitespace-nowrap">Cargo:</th>
                                            <th class="whitespace-nowrap">Fono / Celular:</th>
                                            <th class="whitespace-nowrap">Correo electrónico:</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.nombre }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.cargo }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.celular }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.correo }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <!-- DECLARACIÓN JURADA DISCLAIMER BANNER -->
                            <div class="p-2 text-center text-[7.5pt] uppercase leading-snug bg-white text-slate-900 mb-4" style="border: 0.3px solid var(--edan-table-border-color);">
                                EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO
                            </div>
                    </div>

                </div>
            </main>
        </div>
    </div>

    <script>
        // Datos EDAN inyectados por SINAGER-SAT
        const initialJsonSample = __EDAN_DATA_JSON__;

        const { createApp, ref, computed, onMounted, nextTick } = Vue;

        createApp({
            setup() {
                const edanData = ref(initialJsonSample);
                const zoomLevel = ref(0.95);
                const isGeneratingPdf = ref(false);

                // Catalogs
                const catalogEvents = computed(() => {
                    const lista = edanData.value.data?.catalogo_eventos;
                    return (Array.isArray(lista) && lista.length) ? lista : [];
                });

                // Catálogo fijo de respaldo (debe espejar PROTECCION_CATALOGO de
                // edanFormularioHtml.ts; solo se usa si 'contenido.proteccion' no llega).
                const PROTECTION_FALLBACK = [
                    { id: 1, nombre: 'Niñas y niños 0-5 años' },
                    { id: 2, nombre: 'Niñas y niños 6-12 años' },
                    { id: 3, nombre: 'Adolescentes' },
                    { id: 4, nombre: 'Mujeres lactantes' },
                    { id: 5, nombre: 'Mujeres embarazadas' },
                    { id: 6, nombre: 'Adultos mayores' },
                    { id: 7, nombre: 'Personas con discapacidad' },
                    { id: 8, nombre: 'Personas con enfermedad crónica' }
                ];
                // Fuente única: las filas de la tabla 10.1 salen del agregado
                // (contenido.proteccion) para no desincronizar catálogo y datos.
                const protectionCatalog = computed(() => {
                    const pre = edanData.value.data?.contenido?.proteccion;
                    if (Array.isArray(pre) && pre.length) return pre.map((g) => ({ id: g.id, nombre: g.nombre }));
                    return PROTECTION_FALLBACK;
                });

                // Zoom controls
                const zoomIn = () => { if (zoomLevel.value < 1.4) zoomLevel.value += 0.05; };
                const zoomOut = () => { if (zoomLevel.value > 0.5) zoomLevel.value -= 0.05; };

                // Date Formatter
                const formatDate = (str) => {
                    if (!str) return '----/--/--';
                    const parts = str.split('T')[0].split('-');
                    if (parts.length === 3) return \`\${parts[2]}/\${parts[1]}/\${parts[0]}\`;
                    return str;
                };

                // 3.1 Event Check
                const isEventTypeActive = (evt) => {
                    const currentEvt = edanData.value.data?.tipo_evento?.nombre?.toUpperCase() || '';
                    return String(evt?.nombre || evt || '').toUpperCase() === currentEvt;
                };

                const activeEvent = computed(() => {
                    const hit = catalogEvents.value.find((e) => isEventTypeActive(e));
                    if (hit) return hit;
                    const nombre = edanData.value.data?.tipo_evento?.nombre || '';
                    return nombre ? { id_tipo_evento: 0, nombre } : null;
                });

                // 3.2 Population Impact (pre-agregado en edanFormularioHtml.ts)
                const populationImpactData = computed(() => edanData.value.data?.contenido?.impacto_poblacion || []);;
                const populationImpactTotals = computed(() => {
                    const rows = populationImpactData.value;
                    const sum = (k) => rows.reduce((acc, g) => acc + (Number(g[k]) || 0), 0);
                    return { fallecidos: sum('fallecidos'), heridos: sum('heridos'), desaparecidos: sum('desaparecidos') };
                });

                // 3.3 First Response (pre-agregado)
                const firstResponseReqs = computed(() => edanData.value.data?.contenido?.primera_respuesta || []);

                // 4. Health (pre-agregado)
                const healthServicesList = computed(() => edanData.value.data?.contenido?.danos_salud || []);

                const healthNeedsList = computed(() => edanData.value.data?.contenido?.necesidad_salud || []);

                const isSaludRelevantEvent = computed(() => {
                    if (modoPrueba.value) return true;
                    const evt = edanData.value.data?.tipo_evento?.nombre || '';
                    return /INCENDIO|INUNDACION|SEQUIA/i.test(evt);
                });

                // 5. Infrastructure (pre-agregado)
                const vialDamageList = computed(() => edanData.value.data?.contenido?.danos_viales || []);

                const publicInfraList = computed(() => edanData.value.data?.contenido?.danos_infra_publica || []);

                // 6. Basic Services (pre-agregado)
                const basicServicesData = computed(() => edanData.value.data?.contenido?.servicios_basicos || []);

                // 7. Education (pre-agregado)
                const educationDamageList = computed(() => edanData.value.data?.contenido?.unidades_educativas || []);

                const educationPeopleList = computed(() => edanData.value.data?.contenido?.afectacion_educacion || []);

                // 8. Housing (pre-agregado)
                const housingDamageList = computed(() => edanData.value.data?.contenido?.danos_vivienda || []);

                // 9. Agriculture & Livestock (pre-agregado)
                const agricultureDamageList = computed(() => edanData.value.data?.contenido?.danos_agricultura || []);

                const totalAgriAfectadas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_afectadas || 0);
                const totalAgriPerdidas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_perdidas || 0);

                const livestockDamageList = computed(() => edanData.value.data?.contenido?.danos_pecuarios || []);

                const productiveInfraList = computed(() => edanData.value.data?.contenido?.infra_productiva || []);

                // 10. Protection Data Matcher (pre-agregado)
                const protectionData = computed(() => edanData.value.data?.contenido?.proteccion || []);
                const getProtectionGroupData = (catId) => {
                    const found = (edanData.value.data?.contenido?.proteccion || []).find(p => p.id === catId);
                    return found || { mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, observaciones: '' };
                };

                // 11. Humanitarian Needs Split (pre-agregado)
                const humanitarianItemsLeft = computed(() => edanData.value.data?.contenido?.humanitarias_izq || []);

                const humanitarianItemsRight = computed(() => edanData.value.data?.contenido?.humanitarias_der || []);

                // 12. Affected Localities List (pre-agregado)
                const affectedLocalitiesList = computed(() => edanData.value.data?.contenido?.localidades || []);

                // Responsable de llenado del formulario
                const responsableUgr = computed(() => {
                    const u = edanData.value.data?.usuario_ugr || {};
                    return {
                        nombre: u.nombre || '---------------------------------',
                        cargo: u.cargo || 'UGR Municipal',
                        celular: u.celular || '----------',
                        correo: u.correo || 'Sin correo registrado'
                    };
                });

                // Matriz de grupos: controla qué bloques del formulario se muestran
                const matriz = computed(() => edanData.value.data?.matriz || { grupos: [] });
                // modoPrueba (lo inyecta el padre en \`data.modoPrueba\`): muestra TODAS las secciones
                // y rellena las tablas vacías con 3 filas en blanco.
                const modoPrueba = ref(Boolean(edanData.value.data?.modoPrueba));
                const grupoActivo = (idx) => modoPrueba.value || Boolean(matriz.value.grupos[idx]?.activo);
                const seccionActiva = (grupoIdx, seccionIdx) => modoPrueba.value || Boolean(matriz.value.grupos?.[grupoIdx]?.secciones?.[seccionIdx]?.activo);

                // ── Modo prueba: inyecta filas en blanco en las tablas sin datos ──
                const FILAS_PRUEBA = 3;
                const columnasReales = (tbl) => {
                    const thead = tbl.querySelector(':scope > thead');
                    if (thead) {
                        let cols = 0;
                        thead.querySelectorAll(':scope > tr').forEach((tr) => {
                            let w = 0;
                            tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                                w += Number(cell.getAttribute('colspan')) || 1;
                            });
                            if (w > cols) cols = w;
                        });
                        if (cols > 0) return cols;
                    }
                    const tr = tbl.querySelector(':scope > tbody > tr');
                    let w = 0;
                    if (tr) tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                        w += Number(cell.getAttribute('colspan')) || 1;
                    });
                    return w;
                };
                const rellenarTablasVacias = () => {
                    document.querySelectorAll('#app table.edan-table').forEach((tbl) => {
                        const tbody = tbl.querySelector(':scope > tbody');
                        if (!tbody) return;
                        const filas = Array.from(tbody.querySelectorAll(':scope > tr'));
                        if (filas.some((tr) => !tr.classList.contains('empty'))) return;
                        filas.forEach((tr) => tr.remove());
                        const cols = columnasReales(tbl);
                        if (cols < 1) return;
                        for (let i = 0; i < FILAS_PRUEBA; i++) {
                            const tr = document.createElement('tr');
                            tr.className = 'fila-prueba';
                            for (let c = 0; c < cols; c++) tr.appendChild(document.createElement('td'));
                            tbody.appendChild(tr);
                        }
                    });
                };

                // ── Paginación ROBUSTA: mide las secciones reales y las empaqueta en hojas carta ──
                const MM_TO_PX = 96 / 25.4;
                const PAGE_MM = 279.4;
                const PAD_T_MM = 8;
                const PAD_B_MM = 8;
                const SAFE_PX = 6;
                const OVERFLOW_TOL = 2;
                const BOTTOM_SAFE_PX = 10;
                const sheetHeaderHtml = \`
                    <div class="border-b-2 border-black pb-1 mb-2">
                        <div class="flex items-center justify-between">
                            <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-10 w-10 object-contain">
                            <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-12 w-12 object-contain">
                            <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-10 w-10 object-contain">
                        </div>
                    </div>\`;
                const sheetFooterHtml = (code, fecha) => \`
                    <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                        <div class="text-[7pt] text-slate-500 font-mono">
                            Código EDAN: \${code}
                        </div>
                        <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                        <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                            <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                        </div>
                    </div>\`;

                let flowBlocksSnapshot = null;
                let flowPaginated = false;
                let paginateRunning = false;
                let pdfExportReady = false;

                window.__edanPdfReady = false;

                const waitForAssets = async () => {
                    const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
                    if (document.fonts?.ready) { try { await Promise.race([document.fonts.ready, timeout(4000)]); } catch { } }
                    const imgs = Array.from(document.images);
                    await Promise.all(imgs.map((i) => {
                        if (!i.decode) return Promise.resolve();
                        try { return Promise.race([i.decode(), timeout(4000)]); } catch { return Promise.resolve(); }
                    }));
                };

                const paginateFlow = () => {
                    if (paginateRunning) return;
                    paginateRunning = true;
                    pdfExportReady = false;
                    window.__edanPdfReady = false;
                    try {
                    const container = document.getElementById('pdf-container');
                    const host = document.getElementById('edan-flow-host');
                    const page1 = document.getElementById('edan-page1-sheet');
                    const page1Body = document.getElementById('edan-page1-body');
                    if (!container || !host || !page1 || !page1Body) return;

                    // Idempotente: eliminar hojas generadas y restaurar los bloques originales para re-medir
                    container.querySelectorAll('.edan-dyn-page').forEach((p) => p.remove());
                    host.style.display = 'block';
                    if (flowBlocksSnapshot) {
                        const hdr = page1Body.querySelector('.edan-sheet-header');
                        Array.from(page1Body.children).filter((el) => el !== hdr).forEach((el) => el.remove());
                        flowBlocksSnapshot.forEach((b) => {
                            if (b.container === 'page1') page1Body.appendChild(b.el);
                            else host.appendChild(b.el);
                        });
                    } else {
                        flowBlocksSnapshot = Array.from(page1Body.children)
                            .filter((el) => !el.classList.contains('edan-sheet-header'))
                            .map((el) => ({ el, container: 'page1' }))
                            .concat(Array.from(host.children).map((el) => ({ el, container: 'flow' })));
                    }

                    // Hoja 1 con altura fija = misma que las hojas generadas (1 hoja = 1 página)
                    page1.style.height = '279.4mm';

                    const code = edanData.value.data?.codigo_edan || 'S/C';
                    const fecha = new Date().toLocaleDateString('es-BO');

                    const makeSheet = (secs) => {
                        const sheet = document.createElement('div');
                        sheet.className = 'page-sheet edan-dyn-page';
                        sheet.style.pageBreakAfter = 'always';
                        sheet.insertAdjacentHTML('beforeend', sheetHeaderHtml);
                        const content = document.createElement('div');
                        content.className = 'edan-page-content';
                        secs.forEach((sec) => content.appendChild(sec));
                        sheet.appendChild(content);
                        sheet.insertAdjacentHTML('beforeend', sheetFooterHtml(code, fecha));
                        return { sheet, content };
                    };

                    const measure = (el) => {
                        if (!el) return 0;
                        const cs = getComputedStyle(el);
                        return el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
                    };

                    // Probe: alto REAL de contenido disponible dentro de una hoja (descuenta header/footer)
                    const probe = makeSheet([]);
                    probe.sheet.style.cssText += ';position:absolute;visibility:hidden;left:-99999px;top:0;pointer-events:none;';
                    document.body.appendChild(probe.sheet);
                    let availPx = probe.content.clientHeight;
                    if (!availPx || availPx < 200) {
                        const full = Math.floor(PAGE_MM * MM_TO_PX);
                        const pad = Math.floor((PAD_T_MM + PAD_B_MM) * MM_TO_PX);
                        const headerH = probe.sheet.firstElementChild?.offsetHeight || 80;
                        const footerH = probe.sheet.querySelector('.edan-page-footer')?.offsetHeight || 60;
                        availPx = full - pad - headerH - footerH;
                    }
                    availPx = Math.max(200, availPx - SAFE_PX - BOTTOM_SAFE_PX);
                    document.body.removeChild(probe.sheet);

                    // Dividir una sección que excede una hoja moviendo filas del tbody más largo.
                    // Trabaja sobre un CLONE al empaquetar (los originales del snapshot quedan intactos,
                    // así la re-paginación es idempotente); en reparación recibe el nodo ya situado.
                    const splitSection = (sec) => {
                        if (measure(sec) <= availPx) return [sec];
                        const tables = Array.from(sec.querySelectorAll('table'));
                        let targetIdx = -1;
                        let maxRows = 1;
                        tables.forEach((t, i) => {
                            const n = t.tBodies[0]?.rows.length || 0;
                            if (n > maxRows) { maxRows = n; targetIdx = i; }
                        });
                        if (targetIdx === -1) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        const tbody = tables[targetIdx].tBodies[0];
                        const cont = sec.cloneNode(true);
                        const cloneTbody = cont.querySelectorAll('table')[targetIdx].tBodies[0];
                        cloneTbody.innerHTML = '';
                        while (tbody.rows.length > 1 && measure(sec) > availPx) {
                            const lastRow = tbody.rows[tbody.rows.length - 1];
                            tbody.removeChild(lastRow);
                            cloneTbody.insertBefore(lastRow, cloneTbody.firstChild);
                        }
                        if (cloneTbody.rows.length === 0) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        return [sec, ...splitSection(cont)];
                    };

                    const sections = flowBlocksSnapshot.filter((b) => (b.el.offsetHeight || 0) > 0);
                    if (!sections.length) {
                        page1.style.pageBreakAfter = 'auto';
                        host.style.display = 'none';
                        flowPaginated = false;
                        return;
                    }

                    // Empaquetado avaro sobre TODOS los bloques (hoja 1 + flujo) en orden DOM.
                    // availPx ya reserva BOTTOM_SAFE_PX: una tabla "cerca del borde" pasa entera
                    // a la siguiente hoja en vez de quedar recortada.
                    const used = new Set();
                    const pages = [];
                    let cur = [];
                    let curH = 0;
                    const flush = () => { if (cur.length) { pages.push(cur); cur = []; curH = 0; } };

                    for (const entry of sections) {
                        const el = entry.el;
                        const h = measure(el);
                        if (h <= availPx) {
                            if (cur.length && curH + h > availPx) flush();
                            cur.push(el);
                            used.add(el);
                            curH += h;
                        } else {
                            flush();
                            const pieces = splitSection(el.cloneNode(true));
                            for (const piece of pieces) {
                                const ph = measure(piece);
                                if (cur.length && curH + ph > availPx) flush();
                                cur.push(piece);
                                used.add(piece);
                                curH += ph;
                            }
                        }
                    }
                    flush();

                    // Primera hoja = hoja 1 (bloques tras el header); el resto son hojas generadas
                    const headerEl = page1Body.querySelector('.edan-sheet-header');
                    Array.from(page1Body.children)
                        .filter((el) => el !== headerEl)
                        .forEach((el) => el.remove());

                    const allSheets = [{ content: page1Body, sheet: page1 }];
                    let lastInserted = page1;
                    pages.forEach((group, idx) => {
                        if (idx === 0) {
                            group.forEach((sec) => page1Body.appendChild(sec));
                        } else {
                            const s = makeSheet(group);
                            lastInserted.insertAdjacentElement('afterend', s.sheet);
                            lastInserted = s.sheet;
                            allSheets.push(s);
                        }
                    });

                    // Descartar originales sobrantes (los divididos quedaron reemplazados por clones)
                    [...page1Body.children].forEach((el) => { if (el !== headerEl && !used.has(el)) el.remove(); });
                    [...host.children].forEach((el) => { if (!used.has(el)) el.remove(); });

                    // Reparación: ninguna hoja (incluida la 1) puede desbordar su contenido.
                    // >1 hijo → mover el último; 1 hijo → intentar dividirlo.
                    let repaired = true;
                    let guard = 0;
                    while (repaired && guard < 30) {
                        repaired = false;
                        guard++;
                        for (let i = 0; i < allSheets.length; i++) {
                            const content = allSheets[i].content;
                            if (content.scrollHeight <= content.clientHeight + OVERFLOW_TOL) continue;
                            if (content.children.length > 1) {
                                const moved = content.lastElementChild;
                                let target = allSheets[i + 1];
                                if (!target) {
                                    target = makeSheet([]);
                                    allSheets[i].sheet.insertAdjacentElement('afterend', target.sheet);
                                    allSheets.splice(i + 1, 0, target);
                                }
                                target.content.insertBefore(moved, target.content.firstChild);
                                repaired = true;
                            } else if (content.children.length === 1) {
                                const only = content.firstElementChild;
                                if (!only) continue;
                                const pieces = splitSection(only);
                                if (pieces.length > 1) {
                                    content.innerHTML = '';
                                    content.appendChild(pieces[0]);
                                    let insertAfter = allSheets[i].sheet;
                                    for (let k = 1; k < pieces.length; k++) {
                                        const ns = makeSheet([]);
                                        ns.content.appendChild(pieces[k]);
                                        insertAfter.insertAdjacentElement('afterend', ns.sheet);
                                        insertAfter = ns.sheet;
                                        allSheets.splice(i + k, 0, ns);
                                    }
                                    repaired = true;
                                } else {
                                    only.style.pageBreakInside = 'auto';
                                    only.style.breakInside = 'auto';
                                }
                            }
                        }
                    }

                    // Control de saltos: sin hoja blanca al final
                    if (allSheets.length > 1) {
                        page1.style.pageBreakAfter = 'always';
                        allSheets[allSheets.length - 1].sheet.style.pageBreakAfter = 'auto';
                    } else {
                        page1.style.pageBreakAfter = 'auto';
                    }

                    // Contador de páginas (centrado en el pie): "N de TOTAL"
                    const totalPages = allSheets.length;
                    allSheets.forEach((s, i) => {
                        const counter = s.sheet.querySelector('.edan-page-counter');
                        if (counter) counter.textContent = \`\${i + 1} de \${totalPages}\`;
                    });

                    host.style.display = 'none';
                    flowPaginated = true;
                    pdfExportReady = true;
                    window.__edanPdfReady = true;
                    } finally {
                        paginateRunning = false;
                    }
                };

                onMounted(() => {
                    nextTick(() => {
                        if (modoPrueba.value) rellenarTablasVacias();
                        paginateFlow();
                    });
                    if (document.fonts?.ready) document.fonts.ready.then(() => paginateFlow());
                    window.addEventListener('load', paginateFlow);
                    window.addEventListener('resize', () => { if (flowPaginated && !isGeneratingPdf.value) paginateFlow(); });
                });

                // Print PDF directly
                const printPDF = () => {
                    window.print();
                };

                const downloadPDF = async () => {
                    isGeneratingPdf.value = true;
                    let originalTransform = '';
                    try {
                        await waitForAssets();
                        await new Promise((r) => requestAnimationFrame(r));
                        paginateFlow();
                        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const element = document.getElementById('pdf-container');
                        originalTransform = element.style.transform;
                        element.style.transform = 'none';
                        element.classList.add('is-exporting');

                        const opt = {
                            margin: 0,
                            filename: \`EDAN_\${edanData.value.data?.codigo_edan?.replace(/\\//g, '-') || 'Bolivia'}.pdf\`,
                            image: { type: 'jpeg', quality: 0.98 },
                            html2canvas: { scale: 2, useCORS: true, logging: false },
                            jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
                            pagebreak: { mode: [], avoid: ['tr'] }
                        };

                        await html2pdf().set(opt).from(element).save();
                    } catch (err) {
                        console.error('PDF Generation Error:', err);
                    } finally {
                        const el = document.getElementById('pdf-container');
                        if (el) {
                            el.classList.remove('is-exporting');
                            el.style.transform = originalTransform;
                        }
                        isGeneratingPdf.value = false;
                    }
                };

                window.__edanDownloadPDF = downloadPDF;
                window.__edanIsGenerating = isGeneratingPdf;

                return {
                    edanData,
                    zoomLevel,
                    isGeneratingPdf,
                    catalogEvents,
                    protectionCatalog,
                    protectionData,
                    zoomIn,
                    zoomOut,
                    formatDate,
                    isEventTypeActive,
                    activeEvent,
                    populationImpactData,
                    populationImpactTotals,
                    firstResponseReqs,
                    healthServicesList,
                    healthNeedsList,
                    isSaludRelevantEvent,
                    vialDamageList,
                    publicInfraList,
                    basicServicesData,
                    educationDamageList,
                    educationPeopleList,
                    housingDamageList,
                    agricultureDamageList,
                    totalAgriAfectadas,
                    totalAgriPerdidas,
                    livestockDamageList,
                    productiveInfraList,
                    getProtectionGroupData,
                    humanitarianItemsLeft,
                    humanitarianItemsRight,
                    affectedLocalitiesList,
                    responsableUgr,
                    matriz,
                    grupoActivo,
                    seccionActiva,
                    printPDF,
                    downloadPDF
                };
            }
        }).mount('#app');
    <\/script>
</body>
</html>`,Ee=`__EDAN_DATA_JSON__`;function De(){if(!`<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generador Formulario EDAN Bolivia - PDF Oficial</title>
    <!-- Tailwind CSS -->
    <script src="__BASE_URL__vendor-edan/js/tailwind.js"><\/script>
    <!-- Vue 3 CDN -->
    <script src="__BASE_URL__vendor-edan/js/vue.global.js"><\/script>
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="__BASE_URL__vendor-edan/css/fontawesome.min.css">
    <!-- html2pdf.js for direct PDF download -->
    <script src="__BASE_URL__vendor-edan/js/html2pdf.bundle.min.js"><\/script>

    <style>
        @import url('__BASE_URL__vendor-edan/css/roboto.css');

        body {
            font-family: 'Roboto', sans-serif;
            background-color: #334155;
            color: #0f172a;
        }

        .edan-document {
            font-family: 'Roboto Condensed', 'Roboto', sans-serif;
        }

        /* Printable Sheet Styling */
        .page-sheet {
            width: 215.9mm;
            min-height: 279mm;
            padding: 8mm 10mm;
            margin: 0 auto 24px auto;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        /* Flujo controlado por JS: las secciones viven aquí, se miden y se empaquetan en hojas carta */
        #edan-flow-host {
            width: 215.9mm;
            margin: 0 auto;
            padding: 8mm 10mm;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            display: block;
        }
        #edan-flow-host > div {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        /* Hojas reales generadas por JS: altura fija carta para que html2pdf calcule las páginas */
        .edan-dyn-page {
            height: 279.4mm;
            min-height: 0;
        }
        .page-sheet > .edan-page-content,
        .edan-dyn-page .edan-page-content {
            flex: 1 1 auto;
            min-height: 0;
        }
        .edan-dyn-page .edan-page-footer {
            margin-top: 8px;
        }

        /* Durante la exportación se elimina el espaciado entre hojas para que html2pdf
           alinee cada hoja = 1 página sin bandas ni cortes */
        #pdf-container.is-exporting .page-sheet {
            margin: 0 auto !important;
        }
        #pdf-container.is-exporting .edan-dyn-page,
        #pdf-container.is-exporting .page-sheet {
            height: 279.4mm !important;
            min-height: 279.4mm !important;
        }

        /* Exact Orange Palette for EDAN Bolivia */
        .bg-edan-orange {
            background-color: #E67E22 !important;
        }
        .text-edan-orange {
            color: #E67E22 !important;
        }
        .border-edan-orange {
            border-color: #E67E22 !important;
        }
        .bg-edan-light-orange {
            background-color: #FFF7ED !important;
        }
        .text-edan-orange-dark {
            color: #000000 !important;
        }

        /* ═══ Variables globales: ENUNCIADO vs RESPUESTA ═══ */
        :root {
            --edan-enunciado-color: #475569;
            --edan-enunciado-size: 8.5pt;
            --edan-respuesta-color: #000000;
            --edan-respuesta-size: 9pt;
            --edan-table-border-color: #94a3b8;
            --edan-encabezado-bg: #FBEAD9;
        }

        /* Form Table Grid lines */
        .edan-table {
            border-collapse: collapse;
            width: 100%;
            font-size: 8.5pt;
        }
        .edan-table th, .edan-table td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 2.5px 4px;
            vertical-align: middle;
        }
        .edan-table th {
            background-color: var(--edan-encabezado-bg);
            color: var(--edan-enunciado-color);
            font-weight: 700;
            text-align: center;
        }
        .edan-table td {
            color: var(--edan-respuesta-color);
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }
        .edan-table td.edan-vacio {
            height: 14px;
        }
        .edan-table tr.fila-prueba td {
            height: 14px;
        }
        .edan-table td.edan-parent-td {
            padding: 8px 10px;
        }
        /* Enunciados (rótulos) se mantienen; las respuestas se normalizan:
           negrita, semibold, tamaños grandes y colores de daño → texto normal negro */
        .edan-table td.font-bold,
        .edan-table td.font-semibold {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        .edan-table td.text-amber-700,
        .edan-table td.text-rose-700 {
            color: var(--edan-respuesta-color) !important;
        }
        .edan-table td.bg-slate-50 {
            background-color: #FAFBFC;
            color: #334155;
            font-size: var(--edan-enunciado-size);
            font-weight: 700;
            text-align: right;
            padding-right: 8px;
        }
        .edan-table td.text-\\[7\\.5pt\\] {
            font-size: 7.5pt;
            font-weight: 400;
        }

        /* Tabla del encabezado (título + código EDAN) */
        .edan-header-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-header-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 8px;
            vertical-align: middle;
        }
        /* Codigo EDAN en la cabecera: negrita garantizada (html2canvas) */
        .edan-codigo-valor {
            font-family: Roboto, 'Segoe UI', Arial, sans-serif;
            font-weight: 700 !important;
            font-synthesis: weight;
        }
        .edan-titulo-doc {
            font-size: 9.5pt !important;
            font-weight: 800 !important;
            text-transform: uppercase;
            letter-spacing: -0.01em;
            line-height: 1.2;
            color: #000000 !important;
        }

        /* Tabla excepción (Responsable): sin fondo naranja ni bordes */
        .edan-plain-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-plain-tabla th {
            border: none;
            padding: 4px 6px;
            vertical-align: middle;
            background: transparent;
            font-weight: 700;
            font-size: 8pt;
            color: #334155;
            text-align: center;
        }
        .edan-plain-tabla th.edan-th-nombre {
            font-size: 8pt !important;
        }
        .edan-plain-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 6px;
            vertical-align: middle;
            color: #000000;
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }

        /* Compact print field text */
        .field-label {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-subtitle {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-value {
            font-size: var(--edan-respuesta-size);
            color: var(--edan-respuesta-color);
            font-weight: 400;
        }
        .field-value.font-bold,
        .field-value.font-semibold,
        .field-value.text-base {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        /* Valores del bloque "Responsable" → texto normal negro */
        .respuesta {
            font-size: var(--edan-respuesta-size) !important;
            color: var(--edan-respuesta-color) !important;
            font-weight: 400 !important;
        }

        /* Checkbox styling */
        .edan-checkbox {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 13px;
            height: 13px;
            border: 1.5px solid #000;
            font-weight: bold;
            font-size: 9pt;
            line-height: 1;
        }

        /* Print media overrides */
        @media print {
            @page {
                size: letter portrait;
                margin: 0;
            }
            body {
                background: white !important;
                padding: 0 !important;
            }
            .no-print {
                display: none !important;
            }
            .page-sheet {
                width: 100% !important;
                min-height: 279mm !important;
                height: auto !important;
                max-height: none !important;
                padding: 6mm 8mm !important;
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always !important;
                page-break-inside: auto !important;
            }
            .page-sheet:last-child {
                page-break-after: auto !important;
            }
            #edan-flow-host > div {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .edan-dyn-page {
                height: 279.4mm !important;
                min-height: 279.4mm !important;
                max-height: none !important;
                padding: 8mm 10mm !important;
                page-break-after: always !important;
                overflow: visible !important;
            }
            .edan-dyn-page .edan-page-content,
            .edan-dyn-page .edan-page-footer {
                page-break-inside: avoid !important;
            }
            .edan-table {
                page-break-inside: auto !important;
            }
            .edan-table tr {
                page-break-inside: avoid !important;
            }
        }
    </style>
</head>
<body class="min-h-screen">
    <div id="app" class="flex flex-col min-h-screen">

        <!-- TOP TOOLBAR (NO-PRINT) -->
        <header class="no-print bg-slate-900 text-white border-b border-slate-700 sticky top-0 z-50 shadow-md">
            <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-lg bg-edan-orange flex items-center justify-center font-bold text-lg shadow">
                        <i class="fa-solid fa-file-pdf"></i>
                    </div>
                    <div>
                        <h1 class="font-bold text-base md:text-lg leading-tight">Generador EDAN Bolivia - Vista PDF</h1>
                        <p class="text-xs text-slate-400">Evaluación de Daños y Análisis de Necesidades (Formulario Oficial)</p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <!-- Zoom controls -->
                    <div class="flex items-center bg-slate-800 rounded border border-slate-700 px-1">
                        <button @click="zoomOut" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Reducir"><i class="fa-solid fa-minus"></i></button>
                        <span class="text-xs px-2 text-slate-300 font-mono">{{ Math.round(zoomLevel * 100) }}%</span>
                        <button @click="zoomIn" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Aumentar"><i class="fa-solid fa-plus"></i></button>
                    </div>

                </div>
            </div>
        </header>

        <div class="flex-1 flex overflow-hidden">

            <!-- DOCUMENT CANVAS PREVIEW CONTAINER -->
            <main class="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center bg-slate-700">
                <div class="edan-document transition-transform origin-top" :style="{ transform: \`scale(\${zoomLevel})\` }" id="pdf-container">

                    <!-- PAGE 1 OF 4 -->
                    <div class="page-sheet" id="edan-page1-sheet">
                        <div id="edan-page1-body" class="edan-page-content">
                            <!-- Header Bar / Logos -->
                            <div class="border-b-2 border-black pb-1 mb-2 edan-sheet-header">
                                <!-- Fila 1: logos -->
                                <div class="flex items-center justify-between">
                                    <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-12 w-12 object-contain">
                                    <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-14 w-14 object-contain mx-auto">
                                    <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-12 w-12 object-contain">
                                </div>
                                <!-- Fila 2: título + código EDAN -->
                                <table class="edan-header-tabla mt-1">
                                    <tr>
                                        <td class="w-[62%]">
                                            <span class="edan-titulo-doc">EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES (EDAN)</span>
                                        </td>
                                        <td class="w-[38%] text-center">
                                            <span class="text-slate-700 font-bold text-[8.5pt]">Código EDAN: </span>
                                            <span class="edan-codigo-valor text-[11pt] text-slate-900">{{ edanData.data?.codigo_edan || 'S/C' }}</span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 1. DATOS GENERALES -->
                            <div class="mb-2 edan-block">
                                <table class="edan-table">
                                    <tr>
                                        <td class="edan-parent-td">
                                            <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                                1. DATOS GENERALES
                                            </div>

                                            <div class="flex gap-1 mt-1">
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Departamento:</td>
                                            <td>{{ edanData.data?.departamento?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Provincia:</td>
                                            <td>{{ edanData.data?.provincia?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Municipio:</td>
                                            <td>{{ edanData.data?.municipio?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">N° Localidades afectadas:</td>
                                            <td class="text-center">{{ edanData.data?.num_localidades || 0 }}</td>
                                        </tr>
                                    </table>
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50" style="text-align: center;" colspan="2">Nombre del alcalde municipal</td>
                                            <td class="bg-slate-50" style="text-align: center;">Celular</td>
                                        </tr>
                                        <tr>
                                            <td style="text-align: center;" colspan="2">{{ edanData.data?.usuario_alcalde?.nombre || edanData.data?.alc_nombre || 'Sin registrar' }}</td>
                                            <td style="text-align: center;">{{ edanData.data?.usuario_alcalde?.celular || edanData.data?.alc_celular || '---' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha llenado formulario</td>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha evento adverso</td>
                                            <td class="bg-slate-50 w-[30%]" style="text-align: center;">Hora evento adverso</td>
                                        </tr>
                                        <tr>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_llenado) }}</td>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_evento) }}</td>
                                            <td class="w-[30%]" style="text-align: center;">{{ edanData.data?.hora_evento || '--:--' }}</td>
                                        </tr>
                                    </table>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA
                                </div>
                                <table class="edan-table">
                                    <tbody>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.1. Total Población Afectada:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_poblacion_afectada || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.2. Total de Familias Afectadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_afectadas || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.3. Total de Familias damnificadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_damnificadas || 0 }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 3. INFORMACIÓN DEL MUNICIPIO AFECTADO -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    3. INFORMACIÓN DEL MUNICIPIO AFECTADO
                                </div>

                                <!-- 3.1. Tipo de Evento Adverso -->
                                <div class="mb-2">
                                    <p class="field-subtitle mb-1">3.1. Tipo de Evento Adverso.</p>
                                    <table class="edan-table">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Evento:</td>
                                            <td>{{ activeEvent?.nombre || '----------------' }}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>

                                <!-- 3.2. Impacto en la Población por el Desastre o Emergencia -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 0)">
                                    <p class="field-subtitle mb-1">3.2. Impacto en la Población por el Desastre o Emergencia.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Grupo Etario</th>
                                                <th class="w-[15%]">Nro. Fallecidos</th>
                                                <th class="w-[15%]">Nro. Heridos</th>
                                                <th class="w-[15%]">Nro. Desaparecidos</th>
                                                <th class="w-[25%]">Observaciones:</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="group in populationImpactData" :key="group.id">
                                                <td class="font-medium bg-slate-50">{{ group.nombre }}</td>
                                                <td class="text-center font-bold">{{ group.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ group.heridos }}</td>
                                                <td class="text-center font-bold">{{ group.desaparecidos }}</td>
                                                <td class="text-[7.5pt]">{{ group.observaciones }}</td>
                                            </tr>
                                            <tr class="font-bold bg-slate-100" style="border-top: 2px solid #64748b; border-bottom: 2px solid #64748b;">
                                                <td class="bg-slate-100 font-bold text-center">TOTAL</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.heridos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.desaparecidos }}</td>
                                                <td class="bg-slate-100"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 3.3. Necesidades en Primera Respuesta -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 1)">
                                    <p class="field-subtitle mb-1">3.3. Necesidades en Primera Respuesta</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[35%]">Equipo</th>
                                                <th class="w-[25%]">Requerimiento (Si/No)</th>
                                                <th class="w-[40%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="req in firstResponseReqs" :key="req.name">
                                                <td class="font-medium bg-slate-50">{{ req.name }}</td>
                                                <td class="text-center font-bold">
                                                    <span :class="req.value ? 'text-black' : 'text-slate-400'">{{ req.value ? 'SI' : 'NO' }}</span>
                                                </td>
                                                <td class="text-[7.5pt]">{{ req.obs }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </td>
                                </tr>
                            </table>
                                </div>

                            <!-- 4. SALUD -->
                            <div class="mb-2 edan-block" v-if="grupoActivo(1)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    4. SALUD
                                </div>

                                <!-- 4.1 Daños en Servicios de Salud -->
                                <div class="mb-2" v-if="seccionActiva(1, 0)">
                                    <p class="field-subtitle mb-1">4.1. Daños en Servicios de Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[22%]">Nombre del Establecimiento de Salud</th>
                                                <th rowspan="2" class="w-[18%]">Localidad/Comunidad</th>
                                                <th colspan="3" class="w-[18%]">Nivel de Atención</th>
                                                <th rowspan="2" class="w-[8%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="3" class="w-[22%]">Personal de Salud Afectado</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">1er</th>
                                                <th class="w-[6%]">2do</th>
                                                <th class="w-[6%]">3er</th>
                                                <th class="w-[7%]">N° Med.</th>
                                                <th class="w-[7%]">N° Enf.</th>
                                                <th class="w-[8%]">N° Otros</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in healthServicesList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.localidad }}</td>
        <td class="text-center">{{ item.nivel1 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel2 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel3 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.medicos || 0 }}</td>
        <td class="text-center">{{ item.enfermeras || 0 }}</td>
        <td class="text-center">{{ item.otros || 0 }}</td>
    </tr>
    <tr v-if="healthServicesList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 4.2 Necesidades en Salud -->
                                <div v-if="seccionActiva(1, 1) && isSaludRelevantEvent">
                                    <p class="field-subtitle mb-1">4.2 Necesidades en Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[22%]">Localidad / Comunidad</th>
                                                <th colspan="4" class="w-[28%]">Botiquín (Nro. Personas que requieren atención inmediata)</th>
                                                <th rowspan="2" class="w-[25%]">Otras Necesidades</th>
                                                <th rowspan="2" class="w-[25%]">Observaciones</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[7%]">Incendio</th>
                                                <th class="w-[7%]">Inundación</th>
                                                <th class="w-[7%]">Sequia</th>
                                                <th class="w-[7%]">Otras</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, index) in healthNeedsList" :key="item.id_edan_localidad ?? index">
                                                <td class="font-medium bg-slate-50">{{ item.localidad }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'incendio' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'inundacion' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'sequia' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'otras' ? item.personas : 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.otras_necesidades || 'Ninguna' }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones || '' }}</td>
                                            </tr>
                                            <tr v-if="healthNeedsList.length === 0" class="empty"><td colspan="7"></td></tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>
                        </div>

                        <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                            <div class="text-[7pt] text-slate-500 font-mono">
                                Código EDAN: {{ edanData.data?.codigo_edan || 'S/C' }}
                            </div>
                            <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                            <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                                <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                            </div>
                        </div>

                        </div>

                    <!-- SECCIONES DE IMPACTO (5-12): JS las mide y las empaqueta en hojas carta -->
                    <div id="edan-flow-host">

                            <!-- 5. IMPACTO EN INFRAESTRUCTURAS -->
                            <div class="mb-3" v-if="grupoActivo(2)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    5. IMPACTO EN INFRAESTRUCTURAS
                                </div>

                                <!-- 5.1 Daños en Infraestructura Vial -->
                                <div class="mb-2" v-if="seccionActiva(2, 0)">
                                    <p class="field-subtitle mb-1">5.1 Daños en Infraestructura Vial.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[22%]">Vias de Acceso/Puentes</th>
                                                <th class="w-[20%]">Tramo Loc./Loc.</th>
                                                <th class="w-[12%]">Daño Parcial (Km.)</th>
                                                <th class="w-[12%]">Daño Total (Km.)</th>
                                                <th class="w-[17%]">Necesidades Inmediatas</th>
                                                <th class="w-[17%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in vialDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.via ? 'Vía de Acceso' : (item.puente ? 'Puente' : 'Camino Principal') }}</td>
        <td>{{ item.tramo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? item.km_danio : '-' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? item.km_danio : '-' }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="vialDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 5.2 Daños en Infraestructura Pública -->
                                <div v-if="seccionActiva(2, 1)">
                                    <p class="field-subtitle mb-1">5.2 Daños en Infraestructura Pública.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Localidad / Comunidad</th>
                                                <th class="w-[25%]">Tipo de Estructura</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[21%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in publicInfraList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="font-semibold">{{ item.tipo_estructura }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="publicInfraList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 6. IMPACTO EN SERVICIOS BÁSICOS -->
                            <div class="mb-3" v-if="grupoActivo(3)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    6. IMPACTO EN SERVICIOS BÁSICOS
                                </div>
                                <div v-if="seccionActiva(3, 0)">
                                    <p class="field-subtitle mb-1">6.1. Daño en Servicios Básicos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[25%]">Descripción</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[26%]">Necesidades Inmediatas</th>
                                                <th class="w-[25%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="srv in basicServicesData" :key="srv.key">
                                                <td class="font-medium bg-slate-50">{{ srv.name }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_parcial ? 'X' : '' }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_total ? 'X' : '' }}</td>
                                                <td class="text-[7.5pt]">{{ srv.necesidades }}</td>
                                                <td class="text-[7.5pt]">{{ srv.observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 7. IMPACTO EN EDUCACIÓN -->
                            <div class="mb-3" v-if="grupoActivo(4)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    7. IMPACTO EN EDUCACIÓN
                                </div>

                                <!-- 7.1 Daños en Unidades Educativas -->
                                <div class="mb-2" v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.1. Daños en Unidades Educativas.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[25%]">Nombre del Establecimiento Educativo</th>
                                                <th rowspan="2" class="w-[20%]">Comunidad</th>
                                                <th rowspan="2" class="w-[9%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="2" class="w-[12%]">Suspensión de clases</th>
                                                <th colspan="2" class="w-[12%]">Se perdió material ed.</th>
                                                <th colspan="2" class="w-[10%]">Funciona albergue</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[5%]">SI</th>
                                                <th class="w-[5%]">NO</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationDamageList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ item.funciona_albergue ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.funciona_albergue ? 'X' : '' }}</td>
    </tr>
    <tr v-if="educationDamageList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 7.2 Afectación a Alumnos, Profesores y Administrativos -->
                                <div v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.2. Afectación a Alumnos, Profesores y Administrativos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Establecimiento Educativo</th>
                                                <th class="w-[15%]">N° Estudiantes</th>
                                                <th class="w-[15%]">N° Profesores</th>
                                                <th class="w-[15%]">N° Adminis.</th>
                                                <th class="w-[10%]">Total afectados</th>
                                                <th class="w-[15%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationPeopleList" :key="idx">
        <td>{{ item.nombre }}</td>
        <td class="text-center">{{ item.estudiantes || 0 }}</td>
        <td class="text-center">{{ item.profesores || 0 }}</td>
        <td class="text-center">{{ item.administrativos || 0 }}</td>
        <td class="text-center font-bold">{{ (item.estudiantes || 0) + (item.profesores || 0) + (item.administrativos || 0) }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="educationPeopleList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 8. IMPACTO EN VIVIENDA -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(5)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    8. IMPACTO EN VIVIENDA
                                </div>
                                <p class="field-subtitle mb-1">8.1. Daños en Vivienda.</p>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[30%]">Comunidad</th>
                                            <th class="w-[18%]">N° Viviendas Daño Parcial</th>
                                            <th class="w-[18%]">N° Viviendas Daño Total</th>
                                            <th class="w-[17%]">Necesidades Inmediatas</th>
                                            <th class="w-[17%]">Observaciones</th>
                                        </tr>
                                    </thead>
<tbody>
    <tr v-for="(item, idx) in housingDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.comunidad }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.dano_total || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="housingDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 9. IMPACTO AGROPECUARIO -->
                            <div class="mb-3" v-if="grupoActivo(6)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    9. IMPACTO AGROPECUARIO
                                </div>

                                <!-- 9.1 Daños y Necesidades en Agricultura -->
                                <div class="mb-2" v-if="seccionActiva(6, 0)">
                                    <p class="field-subtitle mb-1">9.1. Daños y Necesidades en Agricultura.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Tipo Cultivo</th>
                                                <th class="w-[15%]">Has. Afectadas</th>
                                                <th class="w-[15%]">Has. Perdidas</th>
                                                <th class="w-[20%]">Necesidades Inmediatas</th>
                                                <th class="w-[20%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, idx) in agricultureDamageList" :key="idx">
                                                <td class="text-center">{{ idx + 1 }}</td>
                                                <td class="font-semibold">{{ item.tipo_cultivo }}</td>
                                                <td class="text-center font-bold text-amber-700">{{ item.hectareas_afectadas || 0 }}</td>
                                                <td class="text-center font-bold text-rose-700">{{ item.hectareas_perdidas || 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones }}</td>
                                            </tr>
                                            <tr v-if="agricultureDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
                                            <tr v-if="agricultureDamageList.length > 0" class="bg-slate-100 font-bold">
                                                <td colspan="2" class="text-right uppercase px-2">TOTAL Has.</td>
                                                <td class="text-center text-amber-800">{{ totalAgriAfectadas }}</td>
                                                <td class="text-center text-rose-800">{{ totalAgriPerdidas }}</td>
                                                <td colspan="2"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 9.2 Daños y Necesidades Pecuarias & 9.3 Infraestructura Productiva -->
                                    <div class="mb-2" v-if="seccionActiva(6, 1)">
                                        <p class="field-subtitle mb-1">9.2. Daños y Necesidades Pecuarias.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[25%]">Tipo (Especie)</th>
                                                    <th class="w-[18%]">Raza</th>
                                                    <th class="w-[18%]">N° Animales Afectados</th>
                                                    <th class="w-[18%]">N° Animales Muertos</th>
                                                    <th class="w-[21%]">Necesidades Inmediatas</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in livestockDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.especie?.nombre || item.tipo || 'Especie' }}</td>
        <td>{{ item.raza || 'Criolla' }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.animales_afectados || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.animales_muertos || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
    </tr>
    <tr v-if="livestockDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                        </table>
                                    </div>

                                    <div class="mb-2" v-if="seccionActiva(6, 2)">
                                        <p class="field-subtitle mb-1">9.3. Daño Infra. Productiva.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[40%]">Tipo</th>
                                                    <th class="w-[30%]">N° Daño Parcial</th>
                                                    <th class="w-[30%]">N° Daño Total</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in productiveInfraList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.tipo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold">{{ item.dano_total || 0 }}</td>
    </tr>
    <tr v-if="productiveInfraList.length === 0" class="empty"><td colspan="3"></td></tr>
</tbody>
                                        </table>
                                    </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 10. IMPACTO EN PROTECCIÓN -->
                            <div class="mb-3" v-if="grupoActivo(7)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    10. IMPACTO EN PROTECCIÓN
                                </div>
                                <div v-if="seccionActiva(7, 0)">
                                    <p class="field-subtitle mb-1">10.1. Necesidades de Protección.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[4%]">N°</th>
                                                <th class="w-[28%]">Población en situación de mayor vulnerabilidad</th>
                                                <th class="w-[10%]">N° Mujeres</th>
                                                <th class="w-[10%]">N° Hombres</th>
                                                <th class="w-[8%]">Total</th>
                                                <th class="w-[12%]">Apoyo Psicosocial</th>
                                                <th class="w-[14%]">Necesidad Reposición Doc.</th>
                                                <th class="w-[14%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(vun, idx) in protectionCatalog" :key="vun.id">
                                                <td class="text-center font-bold bg-slate-50">{{ idx + 1 }}</td>
                                                <td class="font-medium bg-slate-50">{{ vun.nombre }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).mujeres }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).hombres }}</td>
                                                <td class="text-center font-bold bg-slate-100">{{ getProtectionGroupData(vun.id).total }}</td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).apoyo ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).apoyo ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).reposicion ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).reposicion ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-[7.5pt]">{{ getProtectionGroupData(vun.id).observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 11. NECESIDADES HUMANITARIAS -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(8)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    11. NECESIDADES HUMANITARIAS
                                </div>
                                <div v-if="humanitarianItemsLeft.length > 0 || humanitarianItemsRight.length > 0">
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[1%] whitespace-nowrap">Ayuda Humanitaria</th>
                                                <th class="w-[1%] whitespace-nowrap">SI</th>
                                                <th>Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, i) in humanitarianItemsLeft" :key="'L' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                            <tr v-for="(item, i) in humanitarianItemsRight" :key="'R' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS -->
                            <div class="mb-4">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS
                                </div>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[5%]">N°</th>
                                            <th class="w-[95%]">Com./Loc./Barrio</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-if="affectedLocalitiesList.length === 0" class="empty"><td colspan="2"></td></tr>
                                        <tr v-for="(l, i) in affectedLocalitiesList" :key="i">
                                            <td class="text-center font-bold bg-slate-50">{{ i + 1 }}</td>
                                            <td>{{ l?.nombre || l?.etiqueta_lugar || l?.etiqueta || '' }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <div class="mb-4">
                                <table class="edan-plain-tabla">
                                    <thead>
                                        <tr>
                                            <th class="whitespace-nowrap edan-th-nombre">Nombre y apellido del responsable de llenar el formulario:</th>
                                            <th class="whitespace-nowrap">Cargo:</th>
                                            <th class="whitespace-nowrap">Fono / Celular:</th>
                                            <th class="whitespace-nowrap">Correo electrónico:</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.nombre }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.cargo }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.celular }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.correo }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <!-- DECLARACIÓN JURADA DISCLAIMER BANNER -->
                            <div class="p-2 text-center text-[7.5pt] uppercase leading-snug bg-white text-slate-900 mb-4" style="border: 0.3px solid var(--edan-table-border-color);">
                                EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO
                            </div>
                    </div>

                </div>
            </main>
        </div>
    </div>

    <script>
        // Datos EDAN inyectados por SINAGER-SAT
        const initialJsonSample = __EDAN_DATA_JSON__;

        const { createApp, ref, computed, onMounted, nextTick } = Vue;

        createApp({
            setup() {
                const edanData = ref(initialJsonSample);
                const zoomLevel = ref(0.95);
                const isGeneratingPdf = ref(false);

                // Catalogs
                const catalogEvents = computed(() => {
                    const lista = edanData.value.data?.catalogo_eventos;
                    return (Array.isArray(lista) && lista.length) ? lista : [];
                });

                // Catálogo fijo de respaldo (debe espejar PROTECCION_CATALOGO de
                // edanFormularioHtml.ts; solo se usa si 'contenido.proteccion' no llega).
                const PROTECTION_FALLBACK = [
                    { id: 1, nombre: 'Niñas y niños 0-5 años' },
                    { id: 2, nombre: 'Niñas y niños 6-12 años' },
                    { id: 3, nombre: 'Adolescentes' },
                    { id: 4, nombre: 'Mujeres lactantes' },
                    { id: 5, nombre: 'Mujeres embarazadas' },
                    { id: 6, nombre: 'Adultos mayores' },
                    { id: 7, nombre: 'Personas con discapacidad' },
                    { id: 8, nombre: 'Personas con enfermedad crónica' }
                ];
                // Fuente única: las filas de la tabla 10.1 salen del agregado
                // (contenido.proteccion) para no desincronizar catálogo y datos.
                const protectionCatalog = computed(() => {
                    const pre = edanData.value.data?.contenido?.proteccion;
                    if (Array.isArray(pre) && pre.length) return pre.map((g) => ({ id: g.id, nombre: g.nombre }));
                    return PROTECTION_FALLBACK;
                });

                // Zoom controls
                const zoomIn = () => { if (zoomLevel.value < 1.4) zoomLevel.value += 0.05; };
                const zoomOut = () => { if (zoomLevel.value > 0.5) zoomLevel.value -= 0.05; };

                // Date Formatter
                const formatDate = (str) => {
                    if (!str) return '----/--/--';
                    const parts = str.split('T')[0].split('-');
                    if (parts.length === 3) return \`\${parts[2]}/\${parts[1]}/\${parts[0]}\`;
                    return str;
                };

                // 3.1 Event Check
                const isEventTypeActive = (evt) => {
                    const currentEvt = edanData.value.data?.tipo_evento?.nombre?.toUpperCase() || '';
                    return String(evt?.nombre || evt || '').toUpperCase() === currentEvt;
                };

                const activeEvent = computed(() => {
                    const hit = catalogEvents.value.find((e) => isEventTypeActive(e));
                    if (hit) return hit;
                    const nombre = edanData.value.data?.tipo_evento?.nombre || '';
                    return nombre ? { id_tipo_evento: 0, nombre } : null;
                });

                // 3.2 Population Impact (pre-agregado en edanFormularioHtml.ts)
                const populationImpactData = computed(() => edanData.value.data?.contenido?.impacto_poblacion || []);;
                const populationImpactTotals = computed(() => {
                    const rows = populationImpactData.value;
                    const sum = (k) => rows.reduce((acc, g) => acc + (Number(g[k]) || 0), 0);
                    return { fallecidos: sum('fallecidos'), heridos: sum('heridos'), desaparecidos: sum('desaparecidos') };
                });

                // 3.3 First Response (pre-agregado)
                const firstResponseReqs = computed(() => edanData.value.data?.contenido?.primera_respuesta || []);

                // 4. Health (pre-agregado)
                const healthServicesList = computed(() => edanData.value.data?.contenido?.danos_salud || []);

                const healthNeedsList = computed(() => edanData.value.data?.contenido?.necesidad_salud || []);

                const isSaludRelevantEvent = computed(() => {
                    if (modoPrueba.value) return true;
                    const evt = edanData.value.data?.tipo_evento?.nombre || '';
                    return /INCENDIO|INUNDACION|SEQUIA/i.test(evt);
                });

                // 5. Infrastructure (pre-agregado)
                const vialDamageList = computed(() => edanData.value.data?.contenido?.danos_viales || []);

                const publicInfraList = computed(() => edanData.value.data?.contenido?.danos_infra_publica || []);

                // 6. Basic Services (pre-agregado)
                const basicServicesData = computed(() => edanData.value.data?.contenido?.servicios_basicos || []);

                // 7. Education (pre-agregado)
                const educationDamageList = computed(() => edanData.value.data?.contenido?.unidades_educativas || []);

                const educationPeopleList = computed(() => edanData.value.data?.contenido?.afectacion_educacion || []);

                // 8. Housing (pre-agregado)
                const housingDamageList = computed(() => edanData.value.data?.contenido?.danos_vivienda || []);

                // 9. Agriculture & Livestock (pre-agregado)
                const agricultureDamageList = computed(() => edanData.value.data?.contenido?.danos_agricultura || []);

                const totalAgriAfectadas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_afectadas || 0);
                const totalAgriPerdidas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_perdidas || 0);

                const livestockDamageList = computed(() => edanData.value.data?.contenido?.danos_pecuarios || []);

                const productiveInfraList = computed(() => edanData.value.data?.contenido?.infra_productiva || []);

                // 10. Protection Data Matcher (pre-agregado)
                const protectionData = computed(() => edanData.value.data?.contenido?.proteccion || []);
                const getProtectionGroupData = (catId) => {
                    const found = (edanData.value.data?.contenido?.proteccion || []).find(p => p.id === catId);
                    return found || { mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, observaciones: '' };
                };

                // 11. Humanitarian Needs Split (pre-agregado)
                const humanitarianItemsLeft = computed(() => edanData.value.data?.contenido?.humanitarias_izq || []);

                const humanitarianItemsRight = computed(() => edanData.value.data?.contenido?.humanitarias_der || []);

                // 12. Affected Localities List (pre-agregado)
                const affectedLocalitiesList = computed(() => edanData.value.data?.contenido?.localidades || []);

                // Responsable de llenado del formulario
                const responsableUgr = computed(() => {
                    const u = edanData.value.data?.usuario_ugr || {};
                    return {
                        nombre: u.nombre || '---------------------------------',
                        cargo: u.cargo || 'UGR Municipal',
                        celular: u.celular || '----------',
                        correo: u.correo || 'Sin correo registrado'
                    };
                });

                // Matriz de grupos: controla qué bloques del formulario se muestran
                const matriz = computed(() => edanData.value.data?.matriz || { grupos: [] });
                // modoPrueba (lo inyecta el padre en \`data.modoPrueba\`): muestra TODAS las secciones
                // y rellena las tablas vacías con 3 filas en blanco.
                const modoPrueba = ref(Boolean(edanData.value.data?.modoPrueba));
                const grupoActivo = (idx) => modoPrueba.value || Boolean(matriz.value.grupos[idx]?.activo);
                const seccionActiva = (grupoIdx, seccionIdx) => modoPrueba.value || Boolean(matriz.value.grupos?.[grupoIdx]?.secciones?.[seccionIdx]?.activo);

                // ── Modo prueba: inyecta filas en blanco en las tablas sin datos ──
                const FILAS_PRUEBA = 3;
                const columnasReales = (tbl) => {
                    const thead = tbl.querySelector(':scope > thead');
                    if (thead) {
                        let cols = 0;
                        thead.querySelectorAll(':scope > tr').forEach((tr) => {
                            let w = 0;
                            tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                                w += Number(cell.getAttribute('colspan')) || 1;
                            });
                            if (w > cols) cols = w;
                        });
                        if (cols > 0) return cols;
                    }
                    const tr = tbl.querySelector(':scope > tbody > tr');
                    let w = 0;
                    if (tr) tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                        w += Number(cell.getAttribute('colspan')) || 1;
                    });
                    return w;
                };
                const rellenarTablasVacias = () => {
                    document.querySelectorAll('#app table.edan-table').forEach((tbl) => {
                        const tbody = tbl.querySelector(':scope > tbody');
                        if (!tbody) return;
                        const filas = Array.from(tbody.querySelectorAll(':scope > tr'));
                        if (filas.some((tr) => !tr.classList.contains('empty'))) return;
                        filas.forEach((tr) => tr.remove());
                        const cols = columnasReales(tbl);
                        if (cols < 1) return;
                        for (let i = 0; i < FILAS_PRUEBA; i++) {
                            const tr = document.createElement('tr');
                            tr.className = 'fila-prueba';
                            for (let c = 0; c < cols; c++) tr.appendChild(document.createElement('td'));
                            tbody.appendChild(tr);
                        }
                    });
                };

                // ── Paginación ROBUSTA: mide las secciones reales y las empaqueta en hojas carta ──
                const MM_TO_PX = 96 / 25.4;
                const PAGE_MM = 279.4;
                const PAD_T_MM = 8;
                const PAD_B_MM = 8;
                const SAFE_PX = 6;
                const OVERFLOW_TOL = 2;
                const BOTTOM_SAFE_PX = 10;
                const sheetHeaderHtml = \`
                    <div class="border-b-2 border-black pb-1 mb-2">
                        <div class="flex items-center justify-between">
                            <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-10 w-10 object-contain">
                            <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-12 w-12 object-contain">
                            <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-10 w-10 object-contain">
                        </div>
                    </div>\`;
                const sheetFooterHtml = (code, fecha) => \`
                    <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                        <div class="text-[7pt] text-slate-500 font-mono">
                            Código EDAN: \${code}
                        </div>
                        <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                        <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                            <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                        </div>
                    </div>\`;

                let flowBlocksSnapshot = null;
                let flowPaginated = false;
                let paginateRunning = false;
                let pdfExportReady = false;

                window.__edanPdfReady = false;

                const waitForAssets = async () => {
                    const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
                    if (document.fonts?.ready) { try { await Promise.race([document.fonts.ready, timeout(4000)]); } catch { } }
                    const imgs = Array.from(document.images);
                    await Promise.all(imgs.map((i) => {
                        if (!i.decode) return Promise.resolve();
                        try { return Promise.race([i.decode(), timeout(4000)]); } catch { return Promise.resolve(); }
                    }));
                };

                const paginateFlow = () => {
                    if (paginateRunning) return;
                    paginateRunning = true;
                    pdfExportReady = false;
                    window.__edanPdfReady = false;
                    try {
                    const container = document.getElementById('pdf-container');
                    const host = document.getElementById('edan-flow-host');
                    const page1 = document.getElementById('edan-page1-sheet');
                    const page1Body = document.getElementById('edan-page1-body');
                    if (!container || !host || !page1 || !page1Body) return;

                    // Idempotente: eliminar hojas generadas y restaurar los bloques originales para re-medir
                    container.querySelectorAll('.edan-dyn-page').forEach((p) => p.remove());
                    host.style.display = 'block';
                    if (flowBlocksSnapshot) {
                        const hdr = page1Body.querySelector('.edan-sheet-header');
                        Array.from(page1Body.children).filter((el) => el !== hdr).forEach((el) => el.remove());
                        flowBlocksSnapshot.forEach((b) => {
                            if (b.container === 'page1') page1Body.appendChild(b.el);
                            else host.appendChild(b.el);
                        });
                    } else {
                        flowBlocksSnapshot = Array.from(page1Body.children)
                            .filter((el) => !el.classList.contains('edan-sheet-header'))
                            .map((el) => ({ el, container: 'page1' }))
                            .concat(Array.from(host.children).map((el) => ({ el, container: 'flow' })));
                    }

                    // Hoja 1 con altura fija = misma que las hojas generadas (1 hoja = 1 página)
                    page1.style.height = '279.4mm';

                    const code = edanData.value.data?.codigo_edan || 'S/C';
                    const fecha = new Date().toLocaleDateString('es-BO');

                    const makeSheet = (secs) => {
                        const sheet = document.createElement('div');
                        sheet.className = 'page-sheet edan-dyn-page';
                        sheet.style.pageBreakAfter = 'always';
                        sheet.insertAdjacentHTML('beforeend', sheetHeaderHtml);
                        const content = document.createElement('div');
                        content.className = 'edan-page-content';
                        secs.forEach((sec) => content.appendChild(sec));
                        sheet.appendChild(content);
                        sheet.insertAdjacentHTML('beforeend', sheetFooterHtml(code, fecha));
                        return { sheet, content };
                    };

                    const measure = (el) => {
                        if (!el) return 0;
                        const cs = getComputedStyle(el);
                        return el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
                    };

                    // Probe: alto REAL de contenido disponible dentro de una hoja (descuenta header/footer)
                    const probe = makeSheet([]);
                    probe.sheet.style.cssText += ';position:absolute;visibility:hidden;left:-99999px;top:0;pointer-events:none;';
                    document.body.appendChild(probe.sheet);
                    let availPx = probe.content.clientHeight;
                    if (!availPx || availPx < 200) {
                        const full = Math.floor(PAGE_MM * MM_TO_PX);
                        const pad = Math.floor((PAD_T_MM + PAD_B_MM) * MM_TO_PX);
                        const headerH = probe.sheet.firstElementChild?.offsetHeight || 80;
                        const footerH = probe.sheet.querySelector('.edan-page-footer')?.offsetHeight || 60;
                        availPx = full - pad - headerH - footerH;
                    }
                    availPx = Math.max(200, availPx - SAFE_PX - BOTTOM_SAFE_PX);
                    document.body.removeChild(probe.sheet);

                    // Dividir una sección que excede una hoja moviendo filas del tbody más largo.
                    // Trabaja sobre un CLONE al empaquetar (los originales del snapshot quedan intactos,
                    // así la re-paginación es idempotente); en reparación recibe el nodo ya situado.
                    const splitSection = (sec) => {
                        if (measure(sec) <= availPx) return [sec];
                        const tables = Array.from(sec.querySelectorAll('table'));
                        let targetIdx = -1;
                        let maxRows = 1;
                        tables.forEach((t, i) => {
                            const n = t.tBodies[0]?.rows.length || 0;
                            if (n > maxRows) { maxRows = n; targetIdx = i; }
                        });
                        if (targetIdx === -1) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        const tbody = tables[targetIdx].tBodies[0];
                        const cont = sec.cloneNode(true);
                        const cloneTbody = cont.querySelectorAll('table')[targetIdx].tBodies[0];
                        cloneTbody.innerHTML = '';
                        while (tbody.rows.length > 1 && measure(sec) > availPx) {
                            const lastRow = tbody.rows[tbody.rows.length - 1];
                            tbody.removeChild(lastRow);
                            cloneTbody.insertBefore(lastRow, cloneTbody.firstChild);
                        }
                        if (cloneTbody.rows.length === 0) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        return [sec, ...splitSection(cont)];
                    };

                    const sections = flowBlocksSnapshot.filter((b) => (b.el.offsetHeight || 0) > 0);
                    if (!sections.length) {
                        page1.style.pageBreakAfter = 'auto';
                        host.style.display = 'none';
                        flowPaginated = false;
                        return;
                    }

                    // Empaquetado avaro sobre TODOS los bloques (hoja 1 + flujo) en orden DOM.
                    // availPx ya reserva BOTTOM_SAFE_PX: una tabla "cerca del borde" pasa entera
                    // a la siguiente hoja en vez de quedar recortada.
                    const used = new Set();
                    const pages = [];
                    let cur = [];
                    let curH = 0;
                    const flush = () => { if (cur.length) { pages.push(cur); cur = []; curH = 0; } };

                    for (const entry of sections) {
                        const el = entry.el;
                        const h = measure(el);
                        if (h <= availPx) {
                            if (cur.length && curH + h > availPx) flush();
                            cur.push(el);
                            used.add(el);
                            curH += h;
                        } else {
                            flush();
                            const pieces = splitSection(el.cloneNode(true));
                            for (const piece of pieces) {
                                const ph = measure(piece);
                                if (cur.length && curH + ph > availPx) flush();
                                cur.push(piece);
                                used.add(piece);
                                curH += ph;
                            }
                        }
                    }
                    flush();

                    // Primera hoja = hoja 1 (bloques tras el header); el resto son hojas generadas
                    const headerEl = page1Body.querySelector('.edan-sheet-header');
                    Array.from(page1Body.children)
                        .filter((el) => el !== headerEl)
                        .forEach((el) => el.remove());

                    const allSheets = [{ content: page1Body, sheet: page1 }];
                    let lastInserted = page1;
                    pages.forEach((group, idx) => {
                        if (idx === 0) {
                            group.forEach((sec) => page1Body.appendChild(sec));
                        } else {
                            const s = makeSheet(group);
                            lastInserted.insertAdjacentElement('afterend', s.sheet);
                            lastInserted = s.sheet;
                            allSheets.push(s);
                        }
                    });

                    // Descartar originales sobrantes (los divididos quedaron reemplazados por clones)
                    [...page1Body.children].forEach((el) => { if (el !== headerEl && !used.has(el)) el.remove(); });
                    [...host.children].forEach((el) => { if (!used.has(el)) el.remove(); });

                    // Reparación: ninguna hoja (incluida la 1) puede desbordar su contenido.
                    // >1 hijo → mover el último; 1 hijo → intentar dividirlo.
                    let repaired = true;
                    let guard = 0;
                    while (repaired && guard < 30) {
                        repaired = false;
                        guard++;
                        for (let i = 0; i < allSheets.length; i++) {
                            const content = allSheets[i].content;
                            if (content.scrollHeight <= content.clientHeight + OVERFLOW_TOL) continue;
                            if (content.children.length > 1) {
                                const moved = content.lastElementChild;
                                let target = allSheets[i + 1];
                                if (!target) {
                                    target = makeSheet([]);
                                    allSheets[i].sheet.insertAdjacentElement('afterend', target.sheet);
                                    allSheets.splice(i + 1, 0, target);
                                }
                                target.content.insertBefore(moved, target.content.firstChild);
                                repaired = true;
                            } else if (content.children.length === 1) {
                                const only = content.firstElementChild;
                                if (!only) continue;
                                const pieces = splitSection(only);
                                if (pieces.length > 1) {
                                    content.innerHTML = '';
                                    content.appendChild(pieces[0]);
                                    let insertAfter = allSheets[i].sheet;
                                    for (let k = 1; k < pieces.length; k++) {
                                        const ns = makeSheet([]);
                                        ns.content.appendChild(pieces[k]);
                                        insertAfter.insertAdjacentElement('afterend', ns.sheet);
                                        insertAfter = ns.sheet;
                                        allSheets.splice(i + k, 0, ns);
                                    }
                                    repaired = true;
                                } else {
                                    only.style.pageBreakInside = 'auto';
                                    only.style.breakInside = 'auto';
                                }
                            }
                        }
                    }

                    // Control de saltos: sin hoja blanca al final
                    if (allSheets.length > 1) {
                        page1.style.pageBreakAfter = 'always';
                        allSheets[allSheets.length - 1].sheet.style.pageBreakAfter = 'auto';
                    } else {
                        page1.style.pageBreakAfter = 'auto';
                    }

                    // Contador de páginas (centrado en el pie): "N de TOTAL"
                    const totalPages = allSheets.length;
                    allSheets.forEach((s, i) => {
                        const counter = s.sheet.querySelector('.edan-page-counter');
                        if (counter) counter.textContent = \`\${i + 1} de \${totalPages}\`;
                    });

                    host.style.display = 'none';
                    flowPaginated = true;
                    pdfExportReady = true;
                    window.__edanPdfReady = true;
                    } finally {
                        paginateRunning = false;
                    }
                };

                onMounted(() => {
                    nextTick(() => {
                        if (modoPrueba.value) rellenarTablasVacias();
                        paginateFlow();
                    });
                    if (document.fonts?.ready) document.fonts.ready.then(() => paginateFlow());
                    window.addEventListener('load', paginateFlow);
                    window.addEventListener('resize', () => { if (flowPaginated && !isGeneratingPdf.value) paginateFlow(); });
                });

                // Print PDF directly
                const printPDF = () => {
                    window.print();
                };

                const downloadPDF = async () => {
                    isGeneratingPdf.value = true;
                    let originalTransform = '';
                    try {
                        await waitForAssets();
                        await new Promise((r) => requestAnimationFrame(r));
                        paginateFlow();
                        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const element = document.getElementById('pdf-container');
                        originalTransform = element.style.transform;
                        element.style.transform = 'none';
                        element.classList.add('is-exporting');

                        const opt = {
                            margin: 0,
                            filename: \`EDAN_\${edanData.value.data?.codigo_edan?.replace(/\\//g, '-') || 'Bolivia'}.pdf\`,
                            image: { type: 'jpeg', quality: 0.98 },
                            html2canvas: { scale: 2, useCORS: true, logging: false },
                            jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
                            pagebreak: { mode: [], avoid: ['tr'] }
                        };

                        await html2pdf().set(opt).from(element).save();
                    } catch (err) {
                        console.error('PDF Generation Error:', err);
                    } finally {
                        const el = document.getElementById('pdf-container');
                        if (el) {
                            el.classList.remove('is-exporting');
                            el.style.transform = originalTransform;
                        }
                        isGeneratingPdf.value = false;
                    }
                };

                window.__edanDownloadPDF = downloadPDF;
                window.__edanIsGenerating = isGeneratingPdf;

                return {
                    edanData,
                    zoomLevel,
                    isGeneratingPdf,
                    catalogEvents,
                    protectionCatalog,
                    protectionData,
                    zoomIn,
                    zoomOut,
                    formatDate,
                    isEventTypeActive,
                    activeEvent,
                    populationImpactData,
                    populationImpactTotals,
                    firstResponseReqs,
                    healthServicesList,
                    healthNeedsList,
                    isSaludRelevantEvent,
                    vialDamageList,
                    publicInfraList,
                    basicServicesData,
                    educationDamageList,
                    educationPeopleList,
                    housingDamageList,
                    agricultureDamageList,
                    totalAgriAfectadas,
                    totalAgriPerdidas,
                    livestockDamageList,
                    productiveInfraList,
                    getProtectionGroupData,
                    humanitarianItemsLeft,
                    humanitarianItemsRight,
                    affectedLocalitiesList,
                    responsableUgr,
                    matriz,
                    grupoActivo,
                    seccionActiva,
                    printPDF,
                    downloadPDF
                };
            }
        }).mount('#app');
    <\/script>
</body>
</html>`.includes(`<html lang="es">`))throw Error(`Plantilla EDAN corrupta: falta <html lang="es">`);if(!`<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generador Formulario EDAN Bolivia - PDF Oficial</title>
    <!-- Tailwind CSS -->
    <script src="__BASE_URL__vendor-edan/js/tailwind.js"><\/script>
    <!-- Vue 3 CDN -->
    <script src="__BASE_URL__vendor-edan/js/vue.global.js"><\/script>
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="__BASE_URL__vendor-edan/css/fontawesome.min.css">
    <!-- html2pdf.js for direct PDF download -->
    <script src="__BASE_URL__vendor-edan/js/html2pdf.bundle.min.js"><\/script>

    <style>
        @import url('__BASE_URL__vendor-edan/css/roboto.css');

        body {
            font-family: 'Roboto', sans-serif;
            background-color: #334155;
            color: #0f172a;
        }

        .edan-document {
            font-family: 'Roboto Condensed', 'Roboto', sans-serif;
        }

        /* Printable Sheet Styling */
        .page-sheet {
            width: 215.9mm;
            min-height: 279mm;
            padding: 8mm 10mm;
            margin: 0 auto 24px auto;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        /* Flujo controlado por JS: las secciones viven aquí, se miden y se empaquetan en hojas carta */
        #edan-flow-host {
            width: 215.9mm;
            margin: 0 auto;
            padding: 8mm 10mm;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            display: block;
        }
        #edan-flow-host > div {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        /* Hojas reales generadas por JS: altura fija carta para que html2pdf calcule las páginas */
        .edan-dyn-page {
            height: 279.4mm;
            min-height: 0;
        }
        .page-sheet > .edan-page-content,
        .edan-dyn-page .edan-page-content {
            flex: 1 1 auto;
            min-height: 0;
        }
        .edan-dyn-page .edan-page-footer {
            margin-top: 8px;
        }

        /* Durante la exportación se elimina el espaciado entre hojas para que html2pdf
           alinee cada hoja = 1 página sin bandas ni cortes */
        #pdf-container.is-exporting .page-sheet {
            margin: 0 auto !important;
        }
        #pdf-container.is-exporting .edan-dyn-page,
        #pdf-container.is-exporting .page-sheet {
            height: 279.4mm !important;
            min-height: 279.4mm !important;
        }

        /* Exact Orange Palette for EDAN Bolivia */
        .bg-edan-orange {
            background-color: #E67E22 !important;
        }
        .text-edan-orange {
            color: #E67E22 !important;
        }
        .border-edan-orange {
            border-color: #E67E22 !important;
        }
        .bg-edan-light-orange {
            background-color: #FFF7ED !important;
        }
        .text-edan-orange-dark {
            color: #000000 !important;
        }

        /* ═══ Variables globales: ENUNCIADO vs RESPUESTA ═══ */
        :root {
            --edan-enunciado-color: #475569;
            --edan-enunciado-size: 8.5pt;
            --edan-respuesta-color: #000000;
            --edan-respuesta-size: 9pt;
            --edan-table-border-color: #94a3b8;
            --edan-encabezado-bg: #FBEAD9;
        }

        /* Form Table Grid lines */
        .edan-table {
            border-collapse: collapse;
            width: 100%;
            font-size: 8.5pt;
        }
        .edan-table th, .edan-table td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 2.5px 4px;
            vertical-align: middle;
        }
        .edan-table th {
            background-color: var(--edan-encabezado-bg);
            color: var(--edan-enunciado-color);
            font-weight: 700;
            text-align: center;
        }
        .edan-table td {
            color: var(--edan-respuesta-color);
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }
        .edan-table td.edan-vacio {
            height: 14px;
        }
        .edan-table tr.fila-prueba td {
            height: 14px;
        }
        .edan-table td.edan-parent-td {
            padding: 8px 10px;
        }
        /* Enunciados (rótulos) se mantienen; las respuestas se normalizan:
           negrita, semibold, tamaños grandes y colores de daño → texto normal negro */
        .edan-table td.font-bold,
        .edan-table td.font-semibold {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        .edan-table td.text-amber-700,
        .edan-table td.text-rose-700 {
            color: var(--edan-respuesta-color) !important;
        }
        .edan-table td.bg-slate-50 {
            background-color: #FAFBFC;
            color: #334155;
            font-size: var(--edan-enunciado-size);
            font-weight: 700;
            text-align: right;
            padding-right: 8px;
        }
        .edan-table td.text-\\[7\\.5pt\\] {
            font-size: 7.5pt;
            font-weight: 400;
        }

        /* Tabla del encabezado (título + código EDAN) */
        .edan-header-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-header-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 8px;
            vertical-align: middle;
        }
        /* Codigo EDAN en la cabecera: negrita garantizada (html2canvas) */
        .edan-codigo-valor {
            font-family: Roboto, 'Segoe UI', Arial, sans-serif;
            font-weight: 700 !important;
            font-synthesis: weight;
        }
        .edan-titulo-doc {
            font-size: 9.5pt !important;
            font-weight: 800 !important;
            text-transform: uppercase;
            letter-spacing: -0.01em;
            line-height: 1.2;
            color: #000000 !important;
        }

        /* Tabla excepción (Responsable): sin fondo naranja ni bordes */
        .edan-plain-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-plain-tabla th {
            border: none;
            padding: 4px 6px;
            vertical-align: middle;
            background: transparent;
            font-weight: 700;
            font-size: 8pt;
            color: #334155;
            text-align: center;
        }
        .edan-plain-tabla th.edan-th-nombre {
            font-size: 8pt !important;
        }
        .edan-plain-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 6px;
            vertical-align: middle;
            color: #000000;
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }

        /* Compact print field text */
        .field-label {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-subtitle {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-value {
            font-size: var(--edan-respuesta-size);
            color: var(--edan-respuesta-color);
            font-weight: 400;
        }
        .field-value.font-bold,
        .field-value.font-semibold,
        .field-value.text-base {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        /* Valores del bloque "Responsable" → texto normal negro */
        .respuesta {
            font-size: var(--edan-respuesta-size) !important;
            color: var(--edan-respuesta-color) !important;
            font-weight: 400 !important;
        }

        /* Checkbox styling */
        .edan-checkbox {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 13px;
            height: 13px;
            border: 1.5px solid #000;
            font-weight: bold;
            font-size: 9pt;
            line-height: 1;
        }

        /* Print media overrides */
        @media print {
            @page {
                size: letter portrait;
                margin: 0;
            }
            body {
                background: white !important;
                padding: 0 !important;
            }
            .no-print {
                display: none !important;
            }
            .page-sheet {
                width: 100% !important;
                min-height: 279mm !important;
                height: auto !important;
                max-height: none !important;
                padding: 6mm 8mm !important;
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always !important;
                page-break-inside: auto !important;
            }
            .page-sheet:last-child {
                page-break-after: auto !important;
            }
            #edan-flow-host > div {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .edan-dyn-page {
                height: 279.4mm !important;
                min-height: 279.4mm !important;
                max-height: none !important;
                padding: 8mm 10mm !important;
                page-break-after: always !important;
                overflow: visible !important;
            }
            .edan-dyn-page .edan-page-content,
            .edan-dyn-page .edan-page-footer {
                page-break-inside: avoid !important;
            }
            .edan-table {
                page-break-inside: auto !important;
            }
            .edan-table tr {
                page-break-inside: avoid !important;
            }
        }
    </style>
</head>
<body class="min-h-screen">
    <div id="app" class="flex flex-col min-h-screen">

        <!-- TOP TOOLBAR (NO-PRINT) -->
        <header class="no-print bg-slate-900 text-white border-b border-slate-700 sticky top-0 z-50 shadow-md">
            <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-lg bg-edan-orange flex items-center justify-center font-bold text-lg shadow">
                        <i class="fa-solid fa-file-pdf"></i>
                    </div>
                    <div>
                        <h1 class="font-bold text-base md:text-lg leading-tight">Generador EDAN Bolivia - Vista PDF</h1>
                        <p class="text-xs text-slate-400">Evaluación de Daños y Análisis de Necesidades (Formulario Oficial)</p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <!-- Zoom controls -->
                    <div class="flex items-center bg-slate-800 rounded border border-slate-700 px-1">
                        <button @click="zoomOut" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Reducir"><i class="fa-solid fa-minus"></i></button>
                        <span class="text-xs px-2 text-slate-300 font-mono">{{ Math.round(zoomLevel * 100) }}%</span>
                        <button @click="zoomIn" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Aumentar"><i class="fa-solid fa-plus"></i></button>
                    </div>

                </div>
            </div>
        </header>

        <div class="flex-1 flex overflow-hidden">

            <!-- DOCUMENT CANVAS PREVIEW CONTAINER -->
            <main class="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center bg-slate-700">
                <div class="edan-document transition-transform origin-top" :style="{ transform: \`scale(\${zoomLevel})\` }" id="pdf-container">

                    <!-- PAGE 1 OF 4 -->
                    <div class="page-sheet" id="edan-page1-sheet">
                        <div id="edan-page1-body" class="edan-page-content">
                            <!-- Header Bar / Logos -->
                            <div class="border-b-2 border-black pb-1 mb-2 edan-sheet-header">
                                <!-- Fila 1: logos -->
                                <div class="flex items-center justify-between">
                                    <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-12 w-12 object-contain">
                                    <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-14 w-14 object-contain mx-auto">
                                    <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-12 w-12 object-contain">
                                </div>
                                <!-- Fila 2: título + código EDAN -->
                                <table class="edan-header-tabla mt-1">
                                    <tr>
                                        <td class="w-[62%]">
                                            <span class="edan-titulo-doc">EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES (EDAN)</span>
                                        </td>
                                        <td class="w-[38%] text-center">
                                            <span class="text-slate-700 font-bold text-[8.5pt]">Código EDAN: </span>
                                            <span class="edan-codigo-valor text-[11pt] text-slate-900">{{ edanData.data?.codigo_edan || 'S/C' }}</span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 1. DATOS GENERALES -->
                            <div class="mb-2 edan-block">
                                <table class="edan-table">
                                    <tr>
                                        <td class="edan-parent-td">
                                            <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                                1. DATOS GENERALES
                                            </div>

                                            <div class="flex gap-1 mt-1">
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Departamento:</td>
                                            <td>{{ edanData.data?.departamento?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Provincia:</td>
                                            <td>{{ edanData.data?.provincia?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Municipio:</td>
                                            <td>{{ edanData.data?.municipio?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">N° Localidades afectadas:</td>
                                            <td class="text-center">{{ edanData.data?.num_localidades || 0 }}</td>
                                        </tr>
                                    </table>
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50" style="text-align: center;" colspan="2">Nombre del alcalde municipal</td>
                                            <td class="bg-slate-50" style="text-align: center;">Celular</td>
                                        </tr>
                                        <tr>
                                            <td style="text-align: center;" colspan="2">{{ edanData.data?.usuario_alcalde?.nombre || edanData.data?.alc_nombre || 'Sin registrar' }}</td>
                                            <td style="text-align: center;">{{ edanData.data?.usuario_alcalde?.celular || edanData.data?.alc_celular || '---' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha llenado formulario</td>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha evento adverso</td>
                                            <td class="bg-slate-50 w-[30%]" style="text-align: center;">Hora evento adverso</td>
                                        </tr>
                                        <tr>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_llenado) }}</td>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_evento) }}</td>
                                            <td class="w-[30%]" style="text-align: center;">{{ edanData.data?.hora_evento || '--:--' }}</td>
                                        </tr>
                                    </table>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA
                                </div>
                                <table class="edan-table">
                                    <tbody>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.1. Total Población Afectada:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_poblacion_afectada || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.2. Total de Familias Afectadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_afectadas || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.3. Total de Familias damnificadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_damnificadas || 0 }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 3. INFORMACIÓN DEL MUNICIPIO AFECTADO -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    3. INFORMACIÓN DEL MUNICIPIO AFECTADO
                                </div>

                                <!-- 3.1. Tipo de Evento Adverso -->
                                <div class="mb-2">
                                    <p class="field-subtitle mb-1">3.1. Tipo de Evento Adverso.</p>
                                    <table class="edan-table">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Evento:</td>
                                            <td>{{ activeEvent?.nombre || '----------------' }}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>

                                <!-- 3.2. Impacto en la Población por el Desastre o Emergencia -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 0)">
                                    <p class="field-subtitle mb-1">3.2. Impacto en la Población por el Desastre o Emergencia.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Grupo Etario</th>
                                                <th class="w-[15%]">Nro. Fallecidos</th>
                                                <th class="w-[15%]">Nro. Heridos</th>
                                                <th class="w-[15%]">Nro. Desaparecidos</th>
                                                <th class="w-[25%]">Observaciones:</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="group in populationImpactData" :key="group.id">
                                                <td class="font-medium bg-slate-50">{{ group.nombre }}</td>
                                                <td class="text-center font-bold">{{ group.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ group.heridos }}</td>
                                                <td class="text-center font-bold">{{ group.desaparecidos }}</td>
                                                <td class="text-[7.5pt]">{{ group.observaciones }}</td>
                                            </tr>
                                            <tr class="font-bold bg-slate-100" style="border-top: 2px solid #64748b; border-bottom: 2px solid #64748b;">
                                                <td class="bg-slate-100 font-bold text-center">TOTAL</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.heridos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.desaparecidos }}</td>
                                                <td class="bg-slate-100"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 3.3. Necesidades en Primera Respuesta -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 1)">
                                    <p class="field-subtitle mb-1">3.3. Necesidades en Primera Respuesta</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[35%]">Equipo</th>
                                                <th class="w-[25%]">Requerimiento (Si/No)</th>
                                                <th class="w-[40%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="req in firstResponseReqs" :key="req.name">
                                                <td class="font-medium bg-slate-50">{{ req.name }}</td>
                                                <td class="text-center font-bold">
                                                    <span :class="req.value ? 'text-black' : 'text-slate-400'">{{ req.value ? 'SI' : 'NO' }}</span>
                                                </td>
                                                <td class="text-[7.5pt]">{{ req.obs }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </td>
                                </tr>
                            </table>
                                </div>

                            <!-- 4. SALUD -->
                            <div class="mb-2 edan-block" v-if="grupoActivo(1)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    4. SALUD
                                </div>

                                <!-- 4.1 Daños en Servicios de Salud -->
                                <div class="mb-2" v-if="seccionActiva(1, 0)">
                                    <p class="field-subtitle mb-1">4.1. Daños en Servicios de Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[22%]">Nombre del Establecimiento de Salud</th>
                                                <th rowspan="2" class="w-[18%]">Localidad/Comunidad</th>
                                                <th colspan="3" class="w-[18%]">Nivel de Atención</th>
                                                <th rowspan="2" class="w-[8%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="3" class="w-[22%]">Personal de Salud Afectado</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">1er</th>
                                                <th class="w-[6%]">2do</th>
                                                <th class="w-[6%]">3er</th>
                                                <th class="w-[7%]">N° Med.</th>
                                                <th class="w-[7%]">N° Enf.</th>
                                                <th class="w-[8%]">N° Otros</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in healthServicesList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.localidad }}</td>
        <td class="text-center">{{ item.nivel1 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel2 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel3 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.medicos || 0 }}</td>
        <td class="text-center">{{ item.enfermeras || 0 }}</td>
        <td class="text-center">{{ item.otros || 0 }}</td>
    </tr>
    <tr v-if="healthServicesList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 4.2 Necesidades en Salud -->
                                <div v-if="seccionActiva(1, 1) && isSaludRelevantEvent">
                                    <p class="field-subtitle mb-1">4.2 Necesidades en Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[22%]">Localidad / Comunidad</th>
                                                <th colspan="4" class="w-[28%]">Botiquín (Nro. Personas que requieren atención inmediata)</th>
                                                <th rowspan="2" class="w-[25%]">Otras Necesidades</th>
                                                <th rowspan="2" class="w-[25%]">Observaciones</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[7%]">Incendio</th>
                                                <th class="w-[7%]">Inundación</th>
                                                <th class="w-[7%]">Sequia</th>
                                                <th class="w-[7%]">Otras</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, index) in healthNeedsList" :key="item.id_edan_localidad ?? index">
                                                <td class="font-medium bg-slate-50">{{ item.localidad }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'incendio' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'inundacion' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'sequia' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'otras' ? item.personas : 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.otras_necesidades || 'Ninguna' }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones || '' }}</td>
                                            </tr>
                                            <tr v-if="healthNeedsList.length === 0" class="empty"><td colspan="7"></td></tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>
                        </div>

                        <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                            <div class="text-[7pt] text-slate-500 font-mono">
                                Código EDAN: {{ edanData.data?.codigo_edan || 'S/C' }}
                            </div>
                            <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                            <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                                <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                            </div>
                        </div>

                        </div>

                    <!-- SECCIONES DE IMPACTO (5-12): JS las mide y las empaqueta en hojas carta -->
                    <div id="edan-flow-host">

                            <!-- 5. IMPACTO EN INFRAESTRUCTURAS -->
                            <div class="mb-3" v-if="grupoActivo(2)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    5. IMPACTO EN INFRAESTRUCTURAS
                                </div>

                                <!-- 5.1 Daños en Infraestructura Vial -->
                                <div class="mb-2" v-if="seccionActiva(2, 0)">
                                    <p class="field-subtitle mb-1">5.1 Daños en Infraestructura Vial.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[22%]">Vias de Acceso/Puentes</th>
                                                <th class="w-[20%]">Tramo Loc./Loc.</th>
                                                <th class="w-[12%]">Daño Parcial (Km.)</th>
                                                <th class="w-[12%]">Daño Total (Km.)</th>
                                                <th class="w-[17%]">Necesidades Inmediatas</th>
                                                <th class="w-[17%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in vialDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.via ? 'Vía de Acceso' : (item.puente ? 'Puente' : 'Camino Principal') }}</td>
        <td>{{ item.tramo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? item.km_danio : '-' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? item.km_danio : '-' }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="vialDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 5.2 Daños en Infraestructura Pública -->
                                <div v-if="seccionActiva(2, 1)">
                                    <p class="field-subtitle mb-1">5.2 Daños en Infraestructura Pública.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Localidad / Comunidad</th>
                                                <th class="w-[25%]">Tipo de Estructura</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[21%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in publicInfraList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="font-semibold">{{ item.tipo_estructura }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="publicInfraList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 6. IMPACTO EN SERVICIOS BÁSICOS -->
                            <div class="mb-3" v-if="grupoActivo(3)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    6. IMPACTO EN SERVICIOS BÁSICOS
                                </div>
                                <div v-if="seccionActiva(3, 0)">
                                    <p class="field-subtitle mb-1">6.1. Daño en Servicios Básicos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[25%]">Descripción</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[26%]">Necesidades Inmediatas</th>
                                                <th class="w-[25%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="srv in basicServicesData" :key="srv.key">
                                                <td class="font-medium bg-slate-50">{{ srv.name }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_parcial ? 'X' : '' }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_total ? 'X' : '' }}</td>
                                                <td class="text-[7.5pt]">{{ srv.necesidades }}</td>
                                                <td class="text-[7.5pt]">{{ srv.observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 7. IMPACTO EN EDUCACIÓN -->
                            <div class="mb-3" v-if="grupoActivo(4)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    7. IMPACTO EN EDUCACIÓN
                                </div>

                                <!-- 7.1 Daños en Unidades Educativas -->
                                <div class="mb-2" v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.1. Daños en Unidades Educativas.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[25%]">Nombre del Establecimiento Educativo</th>
                                                <th rowspan="2" class="w-[20%]">Comunidad</th>
                                                <th rowspan="2" class="w-[9%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="2" class="w-[12%]">Suspensión de clases</th>
                                                <th colspan="2" class="w-[12%]">Se perdió material ed.</th>
                                                <th colspan="2" class="w-[10%]">Funciona albergue</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[5%]">SI</th>
                                                <th class="w-[5%]">NO</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationDamageList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ item.funciona_albergue ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.funciona_albergue ? 'X' : '' }}</td>
    </tr>
    <tr v-if="educationDamageList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 7.2 Afectación a Alumnos, Profesores y Administrativos -->
                                <div v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.2. Afectación a Alumnos, Profesores y Administrativos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Establecimiento Educativo</th>
                                                <th class="w-[15%]">N° Estudiantes</th>
                                                <th class="w-[15%]">N° Profesores</th>
                                                <th class="w-[15%]">N° Adminis.</th>
                                                <th class="w-[10%]">Total afectados</th>
                                                <th class="w-[15%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationPeopleList" :key="idx">
        <td>{{ item.nombre }}</td>
        <td class="text-center">{{ item.estudiantes || 0 }}</td>
        <td class="text-center">{{ item.profesores || 0 }}</td>
        <td class="text-center">{{ item.administrativos || 0 }}</td>
        <td class="text-center font-bold">{{ (item.estudiantes || 0) + (item.profesores || 0) + (item.administrativos || 0) }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="educationPeopleList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 8. IMPACTO EN VIVIENDA -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(5)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    8. IMPACTO EN VIVIENDA
                                </div>
                                <p class="field-subtitle mb-1">8.1. Daños en Vivienda.</p>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[30%]">Comunidad</th>
                                            <th class="w-[18%]">N° Viviendas Daño Parcial</th>
                                            <th class="w-[18%]">N° Viviendas Daño Total</th>
                                            <th class="w-[17%]">Necesidades Inmediatas</th>
                                            <th class="w-[17%]">Observaciones</th>
                                        </tr>
                                    </thead>
<tbody>
    <tr v-for="(item, idx) in housingDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.comunidad }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.dano_total || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="housingDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 9. IMPACTO AGROPECUARIO -->
                            <div class="mb-3" v-if="grupoActivo(6)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    9. IMPACTO AGROPECUARIO
                                </div>

                                <!-- 9.1 Daños y Necesidades en Agricultura -->
                                <div class="mb-2" v-if="seccionActiva(6, 0)">
                                    <p class="field-subtitle mb-1">9.1. Daños y Necesidades en Agricultura.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Tipo Cultivo</th>
                                                <th class="w-[15%]">Has. Afectadas</th>
                                                <th class="w-[15%]">Has. Perdidas</th>
                                                <th class="w-[20%]">Necesidades Inmediatas</th>
                                                <th class="w-[20%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, idx) in agricultureDamageList" :key="idx">
                                                <td class="text-center">{{ idx + 1 }}</td>
                                                <td class="font-semibold">{{ item.tipo_cultivo }}</td>
                                                <td class="text-center font-bold text-amber-700">{{ item.hectareas_afectadas || 0 }}</td>
                                                <td class="text-center font-bold text-rose-700">{{ item.hectareas_perdidas || 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones }}</td>
                                            </tr>
                                            <tr v-if="agricultureDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
                                            <tr v-if="agricultureDamageList.length > 0" class="bg-slate-100 font-bold">
                                                <td colspan="2" class="text-right uppercase px-2">TOTAL Has.</td>
                                                <td class="text-center text-amber-800">{{ totalAgriAfectadas }}</td>
                                                <td class="text-center text-rose-800">{{ totalAgriPerdidas }}</td>
                                                <td colspan="2"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 9.2 Daños y Necesidades Pecuarias & 9.3 Infraestructura Productiva -->
                                    <div class="mb-2" v-if="seccionActiva(6, 1)">
                                        <p class="field-subtitle mb-1">9.2. Daños y Necesidades Pecuarias.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[25%]">Tipo (Especie)</th>
                                                    <th class="w-[18%]">Raza</th>
                                                    <th class="w-[18%]">N° Animales Afectados</th>
                                                    <th class="w-[18%]">N° Animales Muertos</th>
                                                    <th class="w-[21%]">Necesidades Inmediatas</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in livestockDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.especie?.nombre || item.tipo || 'Especie' }}</td>
        <td>{{ item.raza || 'Criolla' }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.animales_afectados || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.animales_muertos || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
    </tr>
    <tr v-if="livestockDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                        </table>
                                    </div>

                                    <div class="mb-2" v-if="seccionActiva(6, 2)">
                                        <p class="field-subtitle mb-1">9.3. Daño Infra. Productiva.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[40%]">Tipo</th>
                                                    <th class="w-[30%]">N° Daño Parcial</th>
                                                    <th class="w-[30%]">N° Daño Total</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in productiveInfraList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.tipo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold">{{ item.dano_total || 0 }}</td>
    </tr>
    <tr v-if="productiveInfraList.length === 0" class="empty"><td colspan="3"></td></tr>
</tbody>
                                        </table>
                                    </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 10. IMPACTO EN PROTECCIÓN -->
                            <div class="mb-3" v-if="grupoActivo(7)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    10. IMPACTO EN PROTECCIÓN
                                </div>
                                <div v-if="seccionActiva(7, 0)">
                                    <p class="field-subtitle mb-1">10.1. Necesidades de Protección.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[4%]">N°</th>
                                                <th class="w-[28%]">Población en situación de mayor vulnerabilidad</th>
                                                <th class="w-[10%]">N° Mujeres</th>
                                                <th class="w-[10%]">N° Hombres</th>
                                                <th class="w-[8%]">Total</th>
                                                <th class="w-[12%]">Apoyo Psicosocial</th>
                                                <th class="w-[14%]">Necesidad Reposición Doc.</th>
                                                <th class="w-[14%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(vun, idx) in protectionCatalog" :key="vun.id">
                                                <td class="text-center font-bold bg-slate-50">{{ idx + 1 }}</td>
                                                <td class="font-medium bg-slate-50">{{ vun.nombre }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).mujeres }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).hombres }}</td>
                                                <td class="text-center font-bold bg-slate-100">{{ getProtectionGroupData(vun.id).total }}</td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).apoyo ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).apoyo ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).reposicion ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).reposicion ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-[7.5pt]">{{ getProtectionGroupData(vun.id).observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 11. NECESIDADES HUMANITARIAS -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(8)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    11. NECESIDADES HUMANITARIAS
                                </div>
                                <div v-if="humanitarianItemsLeft.length > 0 || humanitarianItemsRight.length > 0">
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[1%] whitespace-nowrap">Ayuda Humanitaria</th>
                                                <th class="w-[1%] whitespace-nowrap">SI</th>
                                                <th>Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, i) in humanitarianItemsLeft" :key="'L' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                            <tr v-for="(item, i) in humanitarianItemsRight" :key="'R' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS -->
                            <div class="mb-4">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS
                                </div>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[5%]">N°</th>
                                            <th class="w-[95%]">Com./Loc./Barrio</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-if="affectedLocalitiesList.length === 0" class="empty"><td colspan="2"></td></tr>
                                        <tr v-for="(l, i) in affectedLocalitiesList" :key="i">
                                            <td class="text-center font-bold bg-slate-50">{{ i + 1 }}</td>
                                            <td>{{ l?.nombre || l?.etiqueta_lugar || l?.etiqueta || '' }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <div class="mb-4">
                                <table class="edan-plain-tabla">
                                    <thead>
                                        <tr>
                                            <th class="whitespace-nowrap edan-th-nombre">Nombre y apellido del responsable de llenar el formulario:</th>
                                            <th class="whitespace-nowrap">Cargo:</th>
                                            <th class="whitespace-nowrap">Fono / Celular:</th>
                                            <th class="whitespace-nowrap">Correo electrónico:</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.nombre }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.cargo }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.celular }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.correo }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <!-- DECLARACIÓN JURADA DISCLAIMER BANNER -->
                            <div class="p-2 text-center text-[7.5pt] uppercase leading-snug bg-white text-slate-900 mb-4" style="border: 0.3px solid var(--edan-table-border-color);">
                                EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO
                            </div>
                    </div>

                </div>
            </main>
        </div>
    </div>

    <script>
        // Datos EDAN inyectados por SINAGER-SAT
        const initialJsonSample = __EDAN_DATA_JSON__;

        const { createApp, ref, computed, onMounted, nextTick } = Vue;

        createApp({
            setup() {
                const edanData = ref(initialJsonSample);
                const zoomLevel = ref(0.95);
                const isGeneratingPdf = ref(false);

                // Catalogs
                const catalogEvents = computed(() => {
                    const lista = edanData.value.data?.catalogo_eventos;
                    return (Array.isArray(lista) && lista.length) ? lista : [];
                });

                // Catálogo fijo de respaldo (debe espejar PROTECCION_CATALOGO de
                // edanFormularioHtml.ts; solo se usa si 'contenido.proteccion' no llega).
                const PROTECTION_FALLBACK = [
                    { id: 1, nombre: 'Niñas y niños 0-5 años' },
                    { id: 2, nombre: 'Niñas y niños 6-12 años' },
                    { id: 3, nombre: 'Adolescentes' },
                    { id: 4, nombre: 'Mujeres lactantes' },
                    { id: 5, nombre: 'Mujeres embarazadas' },
                    { id: 6, nombre: 'Adultos mayores' },
                    { id: 7, nombre: 'Personas con discapacidad' },
                    { id: 8, nombre: 'Personas con enfermedad crónica' }
                ];
                // Fuente única: las filas de la tabla 10.1 salen del agregado
                // (contenido.proteccion) para no desincronizar catálogo y datos.
                const protectionCatalog = computed(() => {
                    const pre = edanData.value.data?.contenido?.proteccion;
                    if (Array.isArray(pre) && pre.length) return pre.map((g) => ({ id: g.id, nombre: g.nombre }));
                    return PROTECTION_FALLBACK;
                });

                // Zoom controls
                const zoomIn = () => { if (zoomLevel.value < 1.4) zoomLevel.value += 0.05; };
                const zoomOut = () => { if (zoomLevel.value > 0.5) zoomLevel.value -= 0.05; };

                // Date Formatter
                const formatDate = (str) => {
                    if (!str) return '----/--/--';
                    const parts = str.split('T')[0].split('-');
                    if (parts.length === 3) return \`\${parts[2]}/\${parts[1]}/\${parts[0]}\`;
                    return str;
                };

                // 3.1 Event Check
                const isEventTypeActive = (evt) => {
                    const currentEvt = edanData.value.data?.tipo_evento?.nombre?.toUpperCase() || '';
                    return String(evt?.nombre || evt || '').toUpperCase() === currentEvt;
                };

                const activeEvent = computed(() => {
                    const hit = catalogEvents.value.find((e) => isEventTypeActive(e));
                    if (hit) return hit;
                    const nombre = edanData.value.data?.tipo_evento?.nombre || '';
                    return nombre ? { id_tipo_evento: 0, nombre } : null;
                });

                // 3.2 Population Impact (pre-agregado en edanFormularioHtml.ts)
                const populationImpactData = computed(() => edanData.value.data?.contenido?.impacto_poblacion || []);;
                const populationImpactTotals = computed(() => {
                    const rows = populationImpactData.value;
                    const sum = (k) => rows.reduce((acc, g) => acc + (Number(g[k]) || 0), 0);
                    return { fallecidos: sum('fallecidos'), heridos: sum('heridos'), desaparecidos: sum('desaparecidos') };
                });

                // 3.3 First Response (pre-agregado)
                const firstResponseReqs = computed(() => edanData.value.data?.contenido?.primera_respuesta || []);

                // 4. Health (pre-agregado)
                const healthServicesList = computed(() => edanData.value.data?.contenido?.danos_salud || []);

                const healthNeedsList = computed(() => edanData.value.data?.contenido?.necesidad_salud || []);

                const isSaludRelevantEvent = computed(() => {
                    if (modoPrueba.value) return true;
                    const evt = edanData.value.data?.tipo_evento?.nombre || '';
                    return /INCENDIO|INUNDACION|SEQUIA/i.test(evt);
                });

                // 5. Infrastructure (pre-agregado)
                const vialDamageList = computed(() => edanData.value.data?.contenido?.danos_viales || []);

                const publicInfraList = computed(() => edanData.value.data?.contenido?.danos_infra_publica || []);

                // 6. Basic Services (pre-agregado)
                const basicServicesData = computed(() => edanData.value.data?.contenido?.servicios_basicos || []);

                // 7. Education (pre-agregado)
                const educationDamageList = computed(() => edanData.value.data?.contenido?.unidades_educativas || []);

                const educationPeopleList = computed(() => edanData.value.data?.contenido?.afectacion_educacion || []);

                // 8. Housing (pre-agregado)
                const housingDamageList = computed(() => edanData.value.data?.contenido?.danos_vivienda || []);

                // 9. Agriculture & Livestock (pre-agregado)
                const agricultureDamageList = computed(() => edanData.value.data?.contenido?.danos_agricultura || []);

                const totalAgriAfectadas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_afectadas || 0);
                const totalAgriPerdidas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_perdidas || 0);

                const livestockDamageList = computed(() => edanData.value.data?.contenido?.danos_pecuarios || []);

                const productiveInfraList = computed(() => edanData.value.data?.contenido?.infra_productiva || []);

                // 10. Protection Data Matcher (pre-agregado)
                const protectionData = computed(() => edanData.value.data?.contenido?.proteccion || []);
                const getProtectionGroupData = (catId) => {
                    const found = (edanData.value.data?.contenido?.proteccion || []).find(p => p.id === catId);
                    return found || { mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, observaciones: '' };
                };

                // 11. Humanitarian Needs Split (pre-agregado)
                const humanitarianItemsLeft = computed(() => edanData.value.data?.contenido?.humanitarias_izq || []);

                const humanitarianItemsRight = computed(() => edanData.value.data?.contenido?.humanitarias_der || []);

                // 12. Affected Localities List (pre-agregado)
                const affectedLocalitiesList = computed(() => edanData.value.data?.contenido?.localidades || []);

                // Responsable de llenado del formulario
                const responsableUgr = computed(() => {
                    const u = edanData.value.data?.usuario_ugr || {};
                    return {
                        nombre: u.nombre || '---------------------------------',
                        cargo: u.cargo || 'UGR Municipal',
                        celular: u.celular || '----------',
                        correo: u.correo || 'Sin correo registrado'
                    };
                });

                // Matriz de grupos: controla qué bloques del formulario se muestran
                const matriz = computed(() => edanData.value.data?.matriz || { grupos: [] });
                // modoPrueba (lo inyecta el padre en \`data.modoPrueba\`): muestra TODAS las secciones
                // y rellena las tablas vacías con 3 filas en blanco.
                const modoPrueba = ref(Boolean(edanData.value.data?.modoPrueba));
                const grupoActivo = (idx) => modoPrueba.value || Boolean(matriz.value.grupos[idx]?.activo);
                const seccionActiva = (grupoIdx, seccionIdx) => modoPrueba.value || Boolean(matriz.value.grupos?.[grupoIdx]?.secciones?.[seccionIdx]?.activo);

                // ── Modo prueba: inyecta filas en blanco en las tablas sin datos ──
                const FILAS_PRUEBA = 3;
                const columnasReales = (tbl) => {
                    const thead = tbl.querySelector(':scope > thead');
                    if (thead) {
                        let cols = 0;
                        thead.querySelectorAll(':scope > tr').forEach((tr) => {
                            let w = 0;
                            tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                                w += Number(cell.getAttribute('colspan')) || 1;
                            });
                            if (w > cols) cols = w;
                        });
                        if (cols > 0) return cols;
                    }
                    const tr = tbl.querySelector(':scope > tbody > tr');
                    let w = 0;
                    if (tr) tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                        w += Number(cell.getAttribute('colspan')) || 1;
                    });
                    return w;
                };
                const rellenarTablasVacias = () => {
                    document.querySelectorAll('#app table.edan-table').forEach((tbl) => {
                        const tbody = tbl.querySelector(':scope > tbody');
                        if (!tbody) return;
                        const filas = Array.from(tbody.querySelectorAll(':scope > tr'));
                        if (filas.some((tr) => !tr.classList.contains('empty'))) return;
                        filas.forEach((tr) => tr.remove());
                        const cols = columnasReales(tbl);
                        if (cols < 1) return;
                        for (let i = 0; i < FILAS_PRUEBA; i++) {
                            const tr = document.createElement('tr');
                            tr.className = 'fila-prueba';
                            for (let c = 0; c < cols; c++) tr.appendChild(document.createElement('td'));
                            tbody.appendChild(tr);
                        }
                    });
                };

                // ── Paginación ROBUSTA: mide las secciones reales y las empaqueta en hojas carta ──
                const MM_TO_PX = 96 / 25.4;
                const PAGE_MM = 279.4;
                const PAD_T_MM = 8;
                const PAD_B_MM = 8;
                const SAFE_PX = 6;
                const OVERFLOW_TOL = 2;
                const BOTTOM_SAFE_PX = 10;
                const sheetHeaderHtml = \`
                    <div class="border-b-2 border-black pb-1 mb-2">
                        <div class="flex items-center justify-between">
                            <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-10 w-10 object-contain">
                            <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-12 w-12 object-contain">
                            <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-10 w-10 object-contain">
                        </div>
                    </div>\`;
                const sheetFooterHtml = (code, fecha) => \`
                    <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                        <div class="text-[7pt] text-slate-500 font-mono">
                            Código EDAN: \${code}
                        </div>
                        <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                        <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                            <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                        </div>
                    </div>\`;

                let flowBlocksSnapshot = null;
                let flowPaginated = false;
                let paginateRunning = false;
                let pdfExportReady = false;

                window.__edanPdfReady = false;

                const waitForAssets = async () => {
                    const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
                    if (document.fonts?.ready) { try { await Promise.race([document.fonts.ready, timeout(4000)]); } catch { } }
                    const imgs = Array.from(document.images);
                    await Promise.all(imgs.map((i) => {
                        if (!i.decode) return Promise.resolve();
                        try { return Promise.race([i.decode(), timeout(4000)]); } catch { return Promise.resolve(); }
                    }));
                };

                const paginateFlow = () => {
                    if (paginateRunning) return;
                    paginateRunning = true;
                    pdfExportReady = false;
                    window.__edanPdfReady = false;
                    try {
                    const container = document.getElementById('pdf-container');
                    const host = document.getElementById('edan-flow-host');
                    const page1 = document.getElementById('edan-page1-sheet');
                    const page1Body = document.getElementById('edan-page1-body');
                    if (!container || !host || !page1 || !page1Body) return;

                    // Idempotente: eliminar hojas generadas y restaurar los bloques originales para re-medir
                    container.querySelectorAll('.edan-dyn-page').forEach((p) => p.remove());
                    host.style.display = 'block';
                    if (flowBlocksSnapshot) {
                        const hdr = page1Body.querySelector('.edan-sheet-header');
                        Array.from(page1Body.children).filter((el) => el !== hdr).forEach((el) => el.remove());
                        flowBlocksSnapshot.forEach((b) => {
                            if (b.container === 'page1') page1Body.appendChild(b.el);
                            else host.appendChild(b.el);
                        });
                    } else {
                        flowBlocksSnapshot = Array.from(page1Body.children)
                            .filter((el) => !el.classList.contains('edan-sheet-header'))
                            .map((el) => ({ el, container: 'page1' }))
                            .concat(Array.from(host.children).map((el) => ({ el, container: 'flow' })));
                    }

                    // Hoja 1 con altura fija = misma que las hojas generadas (1 hoja = 1 página)
                    page1.style.height = '279.4mm';

                    const code = edanData.value.data?.codigo_edan || 'S/C';
                    const fecha = new Date().toLocaleDateString('es-BO');

                    const makeSheet = (secs) => {
                        const sheet = document.createElement('div');
                        sheet.className = 'page-sheet edan-dyn-page';
                        sheet.style.pageBreakAfter = 'always';
                        sheet.insertAdjacentHTML('beforeend', sheetHeaderHtml);
                        const content = document.createElement('div');
                        content.className = 'edan-page-content';
                        secs.forEach((sec) => content.appendChild(sec));
                        sheet.appendChild(content);
                        sheet.insertAdjacentHTML('beforeend', sheetFooterHtml(code, fecha));
                        return { sheet, content };
                    };

                    const measure = (el) => {
                        if (!el) return 0;
                        const cs = getComputedStyle(el);
                        return el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
                    };

                    // Probe: alto REAL de contenido disponible dentro de una hoja (descuenta header/footer)
                    const probe = makeSheet([]);
                    probe.sheet.style.cssText += ';position:absolute;visibility:hidden;left:-99999px;top:0;pointer-events:none;';
                    document.body.appendChild(probe.sheet);
                    let availPx = probe.content.clientHeight;
                    if (!availPx || availPx < 200) {
                        const full = Math.floor(PAGE_MM * MM_TO_PX);
                        const pad = Math.floor((PAD_T_MM + PAD_B_MM) * MM_TO_PX);
                        const headerH = probe.sheet.firstElementChild?.offsetHeight || 80;
                        const footerH = probe.sheet.querySelector('.edan-page-footer')?.offsetHeight || 60;
                        availPx = full - pad - headerH - footerH;
                    }
                    availPx = Math.max(200, availPx - SAFE_PX - BOTTOM_SAFE_PX);
                    document.body.removeChild(probe.sheet);

                    // Dividir una sección que excede una hoja moviendo filas del tbody más largo.
                    // Trabaja sobre un CLONE al empaquetar (los originales del snapshot quedan intactos,
                    // así la re-paginación es idempotente); en reparación recibe el nodo ya situado.
                    const splitSection = (sec) => {
                        if (measure(sec) <= availPx) return [sec];
                        const tables = Array.from(sec.querySelectorAll('table'));
                        let targetIdx = -1;
                        let maxRows = 1;
                        tables.forEach((t, i) => {
                            const n = t.tBodies[0]?.rows.length || 0;
                            if (n > maxRows) { maxRows = n; targetIdx = i; }
                        });
                        if (targetIdx === -1) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        const tbody = tables[targetIdx].tBodies[0];
                        const cont = sec.cloneNode(true);
                        const cloneTbody = cont.querySelectorAll('table')[targetIdx].tBodies[0];
                        cloneTbody.innerHTML = '';
                        while (tbody.rows.length > 1 && measure(sec) > availPx) {
                            const lastRow = tbody.rows[tbody.rows.length - 1];
                            tbody.removeChild(lastRow);
                            cloneTbody.insertBefore(lastRow, cloneTbody.firstChild);
                        }
                        if (cloneTbody.rows.length === 0) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        return [sec, ...splitSection(cont)];
                    };

                    const sections = flowBlocksSnapshot.filter((b) => (b.el.offsetHeight || 0) > 0);
                    if (!sections.length) {
                        page1.style.pageBreakAfter = 'auto';
                        host.style.display = 'none';
                        flowPaginated = false;
                        return;
                    }

                    // Empaquetado avaro sobre TODOS los bloques (hoja 1 + flujo) en orden DOM.
                    // availPx ya reserva BOTTOM_SAFE_PX: una tabla "cerca del borde" pasa entera
                    // a la siguiente hoja en vez de quedar recortada.
                    const used = new Set();
                    const pages = [];
                    let cur = [];
                    let curH = 0;
                    const flush = () => { if (cur.length) { pages.push(cur); cur = []; curH = 0; } };

                    for (const entry of sections) {
                        const el = entry.el;
                        const h = measure(el);
                        if (h <= availPx) {
                            if (cur.length && curH + h > availPx) flush();
                            cur.push(el);
                            used.add(el);
                            curH += h;
                        } else {
                            flush();
                            const pieces = splitSection(el.cloneNode(true));
                            for (const piece of pieces) {
                                const ph = measure(piece);
                                if (cur.length && curH + ph > availPx) flush();
                                cur.push(piece);
                                used.add(piece);
                                curH += ph;
                            }
                        }
                    }
                    flush();

                    // Primera hoja = hoja 1 (bloques tras el header); el resto son hojas generadas
                    const headerEl = page1Body.querySelector('.edan-sheet-header');
                    Array.from(page1Body.children)
                        .filter((el) => el !== headerEl)
                        .forEach((el) => el.remove());

                    const allSheets = [{ content: page1Body, sheet: page1 }];
                    let lastInserted = page1;
                    pages.forEach((group, idx) => {
                        if (idx === 0) {
                            group.forEach((sec) => page1Body.appendChild(sec));
                        } else {
                            const s = makeSheet(group);
                            lastInserted.insertAdjacentElement('afterend', s.sheet);
                            lastInserted = s.sheet;
                            allSheets.push(s);
                        }
                    });

                    // Descartar originales sobrantes (los divididos quedaron reemplazados por clones)
                    [...page1Body.children].forEach((el) => { if (el !== headerEl && !used.has(el)) el.remove(); });
                    [...host.children].forEach((el) => { if (!used.has(el)) el.remove(); });

                    // Reparación: ninguna hoja (incluida la 1) puede desbordar su contenido.
                    // >1 hijo → mover el último; 1 hijo → intentar dividirlo.
                    let repaired = true;
                    let guard = 0;
                    while (repaired && guard < 30) {
                        repaired = false;
                        guard++;
                        for (let i = 0; i < allSheets.length; i++) {
                            const content = allSheets[i].content;
                            if (content.scrollHeight <= content.clientHeight + OVERFLOW_TOL) continue;
                            if (content.children.length > 1) {
                                const moved = content.lastElementChild;
                                let target = allSheets[i + 1];
                                if (!target) {
                                    target = makeSheet([]);
                                    allSheets[i].sheet.insertAdjacentElement('afterend', target.sheet);
                                    allSheets.splice(i + 1, 0, target);
                                }
                                target.content.insertBefore(moved, target.content.firstChild);
                                repaired = true;
                            } else if (content.children.length === 1) {
                                const only = content.firstElementChild;
                                if (!only) continue;
                                const pieces = splitSection(only);
                                if (pieces.length > 1) {
                                    content.innerHTML = '';
                                    content.appendChild(pieces[0]);
                                    let insertAfter = allSheets[i].sheet;
                                    for (let k = 1; k < pieces.length; k++) {
                                        const ns = makeSheet([]);
                                        ns.content.appendChild(pieces[k]);
                                        insertAfter.insertAdjacentElement('afterend', ns.sheet);
                                        insertAfter = ns.sheet;
                                        allSheets.splice(i + k, 0, ns);
                                    }
                                    repaired = true;
                                } else {
                                    only.style.pageBreakInside = 'auto';
                                    only.style.breakInside = 'auto';
                                }
                            }
                        }
                    }

                    // Control de saltos: sin hoja blanca al final
                    if (allSheets.length > 1) {
                        page1.style.pageBreakAfter = 'always';
                        allSheets[allSheets.length - 1].sheet.style.pageBreakAfter = 'auto';
                    } else {
                        page1.style.pageBreakAfter = 'auto';
                    }

                    // Contador de páginas (centrado en el pie): "N de TOTAL"
                    const totalPages = allSheets.length;
                    allSheets.forEach((s, i) => {
                        const counter = s.sheet.querySelector('.edan-page-counter');
                        if (counter) counter.textContent = \`\${i + 1} de \${totalPages}\`;
                    });

                    host.style.display = 'none';
                    flowPaginated = true;
                    pdfExportReady = true;
                    window.__edanPdfReady = true;
                    } finally {
                        paginateRunning = false;
                    }
                };

                onMounted(() => {
                    nextTick(() => {
                        if (modoPrueba.value) rellenarTablasVacias();
                        paginateFlow();
                    });
                    if (document.fonts?.ready) document.fonts.ready.then(() => paginateFlow());
                    window.addEventListener('load', paginateFlow);
                    window.addEventListener('resize', () => { if (flowPaginated && !isGeneratingPdf.value) paginateFlow(); });
                });

                // Print PDF directly
                const printPDF = () => {
                    window.print();
                };

                const downloadPDF = async () => {
                    isGeneratingPdf.value = true;
                    let originalTransform = '';
                    try {
                        await waitForAssets();
                        await new Promise((r) => requestAnimationFrame(r));
                        paginateFlow();
                        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const element = document.getElementById('pdf-container');
                        originalTransform = element.style.transform;
                        element.style.transform = 'none';
                        element.classList.add('is-exporting');

                        const opt = {
                            margin: 0,
                            filename: \`EDAN_\${edanData.value.data?.codigo_edan?.replace(/\\//g, '-') || 'Bolivia'}.pdf\`,
                            image: { type: 'jpeg', quality: 0.98 },
                            html2canvas: { scale: 2, useCORS: true, logging: false },
                            jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
                            pagebreak: { mode: [], avoid: ['tr'] }
                        };

                        await html2pdf().set(opt).from(element).save();
                    } catch (err) {
                        console.error('PDF Generation Error:', err);
                    } finally {
                        const el = document.getElementById('pdf-container');
                        if (el) {
                            el.classList.remove('is-exporting');
                            el.style.transform = originalTransform;
                        }
                        isGeneratingPdf.value = false;
                    }
                };

                window.__edanDownloadPDF = downloadPDF;
                window.__edanIsGenerating = isGeneratingPdf;

                return {
                    edanData,
                    zoomLevel,
                    isGeneratingPdf,
                    catalogEvents,
                    protectionCatalog,
                    protectionData,
                    zoomIn,
                    zoomOut,
                    formatDate,
                    isEventTypeActive,
                    activeEvent,
                    populationImpactData,
                    populationImpactTotals,
                    firstResponseReqs,
                    healthServicesList,
                    healthNeedsList,
                    isSaludRelevantEvent,
                    vialDamageList,
                    publicInfraList,
                    basicServicesData,
                    educationDamageList,
                    educationPeopleList,
                    housingDamageList,
                    agricultureDamageList,
                    totalAgriAfectadas,
                    totalAgriPerdidas,
                    livestockDamageList,
                    productiveInfraList,
                    getProtectionGroupData,
                    humanitarianItemsLeft,
                    humanitarianItemsRight,
                    affectedLocalitiesList,
                    responsableUgr,
                    matriz,
                    grupoActivo,
                    seccionActiva,
                    printPDF,
                    downloadPDF
                };
            }
        }).mount('#app');
    <\/script>
</body>
</html>`.includes(`<head>`))throw Error(`Plantilla EDAN corrupta: falta <head>`);if(!`<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generador Formulario EDAN Bolivia - PDF Oficial</title>
    <!-- Tailwind CSS -->
    <script src="__BASE_URL__vendor-edan/js/tailwind.js"><\/script>
    <!-- Vue 3 CDN -->
    <script src="__BASE_URL__vendor-edan/js/vue.global.js"><\/script>
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="__BASE_URL__vendor-edan/css/fontawesome.min.css">
    <!-- html2pdf.js for direct PDF download -->
    <script src="__BASE_URL__vendor-edan/js/html2pdf.bundle.min.js"><\/script>

    <style>
        @import url('__BASE_URL__vendor-edan/css/roboto.css');

        body {
            font-family: 'Roboto', sans-serif;
            background-color: #334155;
            color: #0f172a;
        }

        .edan-document {
            font-family: 'Roboto Condensed', 'Roboto', sans-serif;
        }

        /* Printable Sheet Styling */
        .page-sheet {
            width: 215.9mm;
            min-height: 279mm;
            padding: 8mm 10mm;
            margin: 0 auto 24px auto;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        /* Flujo controlado por JS: las secciones viven aquí, se miden y se empaquetan en hojas carta */
        #edan-flow-host {
            width: 215.9mm;
            margin: 0 auto;
            padding: 8mm 10mm;
            background: #ffffff;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
            box-sizing: border-box;
            display: block;
        }
        #edan-flow-host > div {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        /* Hojas reales generadas por JS: altura fija carta para que html2pdf calcule las páginas */
        .edan-dyn-page {
            height: 279.4mm;
            min-height: 0;
        }
        .page-sheet > .edan-page-content,
        .edan-dyn-page .edan-page-content {
            flex: 1 1 auto;
            min-height: 0;
        }
        .edan-dyn-page .edan-page-footer {
            margin-top: 8px;
        }

        /* Durante la exportación se elimina el espaciado entre hojas para que html2pdf
           alinee cada hoja = 1 página sin bandas ni cortes */
        #pdf-container.is-exporting .page-sheet {
            margin: 0 auto !important;
        }
        #pdf-container.is-exporting .edan-dyn-page,
        #pdf-container.is-exporting .page-sheet {
            height: 279.4mm !important;
            min-height: 279.4mm !important;
        }

        /* Exact Orange Palette for EDAN Bolivia */
        .bg-edan-orange {
            background-color: #E67E22 !important;
        }
        .text-edan-orange {
            color: #E67E22 !important;
        }
        .border-edan-orange {
            border-color: #E67E22 !important;
        }
        .bg-edan-light-orange {
            background-color: #FFF7ED !important;
        }
        .text-edan-orange-dark {
            color: #000000 !important;
        }

        /* ═══ Variables globales: ENUNCIADO vs RESPUESTA ═══ */
        :root {
            --edan-enunciado-color: #475569;
            --edan-enunciado-size: 8.5pt;
            --edan-respuesta-color: #000000;
            --edan-respuesta-size: 9pt;
            --edan-table-border-color: #94a3b8;
            --edan-encabezado-bg: #FBEAD9;
        }

        /* Form Table Grid lines */
        .edan-table {
            border-collapse: collapse;
            width: 100%;
            font-size: 8.5pt;
        }
        .edan-table th, .edan-table td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 2.5px 4px;
            vertical-align: middle;
        }
        .edan-table th {
            background-color: var(--edan-encabezado-bg);
            color: var(--edan-enunciado-color);
            font-weight: 700;
            text-align: center;
        }
        .edan-table td {
            color: var(--edan-respuesta-color);
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }
        .edan-table td.edan-vacio {
            height: 14px;
        }
        .edan-table tr.fila-prueba td {
            height: 14px;
        }
        .edan-table td.edan-parent-td {
            padding: 8px 10px;
        }
        /* Enunciados (rótulos) se mantienen; las respuestas se normalizan:
           negrita, semibold, tamaños grandes y colores de daño → texto normal negro */
        .edan-table td.font-bold,
        .edan-table td.font-semibold {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        .edan-table td.text-amber-700,
        .edan-table td.text-rose-700 {
            color: var(--edan-respuesta-color) !important;
        }
        .edan-table td.bg-slate-50 {
            background-color: #FAFBFC;
            color: #334155;
            font-size: var(--edan-enunciado-size);
            font-weight: 700;
            text-align: right;
            padding-right: 8px;
        }
        .edan-table td.text-\\[7\\.5pt\\] {
            font-size: 7.5pt;
            font-weight: 400;
        }

        /* Tabla del encabezado (título + código EDAN) */
        .edan-header-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-header-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 8px;
            vertical-align: middle;
        }
        /* Codigo EDAN en la cabecera: negrita garantizada (html2canvas) */
        .edan-codigo-valor {
            font-family: Roboto, 'Segoe UI', Arial, sans-serif;
            font-weight: 700 !important;
            font-synthesis: weight;
        }
        .edan-titulo-doc {
            font-size: 9.5pt !important;
            font-weight: 800 !important;
            text-transform: uppercase;
            letter-spacing: -0.01em;
            line-height: 1.2;
            color: #000000 !important;
        }

        /* Tabla excepción (Responsable): sin fondo naranja ni bordes */
        .edan-plain-tabla {
            border-collapse: collapse;
            width: 100%;
        }
        .edan-plain-tabla th {
            border: none;
            padding: 4px 6px;
            vertical-align: middle;
            background: transparent;
            font-weight: 700;
            font-size: 8pt;
            color: #334155;
            text-align: center;
        }
        .edan-plain-tabla th.edan-th-nombre {
            font-size: 8pt !important;
        }
        .edan-plain-tabla td {
            border: 0.3px solid var(--edan-table-border-color);
            padding: 4px 6px;
            vertical-align: middle;
            color: #000000;
            font-size: var(--edan-respuesta-size);
            font-weight: 400;
        }

        /* Compact print field text */
        .field-label {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-subtitle {
            font-weight: 700;
            font-size: var(--edan-enunciado-size);
            color: var(--edan-enunciado-color);
        }
        .field-value {
            font-size: var(--edan-respuesta-size);
            color: var(--edan-respuesta-color);
            font-weight: 400;
        }
        .field-value.font-bold,
        .field-value.font-semibold,
        .field-value.text-base {
            font-weight: 400 !important;
            font-size: var(--edan-respuesta-size) !important;
        }
        /* Valores del bloque "Responsable" → texto normal negro */
        .respuesta {
            font-size: var(--edan-respuesta-size) !important;
            color: var(--edan-respuesta-color) !important;
            font-weight: 400 !important;
        }

        /* Checkbox styling */
        .edan-checkbox {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 13px;
            height: 13px;
            border: 1.5px solid #000;
            font-weight: bold;
            font-size: 9pt;
            line-height: 1;
        }

        /* Print media overrides */
        @media print {
            @page {
                size: letter portrait;
                margin: 0;
            }
            body {
                background: white !important;
                padding: 0 !important;
            }
            .no-print {
                display: none !important;
            }
            .page-sheet {
                width: 100% !important;
                min-height: 279mm !important;
                height: auto !important;
                max-height: none !important;
                padding: 6mm 8mm !important;
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always !important;
                page-break-inside: auto !important;
            }
            .page-sheet:last-child {
                page-break-after: auto !important;
            }
            #edan-flow-host > div {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .edan-dyn-page {
                height: 279.4mm !important;
                min-height: 279.4mm !important;
                max-height: none !important;
                padding: 8mm 10mm !important;
                page-break-after: always !important;
                overflow: visible !important;
            }
            .edan-dyn-page .edan-page-content,
            .edan-dyn-page .edan-page-footer {
                page-break-inside: avoid !important;
            }
            .edan-table {
                page-break-inside: auto !important;
            }
            .edan-table tr {
                page-break-inside: avoid !important;
            }
        }
    </style>
</head>
<body class="min-h-screen">
    <div id="app" class="flex flex-col min-h-screen">

        <!-- TOP TOOLBAR (NO-PRINT) -->
        <header class="no-print bg-slate-900 text-white border-b border-slate-700 sticky top-0 z-50 shadow-md">
            <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-lg bg-edan-orange flex items-center justify-center font-bold text-lg shadow">
                        <i class="fa-solid fa-file-pdf"></i>
                    </div>
                    <div>
                        <h1 class="font-bold text-base md:text-lg leading-tight">Generador EDAN Bolivia - Vista PDF</h1>
                        <p class="text-xs text-slate-400">Evaluación de Daños y Análisis de Necesidades (Formulario Oficial)</p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <!-- Zoom controls -->
                    <div class="flex items-center bg-slate-800 rounded border border-slate-700 px-1">
                        <button @click="zoomOut" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Reducir"><i class="fa-solid fa-minus"></i></button>
                        <span class="text-xs px-2 text-slate-300 font-mono">{{ Math.round(zoomLevel * 100) }}%</span>
                        <button @click="zoomIn" class="p-1.5 text-slate-300 hover:text-white text-xs" title="Aumentar"><i class="fa-solid fa-plus"></i></button>
                    </div>

                </div>
            </div>
        </header>

        <div class="flex-1 flex overflow-hidden">

            <!-- DOCUMENT CANVAS PREVIEW CONTAINER -->
            <main class="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center bg-slate-700">
                <div class="edan-document transition-transform origin-top" :style="{ transform: \`scale(\${zoomLevel})\` }" id="pdf-container">

                    <!-- PAGE 1 OF 4 -->
                    <div class="page-sheet" id="edan-page1-sheet">
                        <div id="edan-page1-body" class="edan-page-content">
                            <!-- Header Bar / Logos -->
                            <div class="border-b-2 border-black pb-1 mb-2 edan-sheet-header">
                                <!-- Fila 1: logos -->
                                <div class="flex items-center justify-between">
                                    <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-12 w-12 object-contain">
                                    <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-14 w-14 object-contain mx-auto">
                                    <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-12 w-12 object-contain">
                                </div>
                                <!-- Fila 2: título + código EDAN -->
                                <table class="edan-header-tabla mt-1">
                                    <tr>
                                        <td class="w-[62%]">
                                            <span class="edan-titulo-doc">EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES (EDAN)</span>
                                        </td>
                                        <td class="w-[38%] text-center">
                                            <span class="text-slate-700 font-bold text-[8.5pt]">Código EDAN: </span>
                                            <span class="edan-codigo-valor text-[11pt] text-slate-900">{{ edanData.data?.codigo_edan || 'S/C' }}</span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 1. DATOS GENERALES -->
                            <div class="mb-2 edan-block">
                                <table class="edan-table">
                                    <tr>
                                        <td class="edan-parent-td">
                                            <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                                1. DATOS GENERALES
                                            </div>

                                            <div class="flex gap-1 mt-1">
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Departamento:</td>
                                            <td>{{ edanData.data?.departamento?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Provincia:</td>
                                            <td>{{ edanData.data?.provincia?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Municipio:</td>
                                            <td>{{ edanData.data?.municipio?.nombre || '----------------' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">N° Localidades afectadas:</td>
                                            <td class="text-center">{{ edanData.data?.num_localidades || 0 }}</td>
                                        </tr>
                                    </table>
                                    <table class="edan-table" style="flex: 1;">
                                        <tr>
                                            <td class="bg-slate-50" style="text-align: center;" colspan="2">Nombre del alcalde municipal</td>
                                            <td class="bg-slate-50" style="text-align: center;">Celular</td>
                                        </tr>
                                        <tr>
                                            <td style="text-align: center;" colspan="2">{{ edanData.data?.usuario_alcalde?.nombre || edanData.data?.alc_nombre || 'Sin registrar' }}</td>
                                            <td style="text-align: center;">{{ edanData.data?.usuario_alcalde?.celular || edanData.data?.alc_celular || '---' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha llenado formulario</td>
                                            <td class="bg-slate-50 w-[35%]" style="text-align: center;">Fecha evento adverso</td>
                                            <td class="bg-slate-50 w-[30%]" style="text-align: center;">Hora evento adverso</td>
                                        </tr>
                                        <tr>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_llenado) }}</td>
                                            <td class="w-[35%]" style="text-align: center;">{{ formatDate(edanData.data?.fecha_evento) }}</td>
                                            <td class="w-[30%]" style="text-align: center;">{{ edanData.data?.hora_evento || '--:--' }}</td>
                                        </tr>
                                    </table>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- 2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA
                                </div>
                                <table class="edan-table">
                                    <tbody>
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.1. Total Población Afectada:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_poblacion_afectada || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.2. Total de Familias Afectadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_afectadas || 0 }}</td>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">2.3. Total de Familias damnificadas:</td>
                                            <td class="text-center w-[33%]">{{ edanData.data?.total_familias_damnificadas || 0 }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 3. INFORMACIÓN DEL MUNICIPIO AFECTADO -->
                            <div class="mb-2 edan-block">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    3. INFORMACIÓN DEL MUNICIPIO AFECTADO
                                </div>

                                <!-- 3.1. Tipo de Evento Adverso -->
                                <div class="mb-2">
                                    <p class="field-subtitle mb-1">3.1. Tipo de Evento Adverso.</p>
                                    <table class="edan-table">
                                        <tr>
                                            <td class="bg-slate-50 w-[1%] whitespace-nowrap">Evento:</td>
                                            <td>{{ activeEvent?.nombre || '----------------' }}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>

                                <!-- 3.2. Impacto en la Población por el Desastre o Emergencia -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 0)">
                                    <p class="field-subtitle mb-1">3.2. Impacto en la Población por el Desastre o Emergencia.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Grupo Etario</th>
                                                <th class="w-[15%]">Nro. Fallecidos</th>
                                                <th class="w-[15%]">Nro. Heridos</th>
                                                <th class="w-[15%]">Nro. Desaparecidos</th>
                                                <th class="w-[25%]">Observaciones:</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="group in populationImpactData" :key="group.id">
                                                <td class="font-medium bg-slate-50">{{ group.nombre }}</td>
                                                <td class="text-center font-bold">{{ group.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ group.heridos }}</td>
                                                <td class="text-center font-bold">{{ group.desaparecidos }}</td>
                                                <td class="text-[7.5pt]">{{ group.observaciones }}</td>
                                            </tr>
                                            <tr class="font-bold bg-slate-100" style="border-top: 2px solid #64748b; border-bottom: 2px solid #64748b;">
                                                <td class="bg-slate-100 font-bold text-center">TOTAL</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.fallecidos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.heridos }}</td>
                                                <td class="text-center font-bold">{{ populationImpactTotals.desaparecidos }}</td>
                                                <td class="bg-slate-100"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 3.3. Necesidades en Primera Respuesta -->
                                <div class="mb-2 edan-block" v-if="seccionActiva(0, 1)">
                                    <p class="field-subtitle mb-1">3.3. Necesidades en Primera Respuesta</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[35%]">Equipo</th>
                                                <th class="w-[25%]">Requerimiento (Si/No)</th>
                                                <th class="w-[40%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="req in firstResponseReqs" :key="req.name">
                                                <td class="font-medium bg-slate-50">{{ req.name }}</td>
                                                <td class="text-center font-bold">
                                                    <span :class="req.value ? 'text-black' : 'text-slate-400'">{{ req.value ? 'SI' : 'NO' }}</span>
                                                </td>
                                                <td class="text-[7.5pt]">{{ req.obs }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </td>
                                </tr>
                            </table>
                                </div>

                            <!-- 4. SALUD -->
                            <div class="mb-2 edan-block" v-if="grupoActivo(1)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    4. SALUD
                                </div>

                                <!-- 4.1 Daños en Servicios de Salud -->
                                <div class="mb-2" v-if="seccionActiva(1, 0)">
                                    <p class="field-subtitle mb-1">4.1. Daños en Servicios de Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[22%]">Nombre del Establecimiento de Salud</th>
                                                <th rowspan="2" class="w-[18%]">Localidad/Comunidad</th>
                                                <th colspan="3" class="w-[18%]">Nivel de Atención</th>
                                                <th rowspan="2" class="w-[8%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="3" class="w-[22%]">Personal de Salud Afectado</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">1er</th>
                                                <th class="w-[6%]">2do</th>
                                                <th class="w-[6%]">3er</th>
                                                <th class="w-[7%]">N° Med.</th>
                                                <th class="w-[7%]">N° Enf.</th>
                                                <th class="w-[8%]">N° Otros</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in healthServicesList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.localidad }}</td>
        <td class="text-center">{{ item.nivel1 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel2 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.nivel3 ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.medicos || 0 }}</td>
        <td class="text-center">{{ item.enfermeras || 0 }}</td>
        <td class="text-center">{{ item.otros || 0 }}</td>
    </tr>
    <tr v-if="healthServicesList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 4.2 Necesidades en Salud -->
                                <div v-if="seccionActiva(1, 1) && isSaludRelevantEvent">
                                    <p class="field-subtitle mb-1">4.2 Necesidades en Salud.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[22%]">Localidad / Comunidad</th>
                                                <th colspan="4" class="w-[28%]">Botiquín (Nro. Personas que requieren atención inmediata)</th>
                                                <th rowspan="2" class="w-[25%]">Otras Necesidades</th>
                                                <th rowspan="2" class="w-[25%]">Observaciones</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[7%]">Incendio</th>
                                                <th class="w-[7%]">Inundación</th>
                                                <th class="w-[7%]">Sequia</th>
                                                <th class="w-[7%]">Otras</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, index) in healthNeedsList" :key="item.id_edan_localidad ?? index">
                                                <td class="font-medium bg-slate-50">{{ item.localidad }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'incendio' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'inundacion' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'sequia' ? item.personas : 0 }}</td>
                                                <td class="text-center font-bold">{{ item.bucket === 'otras' ? item.personas : 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.otras_necesidades || 'Ninguna' }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones || '' }}</td>
                                            </tr>
                                            <tr v-if="healthNeedsList.length === 0" class="empty"><td colspan="7"></td></tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>
                        </div>

                        <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                            <div class="text-[7pt] text-slate-500 font-mono">
                                Código EDAN: {{ edanData.data?.codigo_edan || 'S/C' }}
                            </div>
                            <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                            <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                                <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                            </div>
                        </div>

                        </div>

                    <!-- SECCIONES DE IMPACTO (5-12): JS las mide y las empaqueta en hojas carta -->
                    <div id="edan-flow-host">

                            <!-- 5. IMPACTO EN INFRAESTRUCTURAS -->
                            <div class="mb-3" v-if="grupoActivo(2)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    5. IMPACTO EN INFRAESTRUCTURAS
                                </div>

                                <!-- 5.1 Daños en Infraestructura Vial -->
                                <div class="mb-2" v-if="seccionActiva(2, 0)">
                                    <p class="field-subtitle mb-1">5.1 Daños en Infraestructura Vial.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[22%]">Vias de Acceso/Puentes</th>
                                                <th class="w-[20%]">Tramo Loc./Loc.</th>
                                                <th class="w-[12%]">Daño Parcial (Km.)</th>
                                                <th class="w-[12%]">Daño Total (Km.)</th>
                                                <th class="w-[17%]">Necesidades Inmediatas</th>
                                                <th class="w-[17%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in vialDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.via ? 'Vía de Acceso' : (item.puente ? 'Puente' : 'Camino Principal') }}</td>
        <td>{{ item.tramo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? item.km_danio : '-' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? item.km_danio : '-' }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="vialDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 5.2 Daños en Infraestructura Pública -->
                                <div v-if="seccionActiva(2, 1)">
                                    <p class="field-subtitle mb-1">5.2 Daños en Infraestructura Pública.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Localidad / Comunidad</th>
                                                <th class="w-[25%]">Tipo de Estructura</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[21%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in publicInfraList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="font-semibold">{{ item.tipo_estructura }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center font-bold">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="publicInfraList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 6. IMPACTO EN SERVICIOS BÁSICOS -->
                            <div class="mb-3" v-if="grupoActivo(3)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    6. IMPACTO EN SERVICIOS BÁSICOS
                                </div>
                                <div v-if="seccionActiva(3, 0)">
                                    <p class="field-subtitle mb-1">6.1. Daño en Servicios Básicos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[25%]">Descripción</th>
                                                <th class="w-[12%]">Daño Parcial</th>
                                                <th class="w-[12%]">Daño Total</th>
                                                <th class="w-[26%]">Necesidades Inmediatas</th>
                                                <th class="w-[25%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="srv in basicServicesData" :key="srv.key">
                                                <td class="font-medium bg-slate-50">{{ srv.name }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_parcial ? 'X' : '' }}</td>
                                                <td class="text-center font-bold">{{ srv.dano_total ? 'X' : '' }}</td>
                                                <td class="text-[7.5pt]">{{ srv.necesidades }}</td>
                                                <td class="text-[7.5pt]">{{ srv.observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 7. IMPACTO EN EDUCACIÓN -->
                            <div class="mb-3" v-if="grupoActivo(4)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    7. IMPACTO EN EDUCACIÓN
                                </div>

                                <!-- 7.1 Daños en Unidades Educativas -->
                                <div class="mb-2" v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.1. Daños en Unidades Educativas.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th rowspan="2" class="w-[4%]">N°</th>
                                                <th rowspan="2" class="w-[25%]">Nombre del Establecimiento Educativo</th>
                                                <th rowspan="2" class="w-[20%]">Comunidad</th>
                                                <th rowspan="2" class="w-[9%]">Daño Parcial</th>
                                                <th rowspan="2" class="w-[8%]">Daño Total</th>
                                                <th colspan="2" class="w-[12%]">Suspensión de clases</th>
                                                <th colspan="2" class="w-[12%]">Se perdió material ed.</th>
                                                <th colspan="2" class="w-[10%]">Funciona albergue</th>
                                            </tr>
                                            <tr>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[6%]">SI</th>
                                                <th class="w-[6%]">NO</th>
                                                <th class="w-[5%]">SI</th>
                                                <th class="w-[5%]">NO</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationDamageList" :key="idx">
        <td class="text-center">{{ idx + 1 }}</td>
        <td>{{ item.nombre }}</td>
        <td>{{ item.comunidad }}</td>
        <td class="text-center">{{ item.dano_parcial ? 'X' : '' }}</td>
        <td class="text-center">{{ item.dano_total ? 'X' : '' }}</td>
        <td class="text-center">{{ item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.suspension_clases ? 'X' : '' }}</td>
        <td class="text-center">{{ item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.perdida_material ? 'X' : '' }}</td>
        <td class="text-center">{{ item.funciona_albergue ? 'X' : '' }}</td>
        <td class="text-center">{{ !item.funciona_albergue ? 'X' : '' }}</td>
    </tr>
    <tr v-if="educationDamageList.length === 0" class="empty"><td colspan="11"></td></tr>
</tbody>
                                    </table>
                                </div>

                                <!-- 7.2 Afectación a Alumnos, Profesores y Administrativos -->
                                <div v-if="seccionActiva(4, 0)">
                                    <p class="field-subtitle mb-1">7.2. Afectación a Alumnos, Profesores y Administrativos.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[30%]">Establecimiento Educativo</th>
                                                <th class="w-[15%]">N° Estudiantes</th>
                                                <th class="w-[15%]">N° Profesores</th>
                                                <th class="w-[15%]">N° Adminis.</th>
                                                <th class="w-[10%]">Total afectados</th>
                                                <th class="w-[15%]">Observaciones</th>
                                            </tr>
                                        </thead>
<tbody>
    <tr v-for="(item, idx) in educationPeopleList" :key="idx">
        <td>{{ item.nombre }}</td>
        <td class="text-center">{{ item.estudiantes || 0 }}</td>
        <td class="text-center">{{ item.profesores || 0 }}</td>
        <td class="text-center">{{ item.administrativos || 0 }}</td>
        <td class="text-center font-bold">{{ (item.estudiantes || 0) + (item.profesores || 0) + (item.administrativos || 0) }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="educationPeopleList.length === 0" class="empty"><td colspan="6"></td></tr>
</tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 8. IMPACTO EN VIVIENDA -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(5)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    8. IMPACTO EN VIVIENDA
                                </div>
                                <p class="field-subtitle mb-1">8.1. Daños en Vivienda.</p>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[30%]">Comunidad</th>
                                            <th class="w-[18%]">N° Viviendas Daño Parcial</th>
                                            <th class="w-[18%]">N° Viviendas Daño Total</th>
                                            <th class="w-[17%]">Necesidades Inmediatas</th>
                                            <th class="w-[17%]">Observaciones</th>
                                        </tr>
                                    </thead>
<tbody>
    <tr v-for="(item, idx) in housingDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.comunidad }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.dano_total || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
        <td class="text-[7.5pt]">{{ item.observaciones }}</td>
    </tr>
    <tr v-if="housingDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 9. IMPACTO AGROPECUARIO -->
                            <div class="mb-3" v-if="grupoActivo(6)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    9. IMPACTO AGROPECUARIO
                                </div>

                                <!-- 9.1 Daños y Necesidades en Agricultura -->
                                <div class="mb-2" v-if="seccionActiva(6, 0)">
                                    <p class="field-subtitle mb-1">9.1. Daños y Necesidades en Agricultura.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[5%]">N°</th>
                                                <th class="w-[25%]">Tipo Cultivo</th>
                                                <th class="w-[15%]">Has. Afectadas</th>
                                                <th class="w-[15%]">Has. Perdidas</th>
                                                <th class="w-[20%]">Necesidades Inmediatas</th>
                                                <th class="w-[20%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, idx) in agricultureDamageList" :key="idx">
                                                <td class="text-center">{{ idx + 1 }}</td>
                                                <td class="font-semibold">{{ item.tipo_cultivo }}</td>
                                                <td class="text-center font-bold text-amber-700">{{ item.hectareas_afectadas || 0 }}</td>
                                                <td class="text-center font-bold text-rose-700">{{ item.hectareas_perdidas || 0 }}</td>
                                                <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
                                                <td class="text-[7.5pt]">{{ item.observaciones }}</td>
                                            </tr>
                                            <tr v-if="agricultureDamageList.length === 0" class="empty"><td colspan="6"></td></tr>
                                            <tr v-if="agricultureDamageList.length > 0" class="bg-slate-100 font-bold">
                                                <td colspan="2" class="text-right uppercase px-2">TOTAL Has.</td>
                                                <td class="text-center text-amber-800">{{ totalAgriAfectadas }}</td>
                                                <td class="text-center text-rose-800">{{ totalAgriPerdidas }}</td>
                                                <td colspan="2"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- 9.2 Daños y Necesidades Pecuarias & 9.3 Infraestructura Productiva -->
                                    <div class="mb-2" v-if="seccionActiva(6, 1)">
                                        <p class="field-subtitle mb-1">9.2. Daños y Necesidades Pecuarias.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[25%]">Tipo (Especie)</th>
                                                    <th class="w-[18%]">Raza</th>
                                                    <th class="w-[18%]">N° Animales Afectados</th>
                                                    <th class="w-[18%]">N° Animales Muertos</th>
                                                    <th class="w-[21%]">Necesidades Inmediatas</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in livestockDamageList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.especie?.nombre || item.tipo || 'Especie' }}</td>
        <td>{{ item.raza || 'Criolla' }}</td>
        <td class="text-center font-bold text-amber-700">{{ item.animales_afectados || 0 }}</td>
        <td class="text-center font-bold text-rose-700">{{ item.animales_muertos || 0 }}</td>
        <td class="text-[7.5pt]">{{ item.necesidades_inmediatas }}</td>
    </tr>
    <tr v-if="livestockDamageList.length === 0" class="empty"><td colspan="5"></td></tr>
</tbody>
                                        </table>
                                    </div>

                                    <div class="mb-2" v-if="seccionActiva(6, 2)">
                                        <p class="field-subtitle mb-1">9.3. Daño Infra. Productiva.</p>
                                        <table class="edan-table">
                                            <thead>
                                                <tr>
                                                    <th class="w-[40%]">Tipo</th>
                                                    <th class="w-[30%]">N° Daño Parcial</th>
                                                    <th class="w-[30%]">N° Daño Total</th>
                                                </tr>
                                            </thead>
<tbody>
    <tr v-for="(item, idx) in productiveInfraList" :key="idx">
        <td class="font-medium bg-slate-50">{{ item.tipo }}</td>
        <td class="text-center font-bold">{{ item.dano_parcial || 0 }}</td>
        <td class="text-center font-bold">{{ item.dano_total || 0 }}</td>
    </tr>
    <tr v-if="productiveInfraList.length === 0" class="empty"><td colspan="3"></td></tr>
</tbody>
                                        </table>
                                    </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 10. IMPACTO EN PROTECCIÓN -->
                            <div class="mb-3" v-if="grupoActivo(7)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    10. IMPACTO EN PROTECCIÓN
                                </div>
                                <div v-if="seccionActiva(7, 0)">
                                    <p class="field-subtitle mb-1">10.1. Necesidades de Protección.</p>
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[4%]">N°</th>
                                                <th class="w-[28%]">Población en situación de mayor vulnerabilidad</th>
                                                <th class="w-[10%]">N° Mujeres</th>
                                                <th class="w-[10%]">N° Hombres</th>
                                                <th class="w-[8%]">Total</th>
                                                <th class="w-[12%]">Apoyo Psicosocial</th>
                                                <th class="w-[14%]">Necesidad Reposición Doc.</th>
                                                <th class="w-[14%]">Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(vun, idx) in protectionCatalog" :key="vun.id">
                                                <td class="text-center font-bold bg-slate-50">{{ idx + 1 }}</td>
                                                <td class="font-medium bg-slate-50">{{ vun.nombre }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).mujeres }}</td>
                                                <td class="text-center font-bold">{{ getProtectionGroupData(vun.id).hombres }}</td>
                                                <td class="text-center font-bold bg-slate-100">{{ getProtectionGroupData(vun.id).total }}</td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).apoyo ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).apoyo ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-center font-bold"><span :class="getProtectionGroupData(vun.id).reposicion ? 'text-black' : 'text-slate-400'">{{ getProtectionGroupData(vun.id).reposicion ? 'SI' : 'NO' }}</span></td>
                                                <td class="text-[7.5pt]">{{ getProtectionGroupData(vun.id).observaciones }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 11. NECESIDADES HUMANITARIAS -->
                            <div class="mb-3 edan-section" v-if="grupoActivo(8)">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    11. NECESIDADES HUMANITARIAS
                                </div>
                                <div v-if="humanitarianItemsLeft.length > 0 || humanitarianItemsRight.length > 0">
                                    <table class="edan-table">
                                        <thead>
                                            <tr>
                                                <th class="w-[1%] whitespace-nowrap">Ayuda Humanitaria</th>
                                                <th class="w-[1%] whitespace-nowrap">SI</th>
                                                <th>Observaciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="(item, i) in humanitarianItemsLeft" :key="'L' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                            <tr v-for="(item, i) in humanitarianItemsRight" :key="'R' + i">
                                                <template v-if="item && item.name">
                                                    <td class="font-medium bg-slate-50 whitespace-nowrap">{{ item.name }}</td>
                                                    <td class="text-center font-bold whitespace-nowrap">{{ item.active ? 'X' : '' }}</td>
                                                    <td class="text-[7.5pt]">{{ item.obs }}</td>
                                                </template>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <!-- 12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS -->
                            <div class="mb-4">
                            <table class="edan-table">
                                <tr>
                                    <td class="edan-parent-td">
                                <div class="text-edan-orange-dark text-[8.5pt] font-bold uppercase pl-0.5 pr-2 py-0.5 mb-1">
                                    12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS
                                </div>
                                <table class="edan-table">
                                    <thead>
                                        <tr>
                                            <th class="w-[5%]">N°</th>
                                            <th class="w-[95%]">Com./Loc./Barrio</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-if="affectedLocalitiesList.length === 0" class="empty"><td colspan="2"></td></tr>
                                        <tr v-for="(l, i) in affectedLocalitiesList" :key="i">
                                            <td class="text-center font-bold bg-slate-50">{{ i + 1 }}</td>
                                            <td>{{ l?.nombre || l?.etiqueta_lugar || l?.etiqueta || '' }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                    </td>
                                </tr>
                            </table>
                            </div>

                            <div class="mb-4">
                                <table class="edan-plain-tabla">
                                    <thead>
                                        <tr>
                                            <th class="whitespace-nowrap edan-th-nombre">Nombre y apellido del responsable de llenar el formulario:</th>
                                            <th class="whitespace-nowrap">Cargo:</th>
                                            <th class="whitespace-nowrap">Fono / Celular:</th>
                                            <th class="whitespace-nowrap">Correo electrónico:</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.nombre }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.cargo }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.celular }}</td>
                                            <td class="text-center whitespace-nowrap">{{ responsableUgr.correo }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <!-- DECLARACIÓN JURADA DISCLAIMER BANNER -->
                            <div class="p-2 text-center text-[7.5pt] uppercase leading-snug bg-white text-slate-900 mb-4" style="border: 0.3px solid var(--edan-table-border-color);">
                                EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO
                            </div>
                    </div>

                </div>
            </main>
        </div>
    </div>

    <script>
        // Datos EDAN inyectados por SINAGER-SAT
        const initialJsonSample = __EDAN_DATA_JSON__;

        const { createApp, ref, computed, onMounted, nextTick } = Vue;

        createApp({
            setup() {
                const edanData = ref(initialJsonSample);
                const zoomLevel = ref(0.95);
                const isGeneratingPdf = ref(false);

                // Catalogs
                const catalogEvents = computed(() => {
                    const lista = edanData.value.data?.catalogo_eventos;
                    return (Array.isArray(lista) && lista.length) ? lista : [];
                });

                // Catálogo fijo de respaldo (debe espejar PROTECCION_CATALOGO de
                // edanFormularioHtml.ts; solo se usa si 'contenido.proteccion' no llega).
                const PROTECTION_FALLBACK = [
                    { id: 1, nombre: 'Niñas y niños 0-5 años' },
                    { id: 2, nombre: 'Niñas y niños 6-12 años' },
                    { id: 3, nombre: 'Adolescentes' },
                    { id: 4, nombre: 'Mujeres lactantes' },
                    { id: 5, nombre: 'Mujeres embarazadas' },
                    { id: 6, nombre: 'Adultos mayores' },
                    { id: 7, nombre: 'Personas con discapacidad' },
                    { id: 8, nombre: 'Personas con enfermedad crónica' }
                ];
                // Fuente única: las filas de la tabla 10.1 salen del agregado
                // (contenido.proteccion) para no desincronizar catálogo y datos.
                const protectionCatalog = computed(() => {
                    const pre = edanData.value.data?.contenido?.proteccion;
                    if (Array.isArray(pre) && pre.length) return pre.map((g) => ({ id: g.id, nombre: g.nombre }));
                    return PROTECTION_FALLBACK;
                });

                // Zoom controls
                const zoomIn = () => { if (zoomLevel.value < 1.4) zoomLevel.value += 0.05; };
                const zoomOut = () => { if (zoomLevel.value > 0.5) zoomLevel.value -= 0.05; };

                // Date Formatter
                const formatDate = (str) => {
                    if (!str) return '----/--/--';
                    const parts = str.split('T')[0].split('-');
                    if (parts.length === 3) return \`\${parts[2]}/\${parts[1]}/\${parts[0]}\`;
                    return str;
                };

                // 3.1 Event Check
                const isEventTypeActive = (evt) => {
                    const currentEvt = edanData.value.data?.tipo_evento?.nombre?.toUpperCase() || '';
                    return String(evt?.nombre || evt || '').toUpperCase() === currentEvt;
                };

                const activeEvent = computed(() => {
                    const hit = catalogEvents.value.find((e) => isEventTypeActive(e));
                    if (hit) return hit;
                    const nombre = edanData.value.data?.tipo_evento?.nombre || '';
                    return nombre ? { id_tipo_evento: 0, nombre } : null;
                });

                // 3.2 Population Impact (pre-agregado en edanFormularioHtml.ts)
                const populationImpactData = computed(() => edanData.value.data?.contenido?.impacto_poblacion || []);;
                const populationImpactTotals = computed(() => {
                    const rows = populationImpactData.value;
                    const sum = (k) => rows.reduce((acc, g) => acc + (Number(g[k]) || 0), 0);
                    return { fallecidos: sum('fallecidos'), heridos: sum('heridos'), desaparecidos: sum('desaparecidos') };
                });

                // 3.3 First Response (pre-agregado)
                const firstResponseReqs = computed(() => edanData.value.data?.contenido?.primera_respuesta || []);

                // 4. Health (pre-agregado)
                const healthServicesList = computed(() => edanData.value.data?.contenido?.danos_salud || []);

                const healthNeedsList = computed(() => edanData.value.data?.contenido?.necesidad_salud || []);

                const isSaludRelevantEvent = computed(() => {
                    if (modoPrueba.value) return true;
                    const evt = edanData.value.data?.tipo_evento?.nombre || '';
                    return /INCENDIO|INUNDACION|SEQUIA/i.test(evt);
                });

                // 5. Infrastructure (pre-agregado)
                const vialDamageList = computed(() => edanData.value.data?.contenido?.danos_viales || []);

                const publicInfraList = computed(() => edanData.value.data?.contenido?.danos_infra_publica || []);

                // 6. Basic Services (pre-agregado)
                const basicServicesData = computed(() => edanData.value.data?.contenido?.servicios_basicos || []);

                // 7. Education (pre-agregado)
                const educationDamageList = computed(() => edanData.value.data?.contenido?.unidades_educativas || []);

                const educationPeopleList = computed(() => edanData.value.data?.contenido?.afectacion_educacion || []);

                // 8. Housing (pre-agregado)
                const housingDamageList = computed(() => edanData.value.data?.contenido?.danos_vivienda || []);

                // 9. Agriculture & Livestock (pre-agregado)
                const agricultureDamageList = computed(() => edanData.value.data?.contenido?.danos_agricultura || []);

                const totalAgriAfectadas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_afectadas || 0);
                const totalAgriPerdidas = computed(() => edanData.value.data?.contenido?.totales_agricultura?.hectareas_perdidas || 0);

                const livestockDamageList = computed(() => edanData.value.data?.contenido?.danos_pecuarios || []);

                const productiveInfraList = computed(() => edanData.value.data?.contenido?.infra_productiva || []);

                // 10. Protection Data Matcher (pre-agregado)
                const protectionData = computed(() => edanData.value.data?.contenido?.proteccion || []);
                const getProtectionGroupData = (catId) => {
                    const found = (edanData.value.data?.contenido?.proteccion || []).find(p => p.id === catId);
                    return found || { mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, observaciones: '' };
                };

                // 11. Humanitarian Needs Split (pre-agregado)
                const humanitarianItemsLeft = computed(() => edanData.value.data?.contenido?.humanitarias_izq || []);

                const humanitarianItemsRight = computed(() => edanData.value.data?.contenido?.humanitarias_der || []);

                // 12. Affected Localities List (pre-agregado)
                const affectedLocalitiesList = computed(() => edanData.value.data?.contenido?.localidades || []);

                // Responsable de llenado del formulario
                const responsableUgr = computed(() => {
                    const u = edanData.value.data?.usuario_ugr || {};
                    return {
                        nombre: u.nombre || '---------------------------------',
                        cargo: u.cargo || 'UGR Municipal',
                        celular: u.celular || '----------',
                        correo: u.correo || 'Sin correo registrado'
                    };
                });

                // Matriz de grupos: controla qué bloques del formulario se muestran
                const matriz = computed(() => edanData.value.data?.matriz || { grupos: [] });
                // modoPrueba (lo inyecta el padre en \`data.modoPrueba\`): muestra TODAS las secciones
                // y rellena las tablas vacías con 3 filas en blanco.
                const modoPrueba = ref(Boolean(edanData.value.data?.modoPrueba));
                const grupoActivo = (idx) => modoPrueba.value || Boolean(matriz.value.grupos[idx]?.activo);
                const seccionActiva = (grupoIdx, seccionIdx) => modoPrueba.value || Boolean(matriz.value.grupos?.[grupoIdx]?.secciones?.[seccionIdx]?.activo);

                // ── Modo prueba: inyecta filas en blanco en las tablas sin datos ──
                const FILAS_PRUEBA = 3;
                const columnasReales = (tbl) => {
                    const thead = tbl.querySelector(':scope > thead');
                    if (thead) {
                        let cols = 0;
                        thead.querySelectorAll(':scope > tr').forEach((tr) => {
                            let w = 0;
                            tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                                w += Number(cell.getAttribute('colspan')) || 1;
                            });
                            if (w > cols) cols = w;
                        });
                        if (cols > 0) return cols;
                    }
                    const tr = tbl.querySelector(':scope > tbody > tr');
                    let w = 0;
                    if (tr) tr.querySelectorAll(':scope > th, :scope > td').forEach((cell) => {
                        w += Number(cell.getAttribute('colspan')) || 1;
                    });
                    return w;
                };
                const rellenarTablasVacias = () => {
                    document.querySelectorAll('#app table.edan-table').forEach((tbl) => {
                        const tbody = tbl.querySelector(':scope > tbody');
                        if (!tbody) return;
                        const filas = Array.from(tbody.querySelectorAll(':scope > tr'));
                        if (filas.some((tr) => !tr.classList.contains('empty'))) return;
                        filas.forEach((tr) => tr.remove());
                        const cols = columnasReales(tbl);
                        if (cols < 1) return;
                        for (let i = 0; i < FILAS_PRUEBA; i++) {
                            const tr = document.createElement('tr');
                            tr.className = 'fila-prueba';
                            for (let c = 0; c < cols; c++) tr.appendChild(document.createElement('td'));
                            tbody.appendChild(tr);
                        }
                    });
                };

                // ── Paginación ROBUSTA: mide las secciones reales y las empaqueta en hojas carta ──
                const MM_TO_PX = 96 / 25.4;
                const PAGE_MM = 279.4;
                const PAD_T_MM = 8;
                const PAD_B_MM = 8;
                const SAFE_PX = 6;
                const OVERFLOW_TOL = 2;
                const BOTTOM_SAFE_PX = 10;
                const sheetHeaderHtml = \`
                    <div class="border-b-2 border-black pb-1 mb-2">
                        <div class="flex items-center justify-between">
                            <img src="__BASE_URL__images/logo1.png" alt="Logo 1" class="h-10 w-10 object-contain">
                            <img src="__BASE_URL__images/logo2.png" alt="Logo 2" class="h-12 w-12 object-contain">
                            <img src="__BASE_URL__images/logo3.png" alt="Logo 3" class="h-10 w-10 object-contain">
                        </div>
                    </div>\`;
                const sheetFooterHtml = (code, fecha) => \`
                    <div class="pt-2 border-t border-slate-300 flex justify-between items-end edan-page-footer relative">
                        <div class="text-[7pt] text-slate-500 font-mono">
                            Código EDAN: \${code}
                        </div>
                        <div class="edan-page-counter text-[7pt] text-slate-500 font-mono" style="position: absolute; left: 50%; transform: translateX(-50%);">1 de 1</div>
                        <div class="w-40 h-12 border border-dashed border-slate-300 rounded flex items-center justify-center text-center px-2 bg-slate-100/40">
                            <span class="text-[6px] font-semibold text-slate-400 uppercase tracking-wide">Sello del Gobierno Autónomo Municipal</span>
                        </div>
                    </div>\`;

                let flowBlocksSnapshot = null;
                let flowPaginated = false;
                let paginateRunning = false;
                let pdfExportReady = false;

                window.__edanPdfReady = false;

                const waitForAssets = async () => {
                    const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
                    if (document.fonts?.ready) { try { await Promise.race([document.fonts.ready, timeout(4000)]); } catch { } }
                    const imgs = Array.from(document.images);
                    await Promise.all(imgs.map((i) => {
                        if (!i.decode) return Promise.resolve();
                        try { return Promise.race([i.decode(), timeout(4000)]); } catch { return Promise.resolve(); }
                    }));
                };

                const paginateFlow = () => {
                    if (paginateRunning) return;
                    paginateRunning = true;
                    pdfExportReady = false;
                    window.__edanPdfReady = false;
                    try {
                    const container = document.getElementById('pdf-container');
                    const host = document.getElementById('edan-flow-host');
                    const page1 = document.getElementById('edan-page1-sheet');
                    const page1Body = document.getElementById('edan-page1-body');
                    if (!container || !host || !page1 || !page1Body) return;

                    // Idempotente: eliminar hojas generadas y restaurar los bloques originales para re-medir
                    container.querySelectorAll('.edan-dyn-page').forEach((p) => p.remove());
                    host.style.display = 'block';
                    if (flowBlocksSnapshot) {
                        const hdr = page1Body.querySelector('.edan-sheet-header');
                        Array.from(page1Body.children).filter((el) => el !== hdr).forEach((el) => el.remove());
                        flowBlocksSnapshot.forEach((b) => {
                            if (b.container === 'page1') page1Body.appendChild(b.el);
                            else host.appendChild(b.el);
                        });
                    } else {
                        flowBlocksSnapshot = Array.from(page1Body.children)
                            .filter((el) => !el.classList.contains('edan-sheet-header'))
                            .map((el) => ({ el, container: 'page1' }))
                            .concat(Array.from(host.children).map((el) => ({ el, container: 'flow' })));
                    }

                    // Hoja 1 con altura fija = misma que las hojas generadas (1 hoja = 1 página)
                    page1.style.height = '279.4mm';

                    const code = edanData.value.data?.codigo_edan || 'S/C';
                    const fecha = new Date().toLocaleDateString('es-BO');

                    const makeSheet = (secs) => {
                        const sheet = document.createElement('div');
                        sheet.className = 'page-sheet edan-dyn-page';
                        sheet.style.pageBreakAfter = 'always';
                        sheet.insertAdjacentHTML('beforeend', sheetHeaderHtml);
                        const content = document.createElement('div');
                        content.className = 'edan-page-content';
                        secs.forEach((sec) => content.appendChild(sec));
                        sheet.appendChild(content);
                        sheet.insertAdjacentHTML('beforeend', sheetFooterHtml(code, fecha));
                        return { sheet, content };
                    };

                    const measure = (el) => {
                        if (!el) return 0;
                        const cs = getComputedStyle(el);
                        return el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
                    };

                    // Probe: alto REAL de contenido disponible dentro de una hoja (descuenta header/footer)
                    const probe = makeSheet([]);
                    probe.sheet.style.cssText += ';position:absolute;visibility:hidden;left:-99999px;top:0;pointer-events:none;';
                    document.body.appendChild(probe.sheet);
                    let availPx = probe.content.clientHeight;
                    if (!availPx || availPx < 200) {
                        const full = Math.floor(PAGE_MM * MM_TO_PX);
                        const pad = Math.floor((PAD_T_MM + PAD_B_MM) * MM_TO_PX);
                        const headerH = probe.sheet.firstElementChild?.offsetHeight || 80;
                        const footerH = probe.sheet.querySelector('.edan-page-footer')?.offsetHeight || 60;
                        availPx = full - pad - headerH - footerH;
                    }
                    availPx = Math.max(200, availPx - SAFE_PX - BOTTOM_SAFE_PX);
                    document.body.removeChild(probe.sheet);

                    // Dividir una sección que excede una hoja moviendo filas del tbody más largo.
                    // Trabaja sobre un CLONE al empaquetar (los originales del snapshot quedan intactos,
                    // así la re-paginación es idempotente); en reparación recibe el nodo ya situado.
                    const splitSection = (sec) => {
                        if (measure(sec) <= availPx) return [sec];
                        const tables = Array.from(sec.querySelectorAll('table'));
                        let targetIdx = -1;
                        let maxRows = 1;
                        tables.forEach((t, i) => {
                            const n = t.tBodies[0]?.rows.length || 0;
                            if (n > maxRows) { maxRows = n; targetIdx = i; }
                        });
                        if (targetIdx === -1) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        const tbody = tables[targetIdx].tBodies[0];
                        const cont = sec.cloneNode(true);
                        const cloneTbody = cont.querySelectorAll('table')[targetIdx].tBodies[0];
                        cloneTbody.innerHTML = '';
                        while (tbody.rows.length > 1 && measure(sec) > availPx) {
                            const lastRow = tbody.rows[tbody.rows.length - 1];
                            tbody.removeChild(lastRow);
                            cloneTbody.insertBefore(lastRow, cloneTbody.firstChild);
                        }
                        if (cloneTbody.rows.length === 0) {
                            sec.style.pageBreakInside = 'auto';
                            sec.style.breakInside = 'auto';
                            return [sec];
                        }
                        return [sec, ...splitSection(cont)];
                    };

                    const sections = flowBlocksSnapshot.filter((b) => (b.el.offsetHeight || 0) > 0);
                    if (!sections.length) {
                        page1.style.pageBreakAfter = 'auto';
                        host.style.display = 'none';
                        flowPaginated = false;
                        return;
                    }

                    // Empaquetado avaro sobre TODOS los bloques (hoja 1 + flujo) en orden DOM.
                    // availPx ya reserva BOTTOM_SAFE_PX: una tabla "cerca del borde" pasa entera
                    // a la siguiente hoja en vez de quedar recortada.
                    const used = new Set();
                    const pages = [];
                    let cur = [];
                    let curH = 0;
                    const flush = () => { if (cur.length) { pages.push(cur); cur = []; curH = 0; } };

                    for (const entry of sections) {
                        const el = entry.el;
                        const h = measure(el);
                        if (h <= availPx) {
                            if (cur.length && curH + h > availPx) flush();
                            cur.push(el);
                            used.add(el);
                            curH += h;
                        } else {
                            flush();
                            const pieces = splitSection(el.cloneNode(true));
                            for (const piece of pieces) {
                                const ph = measure(piece);
                                if (cur.length && curH + ph > availPx) flush();
                                cur.push(piece);
                                used.add(piece);
                                curH += ph;
                            }
                        }
                    }
                    flush();

                    // Primera hoja = hoja 1 (bloques tras el header); el resto son hojas generadas
                    const headerEl = page1Body.querySelector('.edan-sheet-header');
                    Array.from(page1Body.children)
                        .filter((el) => el !== headerEl)
                        .forEach((el) => el.remove());

                    const allSheets = [{ content: page1Body, sheet: page1 }];
                    let lastInserted = page1;
                    pages.forEach((group, idx) => {
                        if (idx === 0) {
                            group.forEach((sec) => page1Body.appendChild(sec));
                        } else {
                            const s = makeSheet(group);
                            lastInserted.insertAdjacentElement('afterend', s.sheet);
                            lastInserted = s.sheet;
                            allSheets.push(s);
                        }
                    });

                    // Descartar originales sobrantes (los divididos quedaron reemplazados por clones)
                    [...page1Body.children].forEach((el) => { if (el !== headerEl && !used.has(el)) el.remove(); });
                    [...host.children].forEach((el) => { if (!used.has(el)) el.remove(); });

                    // Reparación: ninguna hoja (incluida la 1) puede desbordar su contenido.
                    // >1 hijo → mover el último; 1 hijo → intentar dividirlo.
                    let repaired = true;
                    let guard = 0;
                    while (repaired && guard < 30) {
                        repaired = false;
                        guard++;
                        for (let i = 0; i < allSheets.length; i++) {
                            const content = allSheets[i].content;
                            if (content.scrollHeight <= content.clientHeight + OVERFLOW_TOL) continue;
                            if (content.children.length > 1) {
                                const moved = content.lastElementChild;
                                let target = allSheets[i + 1];
                                if (!target) {
                                    target = makeSheet([]);
                                    allSheets[i].sheet.insertAdjacentElement('afterend', target.sheet);
                                    allSheets.splice(i + 1, 0, target);
                                }
                                target.content.insertBefore(moved, target.content.firstChild);
                                repaired = true;
                            } else if (content.children.length === 1) {
                                const only = content.firstElementChild;
                                if (!only) continue;
                                const pieces = splitSection(only);
                                if (pieces.length > 1) {
                                    content.innerHTML = '';
                                    content.appendChild(pieces[0]);
                                    let insertAfter = allSheets[i].sheet;
                                    for (let k = 1; k < pieces.length; k++) {
                                        const ns = makeSheet([]);
                                        ns.content.appendChild(pieces[k]);
                                        insertAfter.insertAdjacentElement('afterend', ns.sheet);
                                        insertAfter = ns.sheet;
                                        allSheets.splice(i + k, 0, ns);
                                    }
                                    repaired = true;
                                } else {
                                    only.style.pageBreakInside = 'auto';
                                    only.style.breakInside = 'auto';
                                }
                            }
                        }
                    }

                    // Control de saltos: sin hoja blanca al final
                    if (allSheets.length > 1) {
                        page1.style.pageBreakAfter = 'always';
                        allSheets[allSheets.length - 1].sheet.style.pageBreakAfter = 'auto';
                    } else {
                        page1.style.pageBreakAfter = 'auto';
                    }

                    // Contador de páginas (centrado en el pie): "N de TOTAL"
                    const totalPages = allSheets.length;
                    allSheets.forEach((s, i) => {
                        const counter = s.sheet.querySelector('.edan-page-counter');
                        if (counter) counter.textContent = \`\${i + 1} de \${totalPages}\`;
                    });

                    host.style.display = 'none';
                    flowPaginated = true;
                    pdfExportReady = true;
                    window.__edanPdfReady = true;
                    } finally {
                        paginateRunning = false;
                    }
                };

                onMounted(() => {
                    nextTick(() => {
                        if (modoPrueba.value) rellenarTablasVacias();
                        paginateFlow();
                    });
                    if (document.fonts?.ready) document.fonts.ready.then(() => paginateFlow());
                    window.addEventListener('load', paginateFlow);
                    window.addEventListener('resize', () => { if (flowPaginated && !isGeneratingPdf.value) paginateFlow(); });
                });

                // Print PDF directly
                const printPDF = () => {
                    window.print();
                };

                const downloadPDF = async () => {
                    isGeneratingPdf.value = true;
                    let originalTransform = '';
                    try {
                        await waitForAssets();
                        await new Promise((r) => requestAnimationFrame(r));
                        paginateFlow();
                        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const element = document.getElementById('pdf-container');
                        originalTransform = element.style.transform;
                        element.style.transform = 'none';
                        element.classList.add('is-exporting');

                        const opt = {
                            margin: 0,
                            filename: \`EDAN_\${edanData.value.data?.codigo_edan?.replace(/\\//g, '-') || 'Bolivia'}.pdf\`,
                            image: { type: 'jpeg', quality: 0.98 },
                            html2canvas: { scale: 2, useCORS: true, logging: false },
                            jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
                            pagebreak: { mode: [], avoid: ['tr'] }
                        };

                        await html2pdf().set(opt).from(element).save();
                    } catch (err) {
                        console.error('PDF Generation Error:', err);
                    } finally {
                        const el = document.getElementById('pdf-container');
                        if (el) {
                            el.classList.remove('is-exporting');
                            el.style.transform = originalTransform;
                        }
                        isGeneratingPdf.value = false;
                    }
                };

                window.__edanDownloadPDF = downloadPDF;
                window.__edanIsGenerating = isGeneratingPdf;

                return {
                    edanData,
                    zoomLevel,
                    isGeneratingPdf,
                    catalogEvents,
                    protectionCatalog,
                    protectionData,
                    zoomIn,
                    zoomOut,
                    formatDate,
                    isEventTypeActive,
                    activeEvent,
                    populationImpactData,
                    populationImpactTotals,
                    firstResponseReqs,
                    healthServicesList,
                    healthNeedsList,
                    isSaludRelevantEvent,
                    vialDamageList,
                    publicInfraList,
                    basicServicesData,
                    educationDamageList,
                    educationPeopleList,
                    housingDamageList,
                    agricultureDamageList,
                    totalAgriAfectadas,
                    totalAgriPerdidas,
                    livestockDamageList,
                    productiveInfraList,
                    getProtectionGroupData,
                    humanitarianItemsLeft,
                    humanitarianItemsRight,
                    affectedLocalitiesList,
                    responsableUgr,
                    matriz,
                    grupoActivo,
                    seccionActiva,
                    printPDF,
                    downloadPDF
                };
            }
        }).mount('#app');
    <\/script>
</body>
</html>`.endsWith(`</html>`))throw Error(`Plantilla EDAN corrupta: falta cierre </html>`)}De();function Oe(){try{return new URL(`/`,window.location.origin).href}catch{return window.location.origin+`/`}}var M=[{id:1,nombre:`Niño (a) 0-5 años`},{id:2,nombre:`Escolar de 6-18 años`},{id:3,nombre:`Adulto de 19-60 años`},{id:4,nombre:`Adulto mayor de 60 años adelante`}],ke=[{id:1,nombre:`Niñas y niños 0-5 años`},{id:2,nombre:`Niñas y niños 6-12 años`},{id:3,nombre:`Adolescentes`},{id:4,nombre:`Mujeres lactantes`},{id:5,nombre:`Mujeres embarazadas`},{id:6,nombre:`Adultos mayores`},{id:7,nombre:`Personas con discapacidad`},{id:8,nombre:`Personas con enfermedad crónica`}],Ae=[{key:`energia_electrica`,name:`Luz eléctrica`},{key:`agua_potable`,name:`Agua Potable`},{key:`alcantarillado`,name:`Alcantarillado`},{key:`gas_domiciliario`,name:`Gas domiciliario`},{key:`telecomunicaciones`,name:`Telecomunicaciones`}],je=[[`alimentos`,`Alimentos`,`obs_alimentos`],[`refugio_vivienda`,`Refugio y Vivienda`,`obs_refugio_vivienda`],[`ropa_cama`,`Ropa de Cama`,`obs_ropa_cama`],[`articulos_higiene`,`Artículos de Higiene`,`obs_articulos_higiene`],[`articulos_cocina`,`Artículos de Cocina`,`obs_articulos_cocina`]],Me=[[`prendas_vestir`,`Prendas de Vestir`,`obs_prendas_vestir`],[`herramientas`,`Herramientas y Accesorios`,`obs_herramientas`],[`almacenamiento_agua`,`Almacenamiento de Agua`,`obs_almacenamiento_agua`],[`banos`,`Baños`,`obs_banos`]];function N(e){let t=Number(e);return Number.isFinite(t)?t:0}function P(e){return Array.isArray(e)?e:e&&typeof e==`object`?[e]:[]}function Ne(e){return Array.isArray(e)?e[0]:e}function F(e){return Array.isArray(e)?[...new Set(e.map(e=>String(e??``).trim()).filter(Boolean))].join(`; `):``}function Pe(e){return(Array.isArray(e?.establecimientos_salud)?e.establecimientos_salud:[]).map(t=>{let n=String(t?.nivel_atencion||``);return{nombre:t?.nombre_establecimiento||``,localidad:t?.comunidad||e?.localidad||``,nivel1:/1/i.test(n),nivel2:/2/i.test(n),nivel3:/3/i.test(n),dano_parcial:!!t?.dano_parcial,dano_total:!!t?.dano_total,medicos:t?.medicos_afectados||0,enfermeras:t?.enfermeras_afectadas||0,otros:t?.otros_afectados||0}})}function Fe(e){return e&&typeof e.especie==`object`&&e.especie!==null?e:{...e,especie:{nombre:e?.especie||e?.tipo||`Especie`}}}function Ie(e){let t={...e||{}};return{...t,localidad:t.localidad||t.localidad_nombre||``,danos_salud:Pe(t),danos_pecuarios:P(t.danos_pecuarios).map(Fe)}}function Le(e){let t=Array.isArray(e?.localidades)?e.localidades:[],n=String(e?.tipo_evento?.nombre||``).toUpperCase(),r=n.includes(`INCENDIO`)?`incendio`:n.includes(`INUNDACION`)?`inundacion`:n.includes(`SEQUIA`)?`sequia`:`otras`;return t.map(e=>{let t=Ne(e?.necesidad_salud);return{id_edan_localidad:e?.id_edan_localidad??null,localidad:e?.localidad||``,bucket:r,personas:Number(t?.numero_personas||0),otras_necesidades:t?String(t.otras_necesidades||``).trim():``,observaciones:t?String(t.observaciones||``).trim():``}}).filter(e=>e.personas>0||e.otras_necesidades!==``||e.observaciones!==``)}function Re(e){let t=(Array.isArray(e?.localidades)?e.localidades:[]).map(Ie),n=M.map(e=>({id:e.id,nombre:e.nombre,fallecidos:0,heridos:0,desaparecidos:0,observaciones:``})),r={};t.forEach(e=>{P(e.impacto_poblacion).forEach(e=>{let t=n.find(t=>t.id===Number(e.id_grupo_etario));t&&(t.fallecidos+=N(e.fallecidos),t.heridos+=N(e.heridos),t.desaparecidos+=N(e.desaparecidos),String(e.observaciones||``).trim()&&(r[t.id]??=[]).push(String(e.observaciones).trim()))})}),n.forEach(e=>{e.observaciones=F(r[e.id])});let i=[{name:`Búsqueda`,value:!1,obs:``},{name:`Salvamento / Rescate`,value:!1,obs:``},{name:`Evacuación`,value:!1,obs:``}],a=[];t.forEach(e=>{let t=Ne(e.necesidad_primera_respuesta);t&&(t.busqueda&&(i[0].value=!0),t.salvamento&&(i[1].value=!0),t.evacuacion&&(i[2].value=!0),String(t.observaciones||``).trim()&&a.push(String(t.observaciones).trim()))}),i[0].obs=F(a);let o=[];t.forEach(e=>{P(e.danos_salud).forEach(e=>o.push(e))});let s=Le({...e,localidades:t}),c=[],l=[];t.forEach(e=>{P(e.danos_viales).forEach(e=>c.push(e)),P(e.danos_infra_publica).forEach(e=>l.push(e))});let u=Ae.map(e=>({...e,dano_parcial:!1,dano_total:!1,necesidades:``,observaciones:``})),d={},f={};t.forEach(e=>{P(e.servicios_basicos).forEach(e=>{let t=u.find(t=>t.key===e.tipo);t&&(e.dano_parcial&&(t.dano_parcial=!0),e.dano_total&&(t.dano_total=!0),String(e.necesidades_inmediatas||``).trim()&&(d[e.tipo]??=[]).push(String(e.necesidades_inmediatas).trim()),String(e.observaciones||``).trim()&&(f[e.tipo]??=[]).push(String(e.observaciones).trim()))})}),u.forEach(e=>{e.necesidades=F(d[e.key]),e.observaciones=F(f[e.key])});let p=[],m=[];t.forEach(e=>{P(e.unidades_educativas).forEach(t=>{let n=t?.nombre_establecimiento||``;p.push({...t,nombre:n,comunidad:t?.comunidad||e.localidad||``}),m.push({nombre:n,estudiantes:N(t?.estudiantes),profesores:N(t?.profesores),administrativos:N(t?.administrativos),observaciones:t?.observaciones||``})})});let h=[];t.forEach(e=>{P(e.danos_vivienda).forEach(e=>h.push(e))});let g=[];t.forEach(e=>{P(e.danos_agricultura).forEach(e=>g.push(e))});let _={hectareas_afectadas:g.reduce((e,t)=>e+N(t.hectareas_afectadas),0),hectareas_perdidas:g.reduce((e,t)=>e+N(t.hectareas_perdidas),0)},v=[],y=[];t.forEach(e=>{P(e.danos_pecuarios).forEach(e=>v.push(e)),P(e.infra_productiva).forEach(e=>y.push(e))});let b=ke.map(e=>({id:e.id,nombre:e.nombre,mujeres:0,hombres:0,total:0,apoyo:!1,reposicion:!1,observaciones:``})),x={};t.forEach(e=>{P(e.proteccion).forEach(e=>{let t=b.find(t=>t.id===Number(e.id_grupo_vulnerable_catalogo??e.id_grupo_vulnerable));t&&(t.mujeres+=N(e.mujeres),t.hombres+=N(e.hombres),t.total+=N(e.total),e.apoyo_psicologico&&(t.apoyo=!0),e.reposicion_documentos&&(t.reposicion=!0),String(e.observaciones||``).trim()&&(x[t.id]??=[]).push(String(e.observaciones).trim()))})}),b.forEach(e=>{e.total===0&&(e.total=e.mujeres+e.hombres),e.observaciones=F(x[e.id])});let S=je.map(([e,t,n])=>({key:e,name:t,obsKey:n,active:!1,obs:``})),C=Me.map(([e,t,n])=>({key:e,name:t,obsKey:n,active:!1,obs:``})),w={};return t.forEach(e=>{let t=Ne(e.necesidad_humanitaria);t&&[...S,...C].forEach(e=>{t[e.key]&&(e.active=!0),String(t[e.obsKey]||``).trim()&&(w[e.key]??=[]).push(String(t[e.obsKey]).trim())})}),[...S,...C].forEach(e=>{e.obs=F(w[e.key])}),{impacto_poblacion:n,primera_respuesta:i,danos_salud:o,necesidad_salud:s,danos_viales:c,danos_infra_publica:l,servicios_basicos:u,unidades_educativas:p,afectacion_educacion:m,danos_vivienda:h,danos_agricultura:g,totales_agricultura:_,danos_pecuarios:v,infra_productiva:y,proteccion:b,humanitarias_izq:S,humanitarias_der:C,localidades:t.map(e=>({nombre:e.localidad||``})).filter(e=>e.nombre)}}var I=[{id_tipo_evento:1,nombre:`Inundación`,descripcion:`Inundación por desborde de ríos o lluvias`},{id_tipo_evento:2,nombre:`Riada`,descripcion:`Crecida repentina de un cauce`},{id_tipo_evento:3,nombre:`Deslizamiento`,descripcion:`Deslizamiento de laderas y taludes`},{id_tipo_evento:4,nombre:`Helada`,descripcion:`Helada y bajas temperaturas`},{id_tipo_evento:5,nombre:`Granizada`,descripcion:`Granizada`},{id_tipo_evento:6,nombre:`Sequía`,descripcion:`Sequía y déficit hídrico`},{id_tipo_evento:7,nombre:`Incendios`,descripcion:`Incendios (forestales, pastizales)`},{id_tipo_evento:8,nombre:`Tormenta`,descripcion:`Fenómeno atmosférico con lluvia, actividad eléctrica y/o vientos fuertes que puede causar daños y afectaciones.`},{id_tipo_evento:10,nombre:`Temperaturas extremas`,descripcion:`Temperaturas inusualmente altas o bajas que pueden afectar la salud, cultivos, ganado y servicios.`},{id_tipo_evento:11,nombre:`Temporales de viento`,descripcion:`Vientos fuertes o persistentes que pueden causar daños a viviendas, infraestructura, cultivos y servicios.`},{id_tipo_evento:12,nombre:`Nevada`,descripcion:`Precipitación de nieve que puede afectar la transitabilidad, población, ganado e infraestructura.`},{id_tipo_evento:13,nombre:`Derretimiento de glaciares`,descripcion:`Pérdida progresiva de hielo glaciar que afecta los recursos hídricos y puede generar nuevos riesgos.`},{id_tipo_evento:14,nombre:`Terremotos`,descripcion:`Movimiento brusco de la tierra que puede causar daños, pérdidas humanas y afectaciones a infraestructura.`},{id_tipo_evento:15,nombre:`Erupcion volcanica`,descripcion:`Emisión de lava, ceniza y gases desde un volcán que puede afectar población, infraestructura y ambiente.`},{id_tipo_evento:16,nombre:`Plagas`,descripcion:`Propagación de organismos que afectan cultivos, ganado, ecosistemas, infraestructura o salud.`},{id_tipo_evento:17,nombre:`Contaminación`,descripcion:`Presencia de agentes nocivos en el ambiente que pueden afectar la salud, ecosistemas y recursos naturales.`},{id_tipo_evento:18,nombre:`Degradación`,descripcion:`Deterioro progresivo de los recursos naturales o del ambiente por causas naturales o actividades humanas.`},{id_tipo_evento:19,nombre:`Explosion`,descripcion:`Liberación súbita de energía que puede causar daños a personas, bienes, infraestructura y ambiente.`},{id_tipo_evento:20,nombre:`Disturbios sociales`,descripcion:`Alteraciones del orden público que pueden afectar la seguridad, movilidad y funcionamiento de servicios.`},{id_tipo_evento:21,nombre:`Accidentes`,descripcion:`Sucesos no intencionales que pueden causar lesiones, pérdidas humanas, daños materiales o ambientales.`},{id_tipo_evento:22,nombre:`Fallas estructurales`,descripcion:`Daños o colapsos en estructuras que pueden afectar personas, infraestructura y servicios.`},{id_tipo_evento:23,nombre:`Radiacion`,descripcion:`Exposición a radiación que puede generar riesgos para la salud, el ambiente y los materiales.`}];function ze(e,t){let n={...e||{}};n.contenido=Re(n),n.matriz=le(Array.isArray(n?.localidades)?n.localidades:[]),n.catalogo_eventos=t&&t.length?t:I;let r={success:!0,message:`EDAN obtenido correctamente`,data:n,total:null};return{html:Te.replace(/__BASE_URL__/g,Oe()).replace(Ee,JSON.stringify(r,null,2).replace(/<\//g,`<\\/`)),nombreArchivo:`EDAN_${String(n?.codigo_edan||`Bolivia`).replace(/\//g,`-`)}`}}var Be={class:`alcalde-icon-box`},L={key:0,width:`16`,height:`16`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Ve={key:1,width:`16`,height:`16`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},He={class:`alcalde-text`},R={class:`alcalde-nombre`},z={key:0,class:`alcalde-fono`},Ue={class:`alcalde-chevron`},We={key:0,width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},B={key:1,width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},V={key:0,class:`alcalde-aviso`},Ge={key:1,class:`alcalde-body`},Ke={key:0,class:`alcalde-error`},qe={key:1,class:`alcalde-loading`},H={key:2,class:`alcalde-vacio`},Je={key:3,class:`alcalde-lista`},Ye=[`onClick`],Xe={class:`alcalde-item-info`},U={class:`alcalde-item-nombre`},Ze={key:0,class:`alcalde-item-meta`},Qe={key:1,class:`alcalde-item-meta`},$e={key:0,width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`var(--primary)`,stroke:`var(--primary)`,"stroke-width":`2`},et={key:2,class:`alcalde-exito`},tt=y(d({__name:`AlcaldeAsignatura`,props:{edanId:{},idMunicipio:{},idUsuarioActual:{},nombreActual:{},fonoActual:{},readonly:{type:Boolean}},emits:[`asignado`],setup(r,{emit:i}){let a=r,o=i,s=n(!1),d=n(!1),f=n(!1),h=n(``),_=n(``),v=n([]),y=n(null);S(()=>{a.nombreActual&&(y.value={id:a.idUsuarioActual??0,nombre:a.nombreActual,celular:a.fonoActual??void 0})}),t(()=>a.nombreActual,e=>{e&&!y.value&&(y.value={id:a.idUsuarioActual??0,nombre:e,celular:a.fonoActual??void 0})});function x(){a.readonly||(s.value=!s.value,s.value&&!v.value.length&&w())}async function w(){if(a.idMunicipio){d.value=!0;try{let e=await _e.getUsuarios({id_municipio:Number(a.idMunicipio)});v.value=e.filter(e=>{let t=e?.id_rol??e?.idRol??e?.rol?.id;return Number(t)===8}).map(e=>({id:e.id_usuario??e.id,nombre:e.nombre||``,celular:e.celular||``,correo:e.correo||``}))}catch{v.value=[]}finally{d.value=!1}}}async function T(e){if(!a.readonly){h.value=``,_.value=``,f.value=!0;try{await oe.updateEdan(a.edanId,{id_usuario_alcalde:e.id}),y.value=e,s.value=!1,_.value=`Alcalde asignado: ${e.nombre}`,o(`asignado`,{idUsuario:e.id,nombre:e.nombre,fono:e.celular||``}),setTimeout(()=>{_.value=``},4e3)}catch(e){let t=e?.response?.data?.detail||e?.message||`Error al guardar`;h.value=String(t)}finally{f.value=!1}}}return(t,n)=>(e(),u(`div`,{class:c([`alcalde-banner`,{"alcalde-asignado":!!y.value,"alcalde-pendiente":!y.value,expanded:s.value}])},[l(`div`,{class:`alcalde-header`,onClick:x},[l(`span`,Be,[y.value?(e(),u(`svg`,L,[...n[0]||=[l(`path`,{d:`M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2`},null,-1),l(`circle`,{cx:`12`,cy:`7`,r:`4`},null,-1)]])):(e(),u(`svg`,Ve,[...n[1]||=[l(`path`,{d:`M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2`},null,-1),l(`circle`,{cx:`12`,cy:`7`,r:`4`},null,-1),l(`line`,{x1:`2`,y1:`2`,x2:`22`,y2:`22`},null,-1)]]))]),l(`div`,He,[n[2]||=l(`span`,{class:`alcalde-label`},`Alcalde`,-1),l(`span`,R,C(y.value?.nombre||`Sin alcalde asignado`),1),y.value?.celular?(e(),u(`span`,z,C(y.value.celular),1)):b(``,!0)]),l(`span`,Ue,[s.value?(e(),u(`svg`,B,[...n[4]||=[l(`polyline`,{points:`18 15 12 9 6 15`},null,-1)]])):(e(),u(`svg`,We,[...n[3]||=[l(`path`,{d:`M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7`},null,-1),l(`path`,{d:`M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z`},null,-1)]]))])]),y.value?b(``,!0):(e(),u(`div`,V,[...n[5]||=[l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z`}),l(`line`,{x1:`12`,y1:`9`,x2:`12`,y2:`13`}),l(`line`,{x1:`12`,y1:`17`,x2:`12.01`,y2:`17`})],-1),g(` Debe seleccionar o asignar un alcalde para este EDAN `,-1)]])),s.value?(e(),u(`div`,Ge,[h.value?(e(),u(`div`,Ke,[n[6]||=l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`circle`,{cx:`12`,cy:`12`,r:`10`}),l(`line`,{x1:`15`,y1:`9`,x2:`9`,y2:`15`}),l(`line`,{x1:`9`,y1:`9`,x2:`15`,y2:`15`})],-1),g(` `+C(h.value),1)])):b(``,!0),n[11]||=g(),d.value?(e(),u(`div`,qe,[...n[7]||=[l(`div`,{class:`loading-spinner`,style:{width:`24px`,height:`24px`}},null,-1)]])):v.value.length?(e(),u(`div`,Je,[(e(!0),u(p,null,m(v.value,(t,r)=>(e(),u(`div`,{key:t.id||r,class:c([`alcalde-item`,{selected:y.value?.id===t.id,saving:f.value}]),onClick:e=>!f.value&&T(t)},[n[10]||=l(`div`,{class:`alcalde-item-avatar`},[l(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2`}),l(`circle`,{cx:`12`,cy:`7`,r:`4`})])],-1),l(`div`,Xe,[l(`span`,U,C(t.nombre||`Sin nombre`),1),t.celular?(e(),u(`span`,Ze,C(t.celular),1)):b(``,!0),t.correo?(e(),u(`span`,Qe,C(t.correo),1)):b(``,!0)]),y.value?.id===t.id?(e(),u(`svg`,$e,[...n[9]||=[l(`path`,{d:`M22 11.08V12a10 10 0 11-5.93-9.14`},null,-1),l(`polyline`,{points:`22 4 12 14.01 9 11.01`},null,-1)]])):b(``,!0)],10,Ye))),128))])):(e(),u(`div`,H,[...n[8]||=[l(`svg`,{width:`32`,height:`32`,viewBox:`0 0 24 24`,fill:`none`,stroke:`var(--gray-300)`,"stroke-width":`1.5`},[l(`path`,{d:`M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2`}),l(`circle`,{cx:`12`,cy:`7`,r:`4`}),l(`line`,{x1:`2`,y1:`2`,x2:`22`,y2:`22`,"stroke-width":`2`})],-1),l(`p`,null,`No hay alcalde registrado para este municipio`,-1)]]))])):b(``,!0),_.value&&!s.value?(e(),u(`div`,et,[n[12]||=l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M22 11.08V12a10 10 0 11-5.93-9.14`}),l(`polyline`,{points:`22 4 12 14.01 9 11.01`})],-1),g(` `+C(_.value),1)])):b(``,!0)],2))}}),[[`__scopeId`,`data-v-28591e1a`]]),nt={class:`aprob-card`},W={class:`aprob-bar`},rt={key:0,class:`aprob-loading`},it={key:1,class:`aprob-row`,role:`list`},at=[`title`],ot={key:0,width:`11`,height:`11`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`3.5`,"stroke-linecap":`round`,"stroke-linejoin":`round`},st={key:1,width:`11`,height:`11`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.5`,"stroke-linecap":`round`,"stroke-linejoin":`round`},ct={key:2,class:`aprob-pulse`},lt={key:3,class:`aprob-dot`},ut={class:`aprob-txt`},dt={class:`aprob-name`},ft=[`title`],pt={key:0,width:`9`,height:`9`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`3`,"stroke-linecap":`round`,"stroke-linejoin":`round`},mt={key:1,width:`9`,height:`9`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.5`,"stroke-linecap":`round`,"stroke-linejoin":`round`},G=[`title`],K={width:`12`,height:`12`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.5`,"stroke-linecap":`round`,"stroke-linejoin":`round`,style:{"flex-shrink":`0`,"margin-top":`1px`}},q={key:3,class:`aprob-actions`},ht={class:`aprob-actions-label`},gt=[`disabled`],_t={key:0,class:`loading-spinner`,style:{width:`10px`,height:`10px`,"border-width":`2px`}},vt=[`disabled`],yt={key:4,class:`aprob-readonly`},bt={key:5,class:`aprob-error`},xt={class:`confirm-modal aprob-modal`},St={key:0,width:`24`,height:`24`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.5`},Ct={key:1,width:`24`,height:`24`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.5`},wt={class:`confirm-title`},Tt={class:`confirm-text`},Et={key:0,class:`confirm-field`},Dt=[`disabled`],Ot={key:0,class:`confirm-obs-error`},kt={class:`confirm-actions`},At=[`disabled`],J=[`disabled`],jt={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Mt=y(d({__name:`AprobacionTimeline`,props:{idEdan:{},edanIdDepartamento:{},edanIdMunicipio:{}},setup(t){let r=t,i=[{key:`ugr`,label:`UGR`,alcance:`municipio`},{key:`videci`,label:`VIDECI`,alcance:`nacional`},{key:`alcalde`,label:`Alcalde`,alcance:`municipio`},{key:`dgr`,label:`DGR`,alcance:`departamento`}],a=[`ugr`,`videci`,`alcalde`,`dgr`],s={ugr:[4,6],videci:[1,2],alcalde:[8],dgr:[5]},d=ne(),f=n({idEdan:null,estadoGlobal:``,aprobaciones:{ugr:O(),videci:O(),alcalde:O(),dgr:O()}}),h=n([]),_=n(!0),y=n(!1),x=n(``),E=n(null),D=n(``),ee=n(``),te=v(()=>f.value.idEdan!=null||!!f.value.estadoGlobal),re=e=>e.toLowerCase().normalize(`NFD`).replace(/[̀-ͯ]/g,``);function ie(e){if(!h.value.length)return s[e];let t=h.value.filter(t=>{let n=re(String(t.nombre||``));return e===`ugr`?n===`ugr`||n.startsWith(`ugr `):e===`videci`?n===`superadmin`||n===`superadministrador`||n===`admin`||n===`administrador`:e===`alcalde`?n.includes(`alcalde`):n.includes(`dgr`)||n.includes(`gobernaci`)}).map(e=>e.id_rol);return t.length?[...new Set(t)]:s[e]}function ae(e){let t=f.value.aprobaciones[e]?.rolAprobador??[],n=[...new Set(t.map(e=>Number(e.idRol)).filter(e=>e>0))];return n.length?n:ie(e)}let se=v(()=>({ugr:ae(`ugr`),videci:ae(`videci`),alcalde:ae(`alcalde`),dgr:ae(`dgr`)}));function ce(e){let t=d.idRol;return t!=null&&se.value[e].includes(t)}function le(e){let t=i.find(t=>t.key===e);if(!t)return!1;if(t.alcance===`nacional`)return!0;if(t.alcance===`municipio`){let e=d.idMunicipio,t=r.edanIdMunicipio;return e==null||t==null?!1:Number(e)===Number(t)}let n=d.idDepartamento,a=r.edanIdDepartamento;return n==null||a==null?!1:Number(n)===Number(a)}function ue(e){return!he(e)&&!(k.value&&A.value===e)?!1:ce(e)&&le(e)}function de(e){if(e===`ugr`)return`UGR`;let t=se.value[e],n=t.map(e=>h.value.find(t=>t.id_rol===e)?.nombre).filter(Boolean);return n.length?n.join(` / `):t.map(e=>`rol ${e}`).join(` / `)}let pe=v(()=>{let e=f.value.estadoGlobal;if(!e||e===`aprobado`)return null;let t=e.split(`_`),n=t[t.length-1];return a.includes(n)?n:null}),me=v(()=>f.value.estadoGlobal===`aprobado`&&te.value),k=v(()=>f.value.estadoGlobal.startsWith(`observado`)&&pe.value!=null),A=v(()=>me.value?null:pe.value);function he(e){return A.value===e&&!k.value}let ge=v(()=>A.value!=null&&ue(A.value));function j(e){return f.value.aprobaciones[e]?.estado??`pendiente`}function _e(e){return j(e)===`aprobado`?`aprobado`:j(e)===`observado`?`correccion`:A.value===e?k.value?`correccion`:`turno`:`bloqueado`}function ve(e){let t=_e(e);switch(t){case`aprobado`:return`Aprobado`;case`correccion`:return j(e)===`observado`?`Observado`:`Corregir`;case`turno`:return`En espera`;default:{let n=j(e);return n===`espera_correccion`?`Espera corrección`:n===`observado`?`Observado`:(t===`bloqueado`&&f.value.estadoGlobal,`Pendiente`)}}}function ye(e){let t=_e(e);return{"is-aprobado":t===`aprobado`,"is-activo":t===`turno`,"is-correccion":t===`correccion`,"is-bloqueado":t===`bloqueado`}}function be(e){let t=_e(e);return t===`aprobado`?`is-done`:t===`turno`||t===`correccion`?`is-current`:``}function xe(e){return i.find(t=>t.key===e)?.label||e}function Se(e){let t=f.value.aprobaciones[e];if(t?.estado===`observado`&&t.observacion)return t.observacion;if(k.value&&pe.value!==e){let e=f.value.aprobaciones[pe.value]?.observacion;if(e)return e}return null}function Ce(e){if(!e)return``;let t=new Date(e);return isNaN(t.getTime())?``:`${String(t.getDate()).padStart(2,`0`)}/${String(t.getMonth()+1).padStart(2,`0`)} ${String(t.getHours()).padStart(2,`0`)}:${String(t.getMinutes()).padStart(2,`0`)}`}function we(e){let t=f.value.aprobaciones[e];if(!t)return``;if(t.estado===`aprobado`){let e=t.usuarioAprobacion?.nombre||t.usuarioAprobacion?.usuario,n=Ce(t.fechaAprobacion??t.fecha);return e&&n?`${e} · ${n}`:e||n||``}if(t.estado===`observado`){let e=t.usuarioDevolucion?.nombre||t.usuarioDevolucion?.usuario,n=Ce(t.fechaDevolucion);return e&&n?`${e} · ${n}`:e||n||``}return``}let Te=v(()=>{let e=a.find(e=>j(e)===`observado`);return e&&f.value.aprobaciones[e]?.observacion||null}),Ee=v(()=>i.filter(e=>j(e.key)===`aprobado`).length),De=v(()=>{let e=f.value.estadoGlobal;if(!e)return`${Ee.value}/4`;if(e===`aprobado`)return`Completado`;let[t,n]=e.split(`_`),r=n?xe(n):``;return t===`observado`?`Observado: ${r}`:t===`pendiente`?`Espera: ${r}`:t===`espera_correccion`?`Corrección: ${r}`:`${Ee.value}/4`}),Oe=v(()=>me.value?`ok`:k.value?`bad`:Ee.value>0?`mid`:``);function M(e,t){ue(e)&&(E.value={paso:e,aprobado:t},D.value=``,ee.value=``)}function ke(){y.value||(E.value=null,D.value=``,ee.value=``)}async function Ae(){if(!E.value)return;let{paso:e,aprobado:t}=E.value;if(!t){if(!D.value.trim()){ee.value=`El motivo es obligatorio para devolver.`;return}ee.value=``}y.value=!0,x.value=``;try{let n=t?null:D.value.trim(),i=await oe.setAprobacion(r.idEdan,e,t,n);f.value=i,E.value=null,D.value=``}catch(e){let t=e.response?.data?.detail;Array.isArray(t)?x.value=t.map(e=>e.msg||JSON.stringify(e)).join(` · `):x.value=typeof t==`string`?t:e.message||`No se pudo actualizar.`}finally{y.value=!1}}async function je(){_.value=!0,x.value=``;try{f.value=await oe.getAprobaciones(r.idEdan)}catch(e){x.value=e.response?.data?.detail||e.message||`No se pudieron cargar las aprobaciones.`}finally{_.value=!1}}return S(async()=>{let e=(await Promise.allSettled([je(),fe.getRoles()]))[1];e.status===`fulfilled`&&(h.value=e.value)}),(n,r)=>(e(),u(`div`,nt,[l(`div`,W,[r[3]||=l(`span`,{class:`aprob-title`},`Flujo de aprobación`,-1),l(`span`,{class:c([`aprob-progress`,Oe.value])},C(De.value),3)]),_.value&&!te.value?(e(),u(`div`,rt,[...r[4]||=[l(`div`,{class:`loading-spinner`,style:{width:`12px`,height:`12px`,"border-width":`2px`}},null,-1),l(`span`,null,`Cargando…`,-1)]])):(e(),u(`div`,it,[(e(),u(p,null,m(i,(t,n)=>(e(),u(p,{key:t.key},[n>0?(e(),u(`div`,{key:0,class:c([`aprob-line`,be(i[n-1].key)]),"aria-hidden":`true`},null,2)):b(``,!0),l(`div`,{class:c([`aprob-cell`,ye(t.key)]),role:`listitem`},[l(`div`,{class:`aprob-node`,title:ve(t.key)},[j(t.key)===`aprobado`?(e(),u(`svg`,ot,[...r[5]||=[l(`polyline`,{points:`20 6 9 17 4 12`},null,-1)]])):j(t.key)===`observado`?(e(),u(`svg`,st,[...r[6]||=[l(`path`,{d:`M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z`},null,-1),l(`line`,{x1:`12`,y1:`9`,x2:`12`,y2:`13`},null,-1),l(`line`,{x1:`12`,y1:`17`,x2:`12.01`,y2:`17`},null,-1)]])):he(t.key)?(e(),u(`span`,ct)):(e(),u(`span`,lt))],8,at),l(`div`,ut,[l(`span`,dt,C(t.label),1),l(`span`,{class:`aprob-state`,title:Se(t.key)||ve(t.key)},C(ve(t.key)),9,ft),we(t.key)?(e(),u(`span`,{key:0,class:c([`aprob-who`,j(t.key)===`observado`?`is-obs`:`is-ok`])},[j(t.key)===`aprobado`?(e(),u(`svg`,pt,[...r[7]||=[l(`polyline`,{points:`20 6 9 17 4 12`},null,-1)]])):(e(),u(`svg`,mt,[...r[8]||=[l(`path`,{d:`M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z`},null,-1),l(`line`,{x1:`12`,y1:`9`,x2:`12`,y2:`13`},null,-1),l(`line`,{x1:`12`,y1:`17`,x2:`12.01`,y2:`17`},null,-1)]])),g(` `+C(we(t.key)),1)],2)):b(``,!0)])],2)],64))),64))])),Te.value?(e(),u(`div`,{key:2,class:`aprob-motivo`,title:Te.value},[(e(),u(`svg`,K,[...r[9]||=[l(`circle`,{cx:`12`,cy:`12`,r:`10`},null,-1),l(`line`,{x1:`12`,y1:`8`,x2:`12`,y2:`12`},null,-1),l(`line`,{x1:`12`,y1:`16`,x2:`12.01`,y2:`16`},null,-1)]])),l(`span`,null,C(Te.value),1)],8,G)):b(``,!0),ge.value&&A.value?(e(),u(`div`,q,[l(`span`,ht,C(xe(A.value))+`:`,1),l(`button`,{type:`button`,class:`btn btn-success aprob-btn`,disabled:y.value,onClick:r[0]||=e=>M(A.value,!0)},[y.value&&E.value?.aprobado?(e(),u(`span`,_t)):b(``,!0),r[10]||=g(` Aprobar `,-1)],8,gt),A.value===`ugr`?b(``,!0):(e(),u(`button`,{key:0,type:`button`,class:`btn btn-danger aprob-btn`,disabled:y.value,onClick:r[1]||=e=>M(A.value,!1)},` Devolver `,8,vt))])):A.value&&!me.value?(e(),u(`div`,yt,[k.value?(e(),u(p,{key:0},[g(`Te toca corregir — Espera: `+C(de(A.value)),1)],64)):(e(),u(p,{key:1},[g(`Espera: `+C(de(A.value)),1)],64))])):b(``,!0),x.value?(e(),u(`p`,bt,C(x.value),1)):b(``,!0),E.value?(e(),u(`div`,{key:6,class:`modal-overlay aprob-modal-overlay`,onClick:T(ke,[`self`])},[l(`div`,xt,[l(`div`,{class:c([`confirm-icon`,E.value.aprobado?`ok`:`bad`])},[E.value.aprobado?(e(),u(`svg`,St,[...r[11]||=[l(`polyline`,{points:`20 6 9 17 4 12`},null,-1)]])):(e(),u(`svg`,Ct,[...r[12]||=[l(`polyline`,{points:`9 14 4 9 9 4`},null,-1),l(`path`,{d:`M20 20v-7a4 4 0 0 0-4-4H4`},null,-1)]]))],2),l(`h3`,wt,C(E.value.aprobado?`¿Aprobar`:`¿Devolver`)+` `+C(xe(E.value.paso))+`? `,1),l(`p`,Tt,[r[13]||=g(` EDAN `,-1),l(`strong`,null,`#`+C(t.idEdan),1),r[14]||=g(`. `,-1),E.value.aprobado?(e(),u(p,{key:0},[g(`Se marcará como aprobado y quedarán invalidados los niveles siguientes.`)],64)):(e(),u(p,{key:1},[g(`Se devolverá al nivel anterior para corrección.`)],64))]),E.value.aprobado?b(``,!0):(e(),u(`div`,Et,[r[15]||=l(`label`,{class:`confirm-label`,for:`aprob-observacion`},[g(`Motivo de la devolución `),l(`span`,{class:`req`},`*`)],-1),o(l(`textarea`,{id:`aprob-observacion`,"onUpdate:modelValue":r[2]||=e=>D.value=e,class:`form-input confirm-textarea`,rows:`3`,placeholder:`Describe qué debe corregir…`,disabled:y.value},null,8,Dt),[[w,D.value]]),ee.value?(e(),u(`p`,Ot,C(ee.value),1)):b(``,!0)])),l(`div`,kt,[l(`button`,{type:`button`,class:`btn btn-secondary`,disabled:y.value,onClick:ke},`Cancelar`,8,At),l(`button`,{type:`button`,class:c([`btn`,E.value.aprobado?`btn-success`:`btn-danger`]),disabled:y.value,onClick:Ae},[y.value?(e(),u(`span`,jt)):b(``,!0),g(` `+C(y.value?`…`:E.value.aprobado?`Aprobar`:`Devolver`),1)],10,J)])])])):b(``,!0)]))}}),[[`__scopeId`,`data-v-312e8ab1`]]),Nt={key:0,class:`detail-page edan-theme`},Pt={class:`page-header`},Ft={class:`page-title`},It={class:`page-subtitle`},Lt={class:`page-header-actions`},Rt=[`disabled`],zt={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Bt={key:1,width:`15`,height:`15`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Vt=[`disabled`],Ht={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Ut={key:1,width:`15`,height:`15`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Wt={class:`edan-docs-franja`},Gt={class:`edan-docs-franja-head`},Kt={class:`edan-docs-head-acc`},qt={width:`13`,height:`13`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.2`,style:{"margin-right":`4px`}},Jt={class:`edan-count-badge`},Yt={key:0,class:`edan-docs-cargando`},Xt={key:1,class:`edan-docs-vacia`},Zt={key:2,class:`edan-docs-scroll`},Qt={class:`edan-doc-top`},$t=[`title`],en=[`title`],tn={class:`edan-doc-row`},nn=[`title`],rn=[`title`],an={key:0,width:`11`,height:`11`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.4`},on={key:1,width:`11`,height:`11`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.4`},sn={class:`edan-doc-acciones`},cn=[`disabled`,`onClick`],ln={key:0,class:`edan-spin`,width:`13`,height:`13`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.6`},un={key:1,width:`13`,height:`13`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.2`},dn={class:`edan-doc-iconos`},fn=[`onClick`],pn=[`onClick`],mn=[`onClick`],hn={class:`detail-layout`},gn={class:`detail-main`},_n={class:`detail-document`},vn={class:`doc-header`},yn={class:`doc-header-top`},bn={key:0,class:`doc-header-codigo`},xn={class:`doc-header-meta`},Sn={class:`pill`},Cn={key:0,class:`badge-tipo-evento`},wn={class:`meta-txt`},Tn={class:`doc-header-stats`},En={class:`doc-stat`},Dn={class:`doc-stat`},On={class:`doc-stat`},kn={class:`doc-section`},An={class:`doc-grid`},jn={class:`doc-field`},Mn={class:`doc-field`},Nn={class:`doc-field`},Pn={class:`doc-field`},Fn={class:`doc-field`},In={class:`doc-field`},Ln={class:`doc-field`},Rn={class:`doc-field`},zn={class:`doc-field`},Bn={style:{"margin-top":`12px`}},Vn={key:0,class:`tabla-localidades`},Hn={key:1,class:`sin-registros`},Un={class:`doc-section`},Wn={class:`doc-grid`},Gn={class:`doc-field`},Kn={class:`doc-field`},qn={class:`doc-field`},Jn={key:0,class:`doc-section`},Yn={class:`doc-grid`},Xn={class:`doc-field`},Zn={class:`danger`},Qn={class:`doc-field`},$n={class:`doc-field`},er={class:`danger`},tr={class:`impact-tags`},nr={key:0,class:`tag`},rr={key:1,class:`tag`},ir={key:2,class:`tag`},ar={key:3,class:`tag tag-empty`},or={class:`lugar-tag`},sr={key:0,class:`sin-registros`},cr={class:`card-row`},lr={class:`doc-grid`},ur={class:`doc-field`},dr={class:`danger`},fr={class:`doc-field`},pr={class:`doc-field`},mr={key:0,class:`card-row`},hr={class:`impact-tags`},gr={key:0,class:`tag`},_r={key:1,class:`tag`},vr={key:2,class:`tag`},yr={key:0,class:`card-row`,style:{"margin-top":`8px`}},br={key:1,class:`doc-section`},xr={class:`doc-grid`},Sr={class:`doc-field`},Cr={class:`doc-field`},wr={class:`doc-field`},Tr={class:`doc-field`},Er={class:`lugar-tag`},Dr={class:`doc-sub`},Or={key:0,class:`sin-registros`},kr={class:`card-header`},Ar={class:`doc-grid`},jr={class:`doc-field`},Mr={class:`doc-field`},Nr={class:`doc-field`},Pr={class:`doc-field`},Fr={class:`doc-field`},Ir={class:`doc-field`},Lr={class:`impact-tags`,style:{"margin-top":`6px`}},Rr={key:0,class:`tag`},zr={key:1,class:`tag tag-danger`},Br={key:0,class:`card-row`},Vr=[`onClick`],Hr=[`src`,`alt`],Ur={key:0,class:`foto-coords`},Wr={class:`impact-tags`},Gr={key:0,class:`tag`},Kr={key:0,class:`card-row`,style:{"margin-top":`8px`}},qr={key:1,class:`card-row`},Jr={key:2,class:`card-row`},Yr={key:2,class:`doc-section`},Xr={class:`doc-grid`},Zr={class:`doc-field`},Qr={class:`doc-field`},$r={class:`doc-field`},ei={class:`lugar-tag`},ti={class:`doc-sub`},ni={key:0,class:`sin-registros`},ri={class:`card-row`},ii={class:`doc-grid`},ai={class:`doc-field`},oi={class:`doc-field`},si={class:`impact-tags`,style:{"margin-top":`6px`}},ci={key:0,class:`tag`},li={key:1,class:`tag tag-danger`},ui={key:0,class:`card-row`},di={key:1,class:`card-row`},fi=[`onClick`],pi=[`src`,`alt`],mi={key:0,class:`foto-coords`},hi={class:`doc-sub`},gi={key:1,class:`sin-registros`},_i={class:`doc-grid`},vi={class:`doc-field`},yi={class:`doc-field`},bi={class:`impact-tags`,style:{"margin-top":`6px`}},xi={key:0,class:`tag`},Si={key:1,class:`tag tag-danger`},Ci={key:0,class:`card-row`},wi=[`onClick`],Ti=[`src`,`alt`],Ei={key:0,class:`foto-coords`},Di={key:3,class:`doc-section`},Oi={class:`doc-grid`},ki={class:`doc-field`},Ai={class:`lugar-tag`},ji={class:`card-row`},Mi={class:`impact-tags`},Ni={key:0,class:`tag`},Pi={key:1,class:`tag tag-danger`},Fi={key:0,class:`card-row`},Ii={key:1,class:`card-row`},Li={key:1,class:`impact-tags`},Ri={key:0,class:`tag`},zi={key:1,class:`tag`},Bi={key:2,class:`tag`},Vi={key:3,class:`tag`},Hi={key:4,class:`tag`},Ui={key:2,class:`sin-registros`},Wi={key:4,class:`doc-section`},Gi={class:`doc-grid`},Ki={class:`doc-field`},qi={class:`doc-field`},Ji={class:`doc-field`},Yi={class:`doc-field`},Xi={class:`lugar-tag`},Zi={key:0,class:`sin-registros`},Qi={class:`card-row`},$i={class:`doc-grid`},ea={class:`doc-field`},ta={class:`doc-field`},na={class:`doc-field`},ra={class:`doc-field`},ia={class:`impact-tags`,style:{"margin-top":`6px`}},aa={key:0,class:`tag`},oa={key:1,class:`tag tag-danger`},sa={key:2,class:`tag`},ca={key:3,class:`tag`},la={key:4,class:`tag`},ua={key:0,class:`card-row`},da=[`onClick`],fa=[`src`,`alt`],pa={key:0,class:`foto-coords`},ma={key:5,class:`doc-section`},ha={class:`doc-grid`},ga={class:`doc-field`},_a={class:`doc-field`},va={class:`danger`},ya={class:`lugar-tag`},ba={key:0,class:`sin-registros`},xa={class:`card-row`},Sa={class:`doc-grid`},Ca={class:`doc-field`},wa={class:`doc-field`},Ta={class:`danger`},Ea={key:0,class:`card-row`},Da={key:1,class:`card-row`},Oa=[`onClick`],ka=[`src`,`alt`],Aa={key:0,class:`foto-coords`},ja={key:6,class:`doc-section`},Ma={class:`doc-grid`},Na={class:`doc-field`},Pa={class:`doc-field`},Fa={class:`doc-field`},Ia={class:`danger`},La={class:`doc-field`},Ra={class:`lugar-tag`},za={key:0,class:`sin-registros`},Ba={class:`doc-grid`},Va={class:`doc-field`},Ha={class:`doc-field`},Ua={class:`doc-field`},Wa={class:`danger`},Ga={key:0,class:`card-row`},Ka={key:1,class:`card-row`},qa=[`onClick`],Ja=[`src`,`alt`],Ya={key:0,class:`foto-coords`},Xa={key:1,class:`sin-registros`},Za={class:`doc-grid`},Qa={class:`doc-field`},$a={class:`doc-field`},eo={class:`doc-field`},to={class:`doc-field`},no={class:`danger`},ro={key:0,class:`card-row`},io={key:1,class:`card-row`},ao=[`onClick`],oo=[`src`,`alt`],so={key:0,class:`foto-coords`},co={key:2,class:`sin-registros`},lo={class:`card-row`},uo={class:`impact-tags`},fo={key:0,class:`tag`},po={key:1,class:`tag tag-danger`},mo={key:0,class:`card-row`},ho=[`onClick`],go=[`src`,`alt`],_o={key:0,class:`foto-coords`},vo={key:7,class:`doc-section`},yo={class:`lugar-tag`},bo={key:0,class:`sin-registros`},xo={class:`card-row`},So={class:`doc-grid`},Co={class:`doc-field`},wo={class:`doc-field`},To={class:`doc-field`},Eo={class:`impact-tags`,style:{"margin-top":`6px`}},Do={key:0,class:`tag`},Oo={key:1,class:`tag`},ko={key:0,class:`card-row`},Ao={key:8,class:`doc-section`},jo={class:`doc-grid`},Mo={class:`doc-field`},No={class:`doc-field`},Po={class:`doc-field`},Fo={class:`doc-field`},Io={class:`doc-field`},Lo={class:`doc-field`},Ro={class:`lugar-tag`},zo={key:0,class:`detail-card`},Bo={class:`impact-tags`},Vo={key:0,class:`tag`},Ho={key:1,class:`tag`},Uo={key:2,class:`tag`},Wo={key:3,class:`tag`},Go={key:4,class:`tag`},Ko={key:5,class:`tag`},qo={key:6,class:`tag`},Jo={key:7,class:`tag`},Yo={key:8,class:`tag`},Xo={class:`card-label`},Zo={key:1,class:`sin-registros`},Qo={class:`doc-section`},$o={class:`doc-grid`},es={class:`doc-field`},ts={class:`doc-field`},ns={class:`doc-field`},rs={class:`doc-field`},is={class:`doc-field`},as={class:`doc-field`},os={class:`doc-field`},ss={class:`doc-field`},cs={class:`decl-banner`},ls={width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`,style:{"flex-shrink":`0`,"margin-top":`1px`}},us={class:`detail-sidebar`},ds={class:`panel`},fs={class:`panel-title`},ps={key:0,class:`sin-registros`},ms=[`onClick`],hs={class:`localidad-info`},gs={class:`localidad-nombre`},_s={class:`visor-chip`},vs=[`src`,`alt`],ys={key:2,class:`visor-coords`},bs={key:0},xs={key:3,class:`visor-count`},Ss={class:`modal`},Cs={class:`modal-body`},ws={class:`input-group`},Ts={class:`input-group`},Es={class:`input-group`},Ds=[`value`],Os={class:`input-group`},ks={class:`input-group`},As={key:0,class:`upload-error`},js={class:`modal-actions`},Ms=[`disabled`],Ns={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`,"margin-right":`6px`}},Ps={class:`confirm-modal`},Fs={key:0,width:`28`,height:`28`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Is={key:1,width:`28`,height:`28`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Ls={key:2,width:`28`,height:`28`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},Rs={class:`confirm-title`},zs={class:`confirm-text`},Bs={key:0,class:`confirm-subtext`},Vs={class:`confirm-actions`},Hs=[`disabled`],Us=[`disabled`],Ws={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Gs={class:`confirm-modal`},Ks={class:`confirm-text`},qs={class:`confirm-actions`},Js=[`disabled`],Ys={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Xs={class:`modal-firma`},Zs={class:`modal-firma-header`},Qs={class:`modal-firma-body`},$s={class:`firma-doc-name`},ec={class:`firma-resumen`},tc={width:`13`,height:`13`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.2`},nc={key:0,d:`M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z`},rc={key:1,d:`m9 12 2 2 4-4`},ic={key:2,cx:`12`,cy:`12`,r:`10`},ac={key:3,x1:`12`,y1:`8`,x2:`12`,y2:`12`},oc={key:4,x1:`12`,y1:`16`,x2:`12.01`,y2:`16`},sc={class:`firma-meta`},cc={key:0,class:`firma-meta`},lc={key:0,class:`firma-mensaje`},uc={key:1,class:`firma-hash`},dc={key:2,class:`firma-sin-firmas`},fc={class:`firma-card-head`},pc={class:`firma-idx`},mc={class:`firma-grid`},hc={class:`firma-item`},gc={class:`fv`},_c={class:`firma-item`},vc={class:`fv`},yc={class:`firma-item`},bc={class:`fv`},xc={class:`firma-item`},Sc={class:`fv`},Cc={class:`firma-item`},wc={class:`fv`},Tc={class:`firma-item`},Ec={class:`fv`},Dc={class:`firma-checks`},Oc={class:`confirm-modal`},kc={class:`confirm-text`},Ac={class:`confirm-actions`},jc={class:`confirm-modal`},Mc={class:`confirm-text`},Nc={class:`confirm-subtext`},Pc={class:`confirm-actions`},Fc=[`disabled`],Ic={key:0,class:`loading-spinner`,style:{width:`14px`,height:`14px`,"border-width":`2px`}},Lc={key:1,class:`loading-page`},Rc={key:2,class:`empty-page`},zc=`edan_preview_pendiente`,Bc=y(d({__name:`EdanConsolidadoDetailView`,setup(t){let d=te(),y=re(),O=ne(),le=v(()=>[5,6,7,8,9].includes(O.idRol??-1)),_e=n(!1),Te=v(()=>String(O.rol??``).trim()||{1:`Superadministrador`,2:`Admin`,4:`UGR`,5:`DGR`,6:`UGR Municipio`,7:`Responsable Local`,8:`Alcalde`,9:`VIDECI Departamental`}[Number(O.idRol)]||`Usuario`),Ee=v(()=>{let e=Number(O.idRol);return e===4||e===6?`ugr`:e===1||e===2?`videci`:e===8?`alcalde`:e===5?`dgr`:`otros`}),De={ugr:[`Tu nodo (UGR) es el PRIMERO de la cadena: sin tu aprobación nadie más puede actuar en este consolidado.`,`Verifica contra los EDAN locales: totales de la sección 02, coherencia damnificados/viviendas, fotograma con coordenadas por impacto.`,`Devuelve con motivo específico ante cualquier duda: el motivo viaja al nivel que debe corregir y queda visible para todos.`,`Si el evento se consolidó mal: usa "Deshacer consolidación" (solo con estado "Borrador" y sin PDFs subidos) y vuelve a consolidar.`,`Cuando exista el PDF firmado, súbelo con "Subir PDF" y confirma que la tarjeta quede marcada "Firmado".`],videci:[`Tu turno llega SEGUNDO (Superadmin/Admin ejercen VIDECI a nivel nacional): revisa el estándar: tipo de evento correcto, sumas lógicas, secciones obligatorias completas.`,`En emergencias multi-municipio, compara este consolidado con los de otros municipios antes de aprobar.`,`No necesitas coincidir por territorio: tu alcance es nacional; tu peso es técnico-normativo.`,`Devuelve con motivo cuando el documento no sea defendible ante el nivel central: una devolución tuya frena toda la cadena.`],alcalde:[`Tu aprobación es la validación política del municipio; antes de aprobar, asegúrate de estar ASIGNADO al EDAN (banner "Alcalde" en la sección 01; si aparece "Sin alcalde asignado", asígnate desde ahí).`,`Pide el flujo completo de firma: "Exportar PDF" → firma digital con Jacobitus (certificado tuyo) → "Subir PDF" del archivo firmado → badge "Firmado".`,`El PDF firmado y subido es el papel legal del municipio: revísalo antes de aprobar el nodo, no después.`,`Si no compartes el contenido, devuelve con motivo: aprobar "para que siga el trámite" traslada la responsabilidad a tu firma.`],dgr:[`Cierras la cadena como nivel departamental (DGR/Gobernación): tu nodo exige coincidencia de departamento con el EDAN.`,`Verifica coherencia con otras UGR del departamento y que exista el PDF firmado (badge verde "Firmado") en la franja de documentos.`,`Cuando apruebas, el chip global pasa a "Completado": el consolidado queda habilitado para su uso en RIDA y gestión de ayuda.`,`Devuelve con motivo si la documentación firmada falta o los números no se sostienen frente a los reportes municipales.`],otros:[`No tienes nivel en la cadena de este EDAN: los botones Aprobar/Devolver no te aparecerán (verás "Espera: …").`,`Sí puedes verificar como apoyo: recorrer el documento, abrir la franja de documentos, ver firmas y descargar PDFs, y revisar el fotograma.`,`Si detectas un problema, repórtalo al nivel en turno con evidencia concreta: sección, "Lugar" (localidad) y foto o documento involucrado.`,`Los responsables de subir documentos (roles 5-9) suben el PDF firmado y las actas que respaldan la decisión del nivel en turno.`]},Oe=v(()=>[{kicker:`La pantalla`,title:`Qué es el EDAN consolidado y qué contiene`,lead:`Aquí los EDAN de las localidades se fundieron en el EDAN Municipal: el documento oficial del municipio para el evento, con código propio y efecto de declaración jurada. Esta pantalla es el tribunal donde se verifica y aprueba en cadena.`,blocks:[{title:`Qué vas a encontrar`,items:[`Motor de aprobaciones (arriba): cadena UGR → VIDECI → Alcalde → DGR con estado, turnos, motivos y quién aprobó.`,`Franja "Documentación del EDAN": carrusel de PDFs del repositorio (el consolidado, actas, informes) con estado de firma.`,`Fotograma: evidencia fotográfica de todas las localidades consolidadas, con coordenadas.`,`Documento completo: cabecera con código y estado, totales y secciones 01-14 detalladas por "Lugar" (localidad de origen).`,`Sidebar: "EDANs del lugar" para abrir cada EDAN Local que origina los datos.`,`"Exportar PDF": genera el PDF digital del consolidado para firmarlo; "Deshacer consolidación": solo UGR, solo en estado "Borrador".`]},{title:`Ejemplo`,kind:`example`,text:`EDAN consolidado #79 "Inundación", código 070101/2026/003, 3 localidades, 100 afectados, 25 familias. La UGR verifica totales y fotograma y aprueba su nodo; luego VIDECI valida el estándar nacional; el Alcalde firma el PDF y aprueba; DGR cierra la cadena con "Completado".`}],hint:`Lo que se apruebe aquí será la base legal de la ayuda del municipio (PECOSAs, kits, declaratorias).`,accent:`#0891B2`},{kicker:`Motor`,title:`El motor de aprobaciones: cómo leerlo`,lead:`Cuatro nodos en cadena. Un nivel NO puede actuar antes de que el anterior apruebe: el orden es fijo UGR → VIDECI → Alcalde → DGR.`,blocks:[{title:`Los 4 niveles y su rol`,items:[`UGR (alcance municipal; roles 4/6): filtro técnico: ¿el consolidado reproduce fielmente los EDAN verificados del lugar?`,`VIDECI (alcance nacional; lo ejercen Superadmin/Admin, roles 1/2): verificación de estándar y normativa nacional.`,`Alcalde (municipal; rol 8): validación política del municipio; debe estar ASIGNADO al EDAN.`,`DGR (departamental; rol 5, también "gobernación"): cierre departamental antes del uso en nivel central.`]},{title:`Cómo leer cada nodo`,items:[`Palomita verde = aprobado (debajo: quién y cuándo, p. ej. "María Pérez · 12/06 10:24").`,`Punto pulsante = EN TURNO: le toca a ese nivel actuar.`,`Triángulo ámbar = OBSERVADO: hay devolución activa; la franja muestra el motivo para todos.`,`Gris = Pendiente: aún no le toca.`,`Chip global (derecha): "Espera: VIDECI", "Observado: Alcalde", "Corrección: UGR", "3/4" o "Completado".`]},{title:`Geografía + rol = turno`,kind:`rule`,text:`Para que el botón te aparezca deben coincidir DOS cosas: que tu rol esté en el nivel (el servidor manda "rol_aprobador"; si falta, se usa el catálogo: UGR 4/6, VIDECI 1/2, Alcalde 8, DGR 5) Y que tu territorio coincida: UGR y Alcalde deben ser del municipio del EDAN; DGR del departamento; VIDECI es nacional (sin verificación territorial).`},{title:`Ejemplo de lectura`,kind:`example`,text:`Chip "Espera: Alcalde", nodo UGR y VIDECI con palomita (quién + fecha), nodo Alcalde pulsando: si eres el Alcalde de ese municipio verás "Aprobar / Devolver"; si eres Alcalde de OTRO municipio, verás la cadena sin botones: tu territorio no coincide.`}],hint:`Reaprobar un nivel ya aprobado INVALIDA los niveles siguientes: vuelven a "Pendiente" aunque hubieran aprobado.`,accent:`#2563EB`},{kicker:`Decidir`,title:`Aprobar o devolver: así se hace`,blocks:[{title:`Con tu turno activo`,items:[`"Aprobar" → modal de confirmación: advierte que los niveles siguientes quedarán invalidados → confirmar.`,`"Devolver" → el MOTIVO ES OBLIGATORIO: sin texto el sistema no deja enviar ("El motivo es obligatorio para devolver").`,`El motivo queda visible para toda la cadena (franja ámbar) y en el detalle del nodo.`,`El servidor manda los errores si algo cambió (otro usuario aprobó antes): lee el mensaje y recarga.`]},{title:`Ejemplo de buen motivo de devolución`,kind:`example`,text:`"La sección 08 (viviendas) no coincide con el conteo del Lugar 2: el EDAN Local reporta 36 dañadas, el consolidado muestra 45. Verificar origen y reenviar."`},{title:`¿Y si los datos del lugar están mal?`,kind:`rule`,items:[`Las correcciones de fondo se trabajan sobre los EDAN Locales (pantalla de localidades del municipio).`,`Si el consolidado ya no los refleja: la UGR puede "Deshacer consolidación" SOLO si el estado es "Borrador" y no hay PDFs subidos (el sistema avisa "Primero elimina los PDFs").`,`Con la cadena avanzada, desacer no es opción: coordina devoluciones con motivos hasta que el dato quede correcto.`]}],accent:`#0F766E`},{kicker:`Responsabilidad`,title:`El sistema muestra; tú verificas`,lead:`Punto crítico: este EDAN se aprueba con firma institucional. La plataforma pone TODA la información en pantalla — sumas, detalle por localidad, fotos con coordenadas — pero NO juzga: esa parte recae en ti.`,blocks:[{title:`Lo que esto significa`,kind:`rule`,items:[`Tu "Aprobar" declara que VERIFICASTE la información y la encuentras verdadera, coherente y completa.`,`Un error que atraviesa los 4 niveles deja de ser del que llenó el EDAN Local: pasa a ser responsabilidad de cada nivel que aprobó sin verificar.`,`El consolidado alimenta decisiones reales: ayuda humanitaria, PECOSAs y declaratorias de emergencia. Los números que firmas se convierten en compromisos.`,`Ante la duda, DEVOLVER siempre es la opción segura: una devolución se corrige; una aprobación equivocada contamina toda la gestión.`]},{title:`Ejemplo real típico`,kind:`example`,text:`El consolidado muestra 220 damnificados, pero la sección 08 suma 18 viviendas con daño total. Un aprobador atento nota la contradicción (≈ más de 12 damnificados por vivienda destruida) y devuelve con motivo. Quien aprueba sin comparar… compromete al municipio ante VIDECI con un dato insostenible.`},{title:`Tu kit de verificación rápida`,items:[`Sección 02 vs secciones de impacto: las sumas deben sostenerse entre sí.`,`Fotograma: toda foto debe tener coordenadas y corresponder al "Lugar" declarado.`,`Franja de documentos: actas y certificados respaldan lo numérico.`,`EDANs del lugar (sidebar): abre el local de donde viene el dato sospechoso.`]}],hint:`Cada aprobación registra tu usuario y la fecha/hora en el nodo: la trazabilidad es completa y permanente.`,accent:`#B91C1C`},{kicker:`Firma`,title:`Del PDF digital a la firma: la ruta completa`,lead:`El documento legal del municipio se produce en 4 pasos: se genera, se firma, se sube y se marca.`,blocks:[{title:`1) Exportar el PDF`,items:[`"Exportar PDF" abre la vista previa del formulario EDAN con TODAS las secciones del consolidado.`,`Casilla "Mostrar solo secciones con datos": OFF (por defecto) = documento oficial con todas las secciones; ON = PDF compacto que omite secciones sin datos (no usar para firmar).`,`"Descargar PDF" guarda el archivo: nómbralo con el código, p. ej. "EDAN_070101-2026-003.pdf".`]},{title:`2) Firmar fuera de la plataforma`,items:[`El PDF se firma digitalmente con Jacobitus (certificado personal) — normalmente Alcalde y/o responsable autorizado.`,`La firma va sobre el PDF exportado SIN firma previa; un PDF ya firmado no se re-firma encima sin validar.`]},{title:`3) Subir el PDF firmado`,items:[`Botón "Subir PDF" (visible para roles 5,6,7,8,9): archivo PDF, nombre, tipo de documento, fecha y observaciones — todo obligatorio.`,`Antes de guardar, la plataforma ANALIZA el archivo: "Firmas detectadas: N" (verde) o "Sin firmas digitales detectadas" (puedes subirlo igual, pero la tarjeta quedará marcada "Revisar firma").`]},{title:`4) Verificar la firma subida`,items:[`Tarjeta con badge verde "Firmado": el icono del escudo abre "Información de la firma digital": firmantes (nombre, CI/NIT, cargo, organización, correo, fecha) + 4 chequeos: no modificado, cadena de confianza, vigencia y sello de tiempo + hash del documento.`,`"Ver documento" abre el visor PDF; "Descargar" baja el original; "Eliminar" lo borra permanentemente.`]},{title:`Ejemplo del ciclo completo`,kind:`example`,text:`La UGR exporta el PDF del #79 → el Alcalde lo firma con su certificado desde Jacobitus → la UGR lo sube como tipo "EDAN firmado" con observación "Firmado por Alcalde J. Pérez, 12/06/2026" → la tarjeta muestra sello verde y al abrir "Ver firmas" aparecen 2 firmas válidas con sello de tiempo. Recién entonces el Alcalde aprueba su nodo.`}],hint:`La plataforma NO firma por ti: genera el documento y VALIDA la firma; firmar es responsabilidad del titular del certificado.`,accent:`#7C3AED`},{kicker:`Documentos`,title:`La franja de documentación`,blocks:[{title:`Qué puedes subir`,items:[`Lo esencial: el PDF del EDAN ya firmado por el municipio (badge verde "Firmado").`,`Además, puedes subir cualquier otro documento PDF que respalde el caso: actas, informes, certificados, lo que cada nivel considere necesario.`,`Tipo de documento: del catálogo del repositorio (se carga al abrir "Subir PDF").`,`Cada tarjeta muestra: nombre, tipo, fecha y badge "EDAN" (vinculado a este consolidado).`]},{title:`Acciones por documento`,items:[`"Ver documento": visor a pantalla completa con metadatos; si tiene firma, botón "Ver firma" dentro.`,`Icono escudo: ficha de firmas (solo en documentos con firma detectada).`,`Icono flecha: descarga el archivo original.`,`Icono papelera: ELIMINACIÓN PERMANENTE con confirmación: piénsalo antes de borrar respaldos de un consolidado en cadena.`]},{title:`Ejemplo`,kind:`example`,text:`En un consolidado con la cadena avanzada, lo esencial es que el EDAN firmado esté subido y con sello verde "Firmado". Si nunca se subió, el DGR devuelve el documento por eso.`}],hint:`Regla del sistema: con PDFs subidos NO se puede "Deshacer consolidación"; primero hay que eliminarlos.`,accent:`#B45309`},{kicker:`Fotograma`,title:`El fotograma: evidencia a simple vista`,blocks:[{title:`Qué muestra y cómo se usa`,items:[`Cinta horizontal con TODAS las fotos de las localidades consolidadas (salud, vías, infraestructura, educación, viviendas, agro, servicios…).`,`Cada foto indica la sección de origen; el carrusel se desliza con scroll horizontal.`,`Clic en una foto: visor a pantalla completa; navega con las flechas y cierra con la × o Esc.`,`Bajo la foto: coordenadas GPS donde se tomó con precisión (± metros): es tu ancla territorial.`]},{title:`Ejemplo de verificación con fotograma`,kind:`example`,text:`El consolidado declara "daño total de vivienda" en el Lugar 4: busca las fotos de "Viviendas" del carrusel; la foto muestra la vivienda colapsada y las coordenadas caen en el barrio declarado → sostén para aprobar. Si la foto falta o es de otra zona: devolución con motivo.`}],hint:`Antes de aprobar cualquier nodo, recorre el fotograma una vez completo: 2 minutos que evitan firmas a ciegas.`,accent:`#0E7490`},{kicker:`Tu rol`,title:`Qué te corresponde en este EDAN`,lead:`Perfil detectado: ${Te.value}. La cadena es UGR → VIDECI → Alcalde → DGR; tu participación depende de tu nivel en ella.`,blocks:[{title:`Según tu nivel en el motor de aprobaciones`,items:De[Ee.value]}],hint:`Recuerda: territorio + rol = turno. Sin ambos, verás la cadena sin botones.`,accent:`#475569`},{kicker:`Cierre`,title:`Buenas prácticas y casos límite`,blocks:[{title:`Rutina sana del consolidado`,items:[`Aprueba en turno, no en lote: 02 sumas ↔ 08 viviendas ↔ fotograma, en ese orden.`,`El flujo firma-sube-verifica ANTES del nodo del Alcalde: aprobar sin PDF firmado es aprobar un borrador.`,`No firmes PDFs del "modo secciones con datos" (compacto): el oficial es el de secciones completas.`,`Observaciones de subida detalladas ("Firmado el 12/06 por Alcalde, CI …") valen oro en auditoría.`,`Al cerrar con "Completado", avisa a quien gestione el RIDA: el consolidado ya es base legal.`]},{title:`Casos límite`,kind:`rule`,items:[`Reaprobación que reinicia: si la UGR vuelve a aprobar (tras devolución), VIDECI/Alcalde/DGR quedan Pendientes aunque hubieran aprobado: la cadena se reconstruye desde el nivel reaprobado.`,`Otro usuario te "ganó el turno": si el servidor rechaza tu aprobación porque ya cambió el estado, recarga y revisa el nodo.`,`Alcalde sin asignar: el banner rojo de la sección 01 ("Debe seleccionar o asignar un alcalde") te indica que asignes al Alcalde antes de su nodo.`,`Consolidado "Completado" con error posterior: no lo toques a la ligera — coordina la corrección con VIDECI/DGR documentando el hallazgo.`]},{title:`Ejemplo final`,kind:`example`,text:`Situación: Alcalde aprobó ayer; hoy la UGR detecta 5 damnificados de más, corrige el EDAN Local y reaprueba el nodo UGR → el chip pasa a "Corrección/Espera: VIDECI" y VIDECI/Alcalde/DGR vuelven a Pendiente. Todos revalidan sobre el dato corregido: la cadena garantiza que nadie apruebe un número que otro cambió después.`}],hint:`Para volver a la pantalla de verificación de localidades usa el menú EDAN Municipal → Localidades.`,accent:`#15803D`,end:!0}]),M=n(null),ke=n(!0),Ae=n(``),je=ve(),Me=n({}),N=new Map,P=n(null),Ne=n(!1),F=n([]),Pe=n(!1),Fe=n(``),Ie=n(!1),Le=n(``),Re=n(``),I=n(null),Be=n(!1),L=n(!1),Ve=n(``),He=n([]),R=n(null),z=n({nombre:``,idTipo:``,fecha:Rl(),observaciones:``}),Ue=n(!1),We=n(!1),B=n(null),V=n({open:!1,nombre:``,id:0}),Ge=n(!1),Ke=n(!1),qe=n(!1),H=n(!1),Je=n(!1),Ye=n(``),Xe=n(`EDAN.pdf`),U=n(!1),Ze=n(!1),Qe=n(null),$e=n(void 0),et={establecimientosSalud:`salud-establecimientos`,danosViales:`danos-viales`,danosInfraPublica:`danos-infra-publica`,serviciosBasicos:`servicios-basicos`,unidadesEducativas:`unidades-educativas`,danosVivienda:`danos-vivienda`,danosAgricultura:`danos-agricultura`,danosPecuarios:`danos-pecuarios`,infraProductiva:`infra-productiva`},nt={establecimientosSalud:`Salud`,danosViales:`Vías y puentes`,danosInfraPublica:`Infraestructura pública`,serviciosBasicos:`Servicios básicos`,unidadesEducativas:`Educación`,danosVivienda:`Viviendas`,danosAgricultura:`Agricultura`,danosPecuarios:`Pecuarios`,infraProductiva:`Infraestructura productiva`},W=v(()=>Array.isArray(M.value?.localidades)?M.value.localidades:[]),rt=v(()=>{let e=M.value?.idMunicipio??M.value?.id_municipio,t=Number(e);return Number.isFinite(t)&&t>0?t:null}),it=v(()=>{let e=M.value?.idDepartamento??M.value?.id_departamento??M.value?.municipio?.idDepartamento??M.value?.municipio?.id_departamento??M.value?.departamento?.id,t=Number(e);return Number.isFinite(t)&&t>0?t:null}),at=v(()=>{let e=M.value?.estado;if(typeof e==`number`&&e>0)return e;let t=M.value?.idEstado??M.value?.id_estado??e?.idEstado??e?.id_estado??e?.id;return Number.isFinite(Number(t))&&Number(t)>0?Number(t):0}),ot=v(()=>{let e=at.value;if(e)return je.nombrePorId(e);let t=M.value?.estado;return t==null?`Sin estado`:typeof t==`string`?t:String(t.nombre??t.label??`Sin estado`)}),st=v(()=>{let e=at.value;return e?je.color(e):je.color(ot.value)}),ct=v(()=>O.idRol===6&&(ot.value||``).trim().toLowerCase()===`borrador`),lt=v(()=>M.value?.tipoEvento?.nombre||M.value?.tipoEventoNombre||M.value?.tipo_evento?.nombre||``),ut=v(()=>M.value?.codigoEdan||M.value?.codigo_edan||`Sin código`),dt=v(()=>M.value?.fechaEvento||M.value?.fecha_evento||``),ft=v(()=>[M.value?.departamento?.nombre||M.value?.departamentoNombre||``,M.value?.provincia?.nombre||M.value?.provinciaNombre||``,M.value?.municipio?.nombre||M.value?.municipioNombre||``].filter(e=>e).join(` / `)||`-`);function pt(e){return ce(e).filter(e=>e.activo).map(e=>e.clave)}let mt=v(()=>{let e=new Set;return W.value.forEach(t=>{pt(t).forEach(t=>e.add(t))}),e});function G(e){return mt.value.has(e)}let K=v(()=>{let e={};for(let t of ue)e[t.clave]=W.value.filter(e=>pt(e).includes(t.clave));return e}),q=v(()=>{let e=0,t=0,n=0,r=0,i=0,a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0,S=0,C=0,w=0,T=0,E=0;return W.value.forEach(D=>{(D.impactoPoblacion||[]).forEach(r=>{e+=$(r.fallecidos),t+=$(r.heridos),n+=$(r.desaparecidos)}),r+=(D.establecimientosSalud||[]).length,(D.establecimientosSalud||[]).forEach(e=>{i+=$(e.medicosAfectados),a+=$(e.enfermerasAfectados??e.enfermerasAfectadas),o+=$(e.otrosAfectados)}),s+=(D.danosViales||[]).length,(D.danosViales||[]).forEach(e=>{c+=Number(e.kmDanio)||0}),l+=(D.danosInfraPublica||[]).length,u+=(D.serviciosBasicos||[]).length,d+=(D.unidadesEducativas||[]).length,(D.unidadesEducativas||[]).forEach(e=>{f+=$(e.estudiantes),p+=$(e.profesores),m+=$(e.administrativos)}),(D.danosVivienda||[]).forEach(e=>{h+=$(e.danoParcial),g+=$(e.danoTotal)}),_+=(D.danosAgricultura||[]).length,(D.danosPecuarios||[]).forEach(e=>{v+=$(e.animalesAfectados),y+=$(e.animalesMuertos)}),b+=(D.infraProductiva||[]).length,D.necesidadHumanitaria&&(x++,D.necesidadHumanitaria.alimentos&&S++,D.necesidadHumanitaria.refugioVivienda&&C++,D.necesidadHumanitaria.ropaCama&&w++,D.necesidadHumanitaria.almacenamientoAgua&&T++,D.necesidadHumanitaria.banos&&E++)}),{fallecidos:e,heridos:t,desaparecidos:n,salud:r,medicos:i,enfermeras:a,saludOtros:o,vias:s,kmDanio:c,infraPublica:l,servicios:u,educacion:d,estudiantes:f,profesores:p,administrativos:m,vivParcial:h,vivTotal:g,cultivos:_,animalesAfectados:v,animalesMuertos:y,infraProductiva:b,huLocalidades:x,huAlimentos:S,huRefugio:C,huRopaCama:w,huAgua:T,huBanos:E}});function ht(e){return K.value.poblacion?.some(t=>!!t.necesidadPrimeraRespuesta?.[e])??!1}function gt(e){return(Array.isArray(e.proteccion)?e.proteccion:[]).filter(e=>$(e.mujeres)>0||$(e.hombres)>0||$(e.total)>0||!!e.apoyoPsicologico||!!e.reposicionDocumentos)}let _t=[[`obsAlimentos`,`Alimentos`],[`obsRefugioVivienda`,`Refugio / vivienda`],[`obsRopaCama`,`Ropa de cama`],[`obsArticulosHigiene`,`Artículos de higiene`],[`obsArticulosCocina`,`Artículos de cocina`],[`obsPrendasVestir`,`Prendas de vestir`],[`obsHerramientas`,`Herramientas`],[`obsAlmacenamientoAgua`,`Almacenamiento de agua`],[`obsBanos`,`Baños`]];function vt(e){let t=e?.necesidadHumanitaria||{};return _t.filter(([e])=>t[e]).map(([e,n])=>({label:n,value:String(t[e])}))}let yt=v(()=>{let e=lt.value.trim().toLowerCase().replace(/[á]/g,`a`).replace(/[é]/g,`e`).replace(/[í]/g,`i`).replace(/[ó]/g,`o`).replace(/[ú]/g,`u`);return e.includes(`incendio`)||e.includes(`inundacion`)||e.includes(`sequia`)}),bt=v(()=>M.value?.usuarioUgr?.nombre||`-`),xt=v(()=>M.value?.usuarioUgr?.cargo||`-`),St=v(()=>M.value?.usuarioUgr?.celular||`-`),Ct=v(()=>M.value?.usuarioUgr?.correo||`-`),wt=v(()=>M.value?.usuarioUgr?.carnet||`-`);async function Tt(e){if(M.value)try{let e=D(await oe.getEdan(M.value.idEdan,`detallado`)??{});Array.isArray(e.localidades)&&(e.localidades=e.localidades.map(e=>se(e??{}))),M.value=e}catch{M.value.idUsuarioAlcalde=e.idUsuario,M.value.usuarioAlcalde={id_usuario:e.idUsuario,nombre:e.nombre,celular:e.fono,cargo:`Alcalde`}}}function Et(e){let t=e?.idLocalidad??e?.id??e?.id_localidad??e?.id_reporte??e?.id_reporte_localidad,n=Number(t);return t!=null&&!isNaN(n)&&isFinite(n)?n:null}function Dt(e,t){e&&(e.fotografia&&typeof e.fotografia==`string`&&t.add(e.fotografia),Array.isArray(e.fotos)&&e.fotos.forEach(e=>{let n=typeof e==`string`?e:e?.ruta||``;n&&!n.startsWith(`data:`)&&t.add(n)}))}async function Ot(e){if(!(N.has(e)||/^(data:|http)/i.test(e)))try{let t=await Gl(e);N.set(e,URL.createObjectURL(t))}catch{N.set(e,e)}}async function kt(e,t){let n=Et(e),r=`${n}|${t}`;if(!(Me.value[r]||!n))try{let e=await ae.getSection(n,et[t]);Me.value[r]=e;let i=new Set;e.forEach(e=>Dt(e,i)),await Promise.all(Array.from(i).map(Ot))}catch{Me.value[r]=[]}}async function At(){let e=[],t=new Set;W.value.forEach(n=>{Object.keys(et).forEach(r=>{let i=n[r];!Array.isArray(i)||i.length===0||(i.some(e=>Array.isArray(e?.fotos)&&e.fotos.length>0||typeof e?.fotografia==`string`)?i.forEach(e=>Dt(e,t)):e.push(kt(n,r)))})}),await Promise.all(e),await Promise.all(Array.from(t).map(Ot))}function J(e,t,n){let r=Number(n)||0,i=Et(e),a=i?Me.value[`${i}|${t}`]:void 0,o=(a&&a.length?a:e?.[t]||[])[r];if(!o)return[];let s=[],c=new Set;Array.isArray(o.fotos)&&o.fotos.forEach(e=>{let t=typeof e==`string`?e:e?.ruta||``;t&&!c.has(t)&&(c.add(t),s.push(t))}),o.fotografia&&typeof o.fotografia==`string`&&!c.has(o.fotografia)&&s.push(o.fotografia);let l=zl(o.coordenadaLat??o.coordenada_lat),u=zl(o.coordenadaLon??o.coordenada_lon);return s.map(e=>({url:/^(data:|http)/i.test(e)?e:N.get(e)||ee(e,2),lat:l,lon:u,precision:0}))}function jt(e){return nt[e]||e}let Bc=n([]),Vc=n(!1);async function Hc(){let e=W.value;if(!e.length){Bc.value=[];return}Vc.value=!0;try{let t=[];await Promise.all(e.map(async e=>{let n=String(e.uuidEdanLocalidad??e.uuid_edan_localidad??Et(e)??``);if(n)try{let{items:r}=await Se({id_edan_localidad:n});r.forEach(n=>t.push({l:e,f:n}))}catch{}}));let n=new Set,r=await Promise.all(t.map(async({l:e,f:t})=>{let r=String(t.uuidFotografia??t.uuid_fotografia??``)||String(t.urlDescarga??``)||String(t.rutaArchivo??``);if(!r||n.has(r))return null;n.add(r);let i=await Ce(xe(t));if(!i)return null;let a=we(t.tipoEntidad??t.tipo_entidad);return{id:r,url:i,seccion:a.seccion,grupo:a.grupo,localidad:X(e)||`Localidad sin nombre`,detalle:String(t.descripcion??t.observaciones??``)}}));Bc.value=r.filter(e=>!!e)}finally{Vc.value=!1}}let Y=v(()=>P.value?J(P.value.loc,P.value.section,P.value.index):[]),Uc=v(()=>P.value&&Y.value[P.value.pIdx]?Y.value[P.value.pIdx]:null);function Wc(e,t,n,r){J(e,t,n).length&&(P.value={loc:e,section:t,index:Number(n)||0,pIdx:Number(r)||0})}function Gc(){P.value=null}function Kc(){!P.value||Y.value.length<2||(P.value={...P.value,pIdx:(P.value.pIdx-1+Y.value.length)%Y.value.length})}function qc(){!P.value||Y.value.length<2||(P.value={...P.value,pIdx:(P.value.pIdx+1)%Y.value.length})}function Jc(e){let t=e?.idEdanLocalidad??e?.id_edan_localidad;t&&y.push(`/sinagersat/edanlocal/${t}`)}function Yc(e){let t=e?.estadoLocalidad??e?.estado;return t==null?`Sin estado`:typeof t==`string`?t:String(t.label??t.nombre??`Sin estado`)}function Xc(e){let t=e.toLowerCase();return t.includes(`aprobado`)?`#22c55e`:t.includes(`rechazado`)?`#ef4444`:t.includes(`enviado`)?`#3b82f6`:t.includes(`revis`)?`#f59e0b`:`#64748b`}function X(e){return String(e?.etiquetaLugar??e?.etiqueta_lugar??e?.nombre??``)}function Zc(e){let t=e?.tipoLocalidad??e?.tipo_localidad;return String(t&&typeof t==`object`?t.nombre??t.tipo_localidad_nombre??``:t||`-`)}function Qc(e){return String(e.nombre_documento??e.nombreDocumento??`documento.pdf`)}function $c(e){if(e.tipo_nombre??e.tipoNombre)return String(e.tipo_nombre??e.tipoNombre);let t=e.tipo_documento??e.tipoDocumento??e.tipo;if(t&&typeof t==`object`)return String(t.nombre||`Documento`);if(typeof t==`string`&&t)return t;let n=Number(e.id_tipo_documento??e.idTipoDocumento);if(n){let e=(He.value||[]).find(e=>Number(e.id_tipo??e.id)===n);if(e&&e.nombre)return String(e.nombre)}return`Documento`}function el(e){return String(e.fecha_documento??e.fechaDocumento??``)}function tl(e){return String(e.id_documento??e.idDocumento??``)}function nl(e){let t=A(e.resultado_firma??e.resultadoFirma),n=Number(e.cantidad_firmas??e.cantidadFirmas??t?.cantidad_firmas??(Array.isArray(t?.firmas)?t.firmas.length:0));if(e.tiene_firma_digital===!0||e.tieneFirmaDigital===!0||n>0){let e=Math.max(n,1);return{clase:`sig-ok`,label:`Firmado · ${e} ${e===1?`firma`:`firmas`}`,tooltip:t?.mensaje||`Documento con firma digital válida`}}return{clase:`sig-none`,label:`Sin firma`,tooltip:t?.mensaje||`Sin registro de validación de firma`}}async function rl(){if(M.value?.idEdan){Pe.value=!0;try{F.value=(await k.listarDocumentosEdan(M.value.idEdan)).filter(me)}catch{F.value=[]}finally{Pe.value=!1}}}async function il(e){let t=Number(e.id_documento??e.idDocumento);if(t){Fe.value=tl(e);try{let n=await k.descargarDocumento(t);Le.value&&URL.revokeObjectURL(Le.value),Le.value=URL.createObjectURL(n),Re.value=Qc(e),I.value=e,Ie.value=!0}catch{window.alert(`No se pudo abrir el documento.`)}finally{Fe.value=``}}}function al(){Ie.value=!1,Le.value&&=(URL.revokeObjectURL(Le.value),``),Re.value=``,I.value=null}let ol=n(null);function sl(e){ol.value=e}let cl=v(()=>{let e=ol.value;return e?A(e.resultado_firma??e.resultadoFirma):null}),ll=v(()=>{let e=cl.value;return e?e.finalizado!==!1&&e.tipoRespuesta===`Exito`:!1}),ul=v(()=>{let e=ol.value;if(!e)return 0;let t=Number(e.cantidad_firmas??e.cantidadFirmas??cl.value?.cantidad_firmas);return Number.isFinite(t)&&t>0?t:Array.isArray(cl.value?.firmas)?cl.value.firmas.length:0}),dl=v(()=>cl.value?.mensaje||``),fl=v(()=>cl.value?.codigoHash||``),pl=v(()=>{let e=ol.value,t=e?.fecha_validacion_firma??e?.fechaValidacionFirma;return t?String(new Date(t).toLocaleString(`es-BO`)):``}),ml=v(()=>{let e=ol.value;return e?e.nombre_documento||e.nombreDocumento||`Documento`:``}),hl=v(()=>{let e=cl.value;return Array.isArray(e?.firmas)?e.firmas:[]});function gl(e){return!!(e?.noModificado&&e?.cadenaConfianza)}function _l(e){return e===void 0?`na`:e?`ok`:`bad`}async function vl(e){let t=Number(e.id_documento??e.idDocumento);if(t)try{let n=await k.descargarDocumento(t),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=Qc(e),document.body.appendChild(i),i.click(),i.remove()}catch{window.alert(`No se pudo descargar el documento.`)}}async function yl(e){let t=Number(e.id_documento??e.idDocumento);t&&(V.value={open:!0,nombre:Qc(e),id:t})}async function bl(){if(!(!V.value.id||Ge.value)){Ge.value=!0;try{await k.eliminarDocumentoHard(V.value.id),V.value.open=!1,await rl()}catch{window.alert(`No se pudo eliminar el documento.`)}finally{Ge.value=!1}}}function xl(){if(!(!M.value?.idEdan||H.value)){if(F.value.length){Ke.value=!0;return}qe.value=!0}}async function Sl(){if(!(!M.value?.idEdan||H.value)){H.value=!0;try{await oe.deshacerConsolidacion(Number(M.value.idEdan)),qe.value=!1,y.push(`/sinagersat/edanmunicipal/consolidado`)}catch(e){qe.value=!1,window.alert(e.response?.data?.detail||e.message||`No se pudo deshacer la consolidación.`)}finally{H.value=!1}}}async function Cl(){if(le.value){if(z.value={nombre:``,idTipo:``,fecha:Rl(),observaciones:``},R.value=null,Ve.value=``,!He.value.length)try{He.value=(await k.listarTipos()).sort((e,t)=>(e.nombre||``).localeCompare(t.nombre||``))}catch{He.value=[]}Be.value=!0}}function wl(){Be.value=!1}async function Tl(){if(!(!M.value?.idEdan||U.value)){try{sessionStorage.setItem(zc,JSON.stringify({idEdan:M.value.idEdan,modoPrueba:Ze.value}))}catch{}window.location.reload()}}async function El(){if(!(!M.value?.idEdan||U.value)){U.value=!0;try{let e=await oe.getEdan(Number(M.value.idEdan),`detallado`),t;try{t=await fe.getTiposEvento()}catch{t=void 0}Qe.value=e,$e.value=t;let n=ze({...e,modoPrueba:!Ze.value},t);Ye.value=n.html,Xe.value=n.nombreArchivo+`.pdf`,Je.value=!0}catch(e){window.alert(e.response?.data?.detail||e.message||`Error al generar el PDF.`)}finally{U.value=!1}}}function Dl(){Je.value=!1,Ye.value=``}async function Ol(e){if(Ze.value=e,Qe.value)try{let t=ze({...Qe.value,modoPrueba:!e},$e.value);Ye.value=t.html,Xe.value=t.nombreArchivo+`.pdf`}catch(e){window.alert(e?.message||`No se pudo regenerar la vista previa.`)}}function kl(e){let t=e.target;R.value=t.files?.[0]||null,R.value&&!z.value.nombre&&(z.value.nombre=R.value.name.replace(/\.[^.]+$/,``))}function Al(e){return String(e?.id??e?.id_tipo_documento??``)}function jl(e){return String(e?.nombre??e?.tipo_documento??e?.descripcion??`Tipo`)}async function Ml(){if(!(!R.value||!z.value.nombre||!z.value.idTipo||!z.value.fecha||!z.value.observaciones||!M.value?.idEdan)){L.value=!0,Ve.value=``;try{await k.subirDocumento({idEdan:M.value.idEdan,file:R.value,idTipoDocumento:Number(z.value.idTipo),nombreDocumento:z.value.nombre,fechaDocumento:z.value.fecha,idDepartamento:O.idDepartamento,idProvincia:O.idProvincia,idMunicipio:O.idMunicipio,observaciones:z.value.observaciones}),Be.value=!1,We.value=!1,B.value=null,await rl()}catch(e){Ve.value=e.response?.data?.detail||e.message||`Error al subir el documento.`,We.value=!1,B.value=null}finally{L.value=!1}}}function Nl(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=()=>{let e=String(r.result??``),n=e.indexOf(`,`);t(n>=0?e.slice(n+1):e)},r.onerror=()=>n(r.error||Error(`No se pudo leer el archivo.`)),r.readAsDataURL(e)})}async function Pl(){if(!R.value||!z.value.nombre||!z.value.idTipo||!z.value.fecha||!z.value.observaciones||!M.value?.idEdan)return;let e=R.value;if(!e.name.toLowerCase().endsWith(`.pdf`)&&e.type!==`application/pdf`){We.value=!0,B.value={tipo:`error`,detalle:`Solo se permiten archivos PDF firmados.`,mensaje:`Archivo: `+e.name};return}Ue.value=!0,Ve.value=``;try{let t=await ge.validarPdf(await Nl(e)),n=Number(t?.cantidad_firmas??t?.firmas?.length??0),r=n>0?`con`:`sin`;B.value={tipo:r,detalle:r===`con`?`Firmas detectadas: ${n}`:`Sin firmas digitales detectadas.`,mensaje:t?.mensaje||``}}catch(e){B.value={tipo:`error`,detalle:`No se pudo validar la firma del documento.`,mensaje:e?.message||`Servicio de validación no disponible.`}}finally{Ue.value=!1,We.value=!0}}function Fl(){L.value||(We.value=!1,B.value=null)}function Il(){return B.value?.tipo===`con`?`El documento sí tiene firma digital`:B.value?.tipo===`sin`?`El documento no tiene firma digital`:`No se pudo validar la firma`}function Ll(){return B.value?.tipo===`con`?`val-con`:B.value?.tipo===`sin`?`val-sin`:`val-err`}function Rl(){let e=new Date;return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function zl(e){let t=Number(e);return!isNaN(t)&&isFinite(t)?t:0}function Z(e){return(Number(e)||0)+1}function Q(e){return e?e.toFixed(6):``}function $(e){return Number(e)||0}function Bl(e){let t=Number(e)||0;return t?t===Math.round(t)?String(t):t.toFixed(2):`0`}function Vl(e){if(!e)return`-`;try{let t=de(e);return isNaN(t.getTime())?`-`:t.toLocaleDateString(`es-BO`,{day:`2-digit`,month:`long`,year:`numeric`})}catch{return`-`}}function Hl(e){if(!e)return`-`;let t=String(e).trim();return/^\d{1,2}:\d{2}(:\d{2})?$/.test(t)?t.slice(0,5):t}function Ul(e){let t=e.target;t.style.display=`none`,t.onerror=null}function Wl(e){P.value&&(e.key===`Escape`?Gc():e.key===`ArrowLeft`?Kc():e.key===`ArrowRight`&&qc())}function Gl(e){return ie(()=>import(`./config-JH1uyW9x.js`).then(e=>e.a).then(t=>t.default.get(`/upload/descargar/${encodeURIComponent(e)}`,{responseType:`blob`}).then(e=>e.data)),__vite__mapDeps([0,1]))}return S(async()=>{window.addEventListener(`keydown`,Wl),je.cargar();let e=Number(d.params.id);if(!e){Ae.value=`ID inválido`,ke.value=!1;return}try{let t=D(await oe.getEdan(e,`detallado`)??{});Array.isArray(t.localidades)&&(t.localidades=t.localidades.map(e=>se(e??{}))),M.value=t,await Promise.all([At(),rl(),Hc()]);let n=sessionStorage.getItem(zc);if(n&&!Ae.value){sessionStorage.removeItem(zc);try{let t=JSON.parse(n);Number(t?.idEdan)===Number(e)&&(Ze.value=!!t.modoPrueba,await El())}catch{}}}catch(e){Ae.value=e.response?.data?.detail||e.message||`Error al cargar el EDAN.`}finally{ke.value=!1}}),s(()=>{window.removeEventListener(`keydown`,Wl),N.forEach(e=>URL.revokeObjectURL(e))}),(t,n)=>(e(),u(p,null,[M.value?(e(),u(`div`,Nt,[l(`div`,Pt,[l(`div`,null,[l(`h1`,Ft,`EDAN consolidado #`+C(M.value.idEdan),1),l(`p`,It,C(lt.value||`Sin tipo de evento`)+` - `+C(Vl(dt.value)),1)]),l(`div`,Lt,[ct.value?(e(),u(`button`,{key:0,class:`btn btn-danger`,disabled:H.value,onClick:xl},[H.value?(e(),u(`span`,zt)):(e(),u(`svg`,Bt,[...n[16]||=[l(`path`,{d:`M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8`},null,-1),l(`path`,{d:`M3 3v5h5`},null,-1)]])),g(` `+C(H.value?`Deshaciendo...`:`Deshacer consolidación`),1)],8,Rt)):b(``,!0),l(`button`,{type:`button`,class:`btn edan-btn-manual`,onClick:n[0]||=e=>_e.value=!0,title:`Ver manual del EDAN consolidado`},[...n[17]||=[l(`svg`,{width:`15`,height:`15`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2.2`},[l(`path`,{d:`M4 19.5A2.5 2.5 0 016.5 17H20`}),l(`path`,{d:`M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z`})],-1),g(` Manual `,-1)]]),l(`button`,{class:`btn btn-success`,disabled:U.value,onClick:Tl},[U.value?(e(),u(`div`,Ht)):(e(),u(`svg`,Ut,[...n[18]||=[l(`path`,{d:`M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`},null,-1),l(`path`,{d:`m7 10 5 5 5-5`},null,-1),l(`path`,{d:`M12 15V3`},null,-1)]])),g(` `+C(U.value?`Generando...`:`Exportar PDF`),1)],8,Vt)])]),M.value?.idEdan?(e(),h(Mt,{key:0,"id-edan":Number(M.value.idEdan),"edan-id-departamento":it.value,"edan-id-municipio":rt.value},null,8,[`id-edan`,`edan-id-departamento`,`edan-id-municipio`])):b(``,!0),l(`section`,Wt,[l(`div`,Gt,[n[21]||=l(`div`,{class:`edan-docs-franja-titulos`},[l(`h2`,null,`Documentación del EDAN para verificación y respaldo`)],-1),l(`div`,Kt,[le.value?(e(),u(`button`,{key:0,type:`button`,class:`btn btn-primary btn-sm`,onClick:Cl},[(e(),u(`svg`,qt,[...n[19]||=[l(`line`,{x1:`12`,y1:`5`,x2:`12`,y2:`19`},null,-1),l(`line`,{x1:`5`,y1:`12`,x2:`19`,y2:`12`},null,-1)]])),n[20]||=g(` Subir PDF `,-1)])):b(``,!0),l(`span`,Jt,C(F.value.length),1)])]),Pe.value?(e(),u(`div`,Yt,[...n[22]||=[l(`div`,{class:`loading-spinner`,style:{width:`24px`,height:`24px`}},null,-1),l(`span`,null,`Cargando documentos…`,-1)]])):F.value.length?(e(),u(`div`,Zt,[(e(!0),u(p,null,m(F.value,t=>(e(),u(`article`,{key:tl(t),class:`edan-doc-card`},[l(`div`,Qt,[l(`span`,{class:`edan-doc-nombre`,title:Qc(t)},C(Qc(t)),9,$t),n[24]||=l(`span`,{class:`edan-doc-origen es-edan`,title:`Documento del EDAN`},`EDAN`,-1)]),l(`span`,{class:`edan-doc-tipo`,title:$c(t)},C($c(t)),9,en),l(`div`,tn,[el(t)?(e(),u(`span`,{key:0,class:`edan-doc-meta`,title:el(t)},C(el(t)),9,nn)):b(``,!0),l(`span`,{class:c([`edan-doc-firma`,nl(t).clase]),title:nl(t).tooltip},[nl(t).clase===`sig-ok`?(e(),u(`svg`,an,[...n[25]||=[l(`path`,{d:`M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z`},null,-1),l(`path`,{d:`m9 12 2 2 4-4`},null,-1)]])):(e(),u(`svg`,on,[...n[26]||=[l(`circle`,{cx:`12`,cy:`12`,r:`10`},null,-1),l(`line`,{x1:`12`,y1:`8`,x2:`12`,y2:`12`},null,-1),l(`line`,{x1:`12`,y1:`16`,x2:`12.01`,y2:`16`},null,-1)]])),l(`em`,null,C(nl(t).label),1)],10,rn)]),l(`div`,sn,[l(`button`,{type:`button`,class:`btn btn-sm btn-primary edan-doc-btn`,disabled:Fe.value===tl(t),title:`Ver documento`,onClick:e=>il(t)},[Fe.value===tl(t)?(e(),u(`svg`,ln,[...n[27]||=[l(`path`,{d:`M21 12a9 9 0 11-6.219-8.56`},null,-1)]])):(e(),u(`svg`,un,[...n[28]||=[l(`path`,{d:`M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z`},null,-1),l(`circle`,{cx:`12`,cy:`12`,r:`3`},null,-1)]])),n[29]||=l(`span`,null,`Ver documento`,-1)],8,cn),l(`div`,dn,[nl(t).clase===`sig-ok`?(e(),u(`button`,{key:0,class:`doc-action btn-firma`,title:`Ver firmas`,onClick:e=>sl(t)},[...n[30]||=[l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z`}),l(`circle`,{cx:`12`,cy:`12`,r:`3`})],-1)]],8,fn)):b(``,!0),l(`button`,{class:`doc-action btn-descargar`,title:`Descargar`,onClick:e=>vl(t)},[...n[31]||=[l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4`}),l(`polyline`,{points:`7 10 12 15 17 10`}),l(`line`,{x1:`12`,y1:`15`,x2:`12`,y2:`3`})],-1)]],8,pn),l(`button`,{class:`doc-action btn-eliminar`,title:`Eliminar`,onClick:e=>yl(t)},[...n[32]||=[l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`polyline`,{points:`3 6 5 6 21 6`}),l(`path`,{d:`M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2`})],-1)]],8,mn)])])]))),128))])):(e(),u(`div`,Xt,[...n[23]||=[l(`svg`,{width:`34`,height:`34`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`1.6`},[l(`path`,{d:`M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z`}),l(`polyline`,{points:`14 2 14 8 20 8`})],-1),l(`p`,null,`Este EDAN todavía no tiene documentos en el repositorio.`,-1),l(`p`,{class:`edan-docs-vacia-sub`},`Aquí aparecerán en un carrusel horizontal.`,-1)]]))]),f(be,{fotos:Bc.value,cargando:ke.value,titulo:`Fotograma del EDAN para verificación y respaldo`,subtitulo:`Evidencia fotográfica de las localidades consolidadas.`},null,8,[`fotos`,`cargando`]),l(`div`,hn,[l(`div`,gn,[l(`div`,_n,[l(`div`,vn,[l(`div`,yn,[n[33]||=l(`div`,null,[l(`h2`,null,`EDAN MUNICIPAL`)],-1),l(`span`,{class:`badge edan-estado-badge`,style:x({color:st.value,borderColor:st.value})},C(ot.value),5)]),ut.value&&ut.value!==`Sin código`?(e(),u(`div`,bn,[n[34]||=_(`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-v-3cda5bb7><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" data-v-3cda5bb7></path><polyline points="14 2 14 8 20 8" data-v-3cda5bb7></polyline><line x1="16" y1="13" x2="8" y2="13" data-v-3cda5bb7></line><line x1="16" y1="17" x2="8" y2="17" data-v-3cda5bb7></line></svg>`,1),l(`span`,null,C(ut.value),1)])):b(``,!0),l(`div`,xn,[l(`span`,Sn,`#`+C(M.value.idEdan),1),lt.value?(e(),u(`span`,Cn,C(lt.value),1)):b(``,!0),l(`span`,wn,C(ft.value),1)]),l(`div`,Tn,[l(`span`,En,[l(`strong`,null,C($(M.value.totalPoblacionAfectada)),1),n[35]||=g(` Afectados`,-1)]),l(`span`,Dn,[l(`strong`,null,C($(M.value.totalFamiliasAfectadas)),1),n[36]||=g(` Familias`,-1)]),l(`span`,On,[l(`strong`,null,C($(M.value.totalFamiliasDamnificadas)),1),n[37]||=g(` Damnificadas`,-1)])])]),l(`div`,kn,[n[48]||=l(`h3`,null,[l(`span`,{class:`section-num`},`01`),g(` Datos generales`)],-1),l(`div`,An,[l(`div`,jn,[n[38]||=l(`label`,null,`Código EDAN`,-1),l(`span`,null,C(ut.value),1)]),l(`div`,Mn,[n[39]||=l(`label`,null,`Tipo de evento`,-1),l(`span`,null,C(lt.value||`-`),1)]),l(`div`,Nn,[n[40]||=l(`label`,null,`Departamento`,-1),l(`span`,null,C(M.value.departamento?.nombre||M.value.departamentoNombre||`-`),1)]),l(`div`,Pn,[n[41]||=l(`label`,null,`Provincia`,-1),l(`span`,null,C(M.value.provincia?.nombre||M.value.provinciaNombre||`-`),1)]),l(`div`,Fn,[n[42]||=l(`label`,null,`Municipio`,-1),l(`span`,null,C(M.value.municipio?.nombre||M.value.municipioNombre||`-`),1)]),l(`div`,In,[n[43]||=l(`label`,null,`Fecha llenado`,-1),l(`span`,null,C(Vl(M.value.fechaLlenado||M.value.fecha_llenado)),1)]),l(`div`,Ln,[n[44]||=l(`label`,null,`Fecha evento`,-1),l(`span`,null,C(Vl(dt.value)),1)]),l(`div`,Rn,[n[45]||=l(`label`,null,`Hora evento`,-1),l(`span`,null,C(Hl(M.value.horaEvento||M.value.hora_evento)),1)]),l(`div`,zn,[n[46]||=l(`label`,null,`Localidades afectadas`,-1),l(`span`,null,C($(W.value.length)),1)])]),l(`div`,Bn,[f(tt,{"edan-id":M.value.idEdan,"id-municipio":Number(M.value.idMunicipio??M.value.id_municipio),"id-usuario-actual":M.value.idUsuarioAlcalde,"nombre-actual":M.value.usuarioAlcalde?.nombre||M.value.nombreAlcalde||``,"fono-actual":M.value.usuarioAlcalde?.celular||M.value.fonoAlcalde||``,onAsignado:Tt},null,8,[`edan-id`,`id-municipio`,`id-usuario-actual`,`nombre-actual`,`fono-actual`])]),n[49]||=l(`p`,{class:`doc-sub`,style:{"margin-top":`16px`}},`Localidades incluidas`,-1),W.value.length?(e(),u(`div`,Vn,[n[47]||=l(`div`,{class:`tabla-header`},[l(`span`,null,`Nombre`),l(`span`,null,`Tipo`),l(`span`,null,`Municipio`)],-1),(e(!0),u(p,null,m(W.value,(t,n)=>(e(),u(`div`,{key:`lt-`+n,class:`tabla-row`},[l(`span`,null,C(X(t)||`Localidad `+Z(n)),1),l(`span`,null,C(Zc(t)),1),l(`span`,null,C(t.municipio?.nombre||M.value.municipio?.nombre||`-`),1)]))),128))])):(e(),u(`p`,Hn,`Sin localidades registradas.`))]),l(`div`,Un,[n[53]||=l(`h3`,null,[l(`span`,{class:`section-num`},`02`),g(` Información total población afectada y damnificada`)],-1),l(`div`,Wn,[l(`div`,Gn,[n[50]||=l(`label`,null,`Población afectada`,-1),l(`span`,null,C($(M.value.totalPoblacionAfectada)),1)]),l(`div`,Kn,[n[51]||=l(`label`,null,`Familias afectadas`,-1),l(`span`,null,C($(M.value.totalFamiliasAfectadas)),1)]),l(`div`,qn,[n[52]||=l(`label`,null,`Familias damnificadas`,-1),l(`span`,null,C($(M.value.totalFamiliasDamnificadas)),1)])])]),G(`poblacion`)?(e(),u(`div`,Jn,[n[64]||=l(`h3`,null,[l(`span`,{class:`section-num`},`03`),g(` Impacto en la población`)],-1),l(`div`,Yn,[l(`div`,Xn,[n[54]||=l(`label`,null,`Fallecidos`,-1),l(`span`,Zn,C($(q.value.fallecidos)),1)]),l(`div`,Qn,[n[55]||=l(`label`,null,`Heridos`,-1),l(`span`,null,C($(q.value.heridos)),1)]),l(`div`,$n,[n[56]||=l(`label`,null,`Desaparecidos`,-1),l(`span`,er,C($(q.value.desaparecidos)),1)])]),n[65]||=l(`p`,{class:`doc-sub`},`Necesidades de primera respuesta`,-1),l(`div`,tr,[ht(`busqueda`)?(e(),u(`span`,nr,`Búsqueda`)):b(``,!0),ht(`salvamento`)?(e(),u(`span`,rr,`Salvamento`)):b(``,!0),ht(`evacuacion`)?(e(),u(`span`,ir,`Evacuación`)):b(``,!0),!ht(`busqueda`)&&!ht(`salvamento`)&&!ht(`evacuacion`)?(e(),u(`span`,ar,`Ninguna seleccionada`)):b(``,!0)]),(e(!0),u(p,null,m(K.value.poblacion,(t,r)=>(e(),u(`div`,{key:`pob-`+r,class:`bloque-localidad`},[l(`p`,or,[g(`Lugar `+C(Z(r)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),t.impactoPoblacion?.length?b(``,!0):(e(),u(`p`,sr,`Sin registros.`)),(e(!0),u(p,null,m(t.impactoPoblacion,(t,r)=>(e(),u(`div`,{key:`imp-`+r,class:`detail-card`},[l(`div`,cr,[n[57]||=l(`span`,{class:`card-label`},`Grupo etario`,-1),l(`span`,null,C(t.rango||t.grupoEtario||`Grupo `+Z(r)),1)]),l(`div`,lr,[l(`div`,ur,[n[58]||=l(`label`,null,`Fallecidos`,-1),l(`span`,dr,C($(t.fallecidos)),1)]),l(`div`,fr,[n[59]||=l(`label`,null,`Heridos`,-1),l(`span`,null,C($(t.heridos)),1)]),l(`div`,pr,[n[60]||=l(`label`,null,`Desaparecidos`,-1),l(`span`,null,C($(t.desaparecidos)),1)])]),t.observaciones?(e(),u(`div`,mr,[n[61]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(t.observaciones),1)])):b(``,!0)]))),128)),t.necesidadPrimeraRespuesta?(e(),u(p,{key:1},[n[63]||=l(`p`,{class:`doc-sub`},`Necesidad de primera respuesta`,-1),l(`div`,hr,[t.necesidadPrimeraRespuesta.busqueda?(e(),u(`span`,gr,`Búsqueda`)):b(``,!0),t.necesidadPrimeraRespuesta.salvamento?(e(),u(`span`,_r,`Salvamento`)):b(``,!0),t.necesidadPrimeraRespuesta.evacuacion?(e(),u(`span`,vr,`Evacuación`)):b(``,!0)]),t.necesidadPrimeraRespuesta.observaciones?(e(),u(`div`,yr,[n[62]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(t.necesidadPrimeraRespuesta.observaciones),1)])):b(``,!0)],64)):b(``,!0)]))),128))])):b(``,!0),G(`salud`)?(e(),u(`div`,br,[n[81]||=l(`h3`,null,[l(`span`,{class:`section-num`},`04`),g(` Impacto en la salud`)],-1),l(`div`,xr,[l(`div`,Sr,[n[66]||=l(`label`,null,`Establecimientos`,-1),l(`span`,null,C($(q.value.salud)),1)]),l(`div`,Cr,[n[67]||=l(`label`,null,`Médicos afectados`,-1),l(`span`,null,C($(q.value.medicos)),1)]),l(`div`,wr,[n[68]||=l(`label`,null,`Enfermeras afectadas`,-1),l(`span`,null,C($(q.value.enfermeras)),1)]),l(`div`,Tr,[n[69]||=l(`label`,null,`Otros afectados`,-1),l(`span`,null,C($(q.value.saludOtros)),1)])]),(e(!0),u(p,null,m(K.value.salud,(t,a)=>(e(),u(`div`,{key:`sal-`+a,class:`bloque-localidad`},[l(`p`,Er,[g(`Lugar `+C(Z(a)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),l(`p`,Dr,`Establecimientos de salud (`+C(t.establecimientosSalud?.length||0)+`)`,1),t.establecimientosSalud?.length?b(``,!0):(e(),u(`p`,Or,`Sin registros.`)),(e(!0),u(p,null,m(t.establecimientosSalud,(a,o)=>(e(),u(`div`,{key:`salud-`+o,class:`detail-card`},[l(`div`,kr,[l(`span`,null,`Establecimiento `+C(Z(o)),1)]),l(`div`,Ar,[l(`div`,jr,[n[70]||=l(`label`,null,`Nombre`,-1),l(`span`,null,C(a.nombreEstablecimiento||`-`),1)]),l(`div`,Mr,[n[71]||=l(`label`,null,`Comunidad`,-1),l(`span`,null,C(a.comunidad||`-`),1)]),l(`div`,Nr,[n[72]||=l(`label`,null,`Nivel`,-1),l(`span`,null,C(a.nivelAtencion||`-`),1)]),l(`div`,Pr,[n[73]||=l(`label`,null,`Médicos`,-1),l(`span`,null,C($(a.medicosAfectados)),1)]),l(`div`,Fr,[n[74]||=l(`label`,null,`Enfermeras`,-1),l(`span`,null,C($(a.enfermerasAfectados??a.enfermerasAfectadas)),1)]),l(`div`,Ir,[n[75]||=l(`label`,null,`Otros`,-1),l(`span`,null,C($(a.otrosAfectados)),1)])]),l(`div`,Lr,[a.danoParcial?(e(),u(`span`,Rr,`Daño parcial`)):b(``,!0),a.danoTotal?(e(),u(`span`,zr,`Daño total`)):b(``,!0)]),a.necesidadesInmediatas?(e(),u(`div`,Br,[n[76]||=l(`span`,{class:`card-label`},`Necesidades inmediatas`,-1),l(`span`,null,C(a.necesidadesInmediatas),1)])):b(``,!0),J(t,`establecimientosSalud`,o).length?(e(),h(i(`div`),{key:1,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`establecimientosSalud`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`establecimientosSalud`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,Hr),n.lat||n.lon?(e(),u(`span`,Ur,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,Vr))),128))]),_:2},1024)):b(``,!0)]))),128)),yt.value&&t.necesidadSalud?(e(),u(p,{key:1},[n[80]||=l(`p`,{class:`doc-sub`},`Necesidades en salud`,-1),l(`div`,Wr,[t.necesidadSalud.botiquines?(e(),u(`span`,Gr,`Botiquín`)):b(``,!0)]),t.necesidadSalud.numeroPersonas>0?(e(),u(`div`,Kr,[n[77]||=l(`span`,{class:`card-label`},`Personas (atención inmediata)`,-1),l(`span`,null,C($(t.necesidadSalud.numeroPersonas)),1)])):b(``,!0),t.necesidadSalud.otrasNecesidades?(e(),u(`div`,qr,[n[78]||=l(`span`,{class:`card-label`},`Otras necesidades`,-1),l(`span`,null,C(t.necesidadSalud.otrasNecesidades),1)])):b(``,!0),t.necesidadSalud.observaciones?(e(),u(`div`,Jr,[n[79]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(t.necesidadSalud.observaciones),1)])):b(``,!0)],64)):b(``,!0)]))),128))])):b(``,!0),G(`infraestructura`)?(e(),u(`div`,Yr,[n[93]||=l(`h3`,null,[l(`span`,{class:`section-num`},`05`),g(` Impacto en infraestructuras`)],-1),l(`div`,Xr,[l(`div`,Zr,[n[82]||=l(`label`,null,`Vías y puentes`,-1),l(`span`,null,C($(q.value.vias)),1)]),l(`div`,Qr,[n[83]||=l(`label`,null,`Km dañados`,-1),l(`span`,null,C(Bl(q.value.kmDanio)),1)]),l(`div`,$r,[n[84]||=l(`label`,null,`Infraestructura pública`,-1),l(`span`,null,C($(q.value.infraPublica)),1)])]),(e(!0),u(p,null,m(K.value.infraestructura,(t,a)=>(e(),u(`div`,{key:`inf-`+a,class:`bloque-localidad`},[l(`p`,ei,[g(`Lugar `+C(Z(a)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),l(`p`,ti,`Vías y puentes (`+C(t.danosViales?.length||0)+`)`,1),t.danosViales?.length?b(``,!0):(e(),u(`p`,ni,`Sin registros.`)),(e(!0),u(p,null,m(t.danosViales,(a,o)=>(e(),u(`div`,{key:`vial-`+o,class:`detail-card`},[l(`div`,ri,[n[85]||=l(`span`,{class:`card-label`},`Vía`,-1),l(`span`,null,C(a.viaPuente||a.tipo||`-`),1)]),l(`div`,ii,[l(`div`,ai,[n[86]||=l(`label`,null,`Tramo`,-1),l(`span`,null,C(a.tramo||`-`),1)]),l(`div`,oi,[n[87]||=l(`label`,null,`Km dañados`,-1),l(`span`,null,C(Bl(a.kmDanio)),1)])]),l(`div`,si,[a.danoParcial?(e(),u(`span`,ci,`Parcial`)):b(``,!0),a.danoTotal?(e(),u(`span`,li,`Total`)):b(``,!0)]),a.necesidadesInmediatas?(e(),u(`div`,ui,[n[88]||=l(`span`,{class:`card-label`},`Necesidades`,-1),l(`span`,null,C(a.necesidadesInmediatas),1)])):b(``,!0),a.observaciones?(e(),u(`div`,di,[n[89]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`danosViales`,o).length?(e(),h(i(`div`),{key:2,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`danosViales`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`danosViales`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,pi),n.lat||n.lon?(e(),u(`span`,mi,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,fi))),128))]),_:2},1024)):b(``,!0)]))),128)),l(`p`,hi,`Infraestructura pública (`+C(t.danosInfraPublica?.length||0)+`)`,1),t.danosInfraPublica?.length?b(``,!0):(e(),u(`p`,gi,`Sin registros.`)),(e(!0),u(p,null,m(t.danosInfraPublica,(a,o)=>(e(),u(`div`,{key:`infra-`+o,class:`detail-card`},[l(`div`,_i,[l(`div`,vi,[n[90]||=l(`label`,null,`Comunidad`,-1),l(`span`,null,C(a.comunidad||`-`),1)]),l(`div`,yi,[n[91]||=l(`label`,null,`Tipo`,-1),l(`span`,null,C(a.tipoEstructura||`-`),1)])]),l(`div`,bi,[a.danoParcial?(e(),u(`span`,xi,`Parcial`)):b(``,!0),a.danoTotal?(e(),u(`span`,Si,`Total`)):b(``,!0)]),a.observaciones?(e(),u(`div`,Ci,[n[92]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`danosInfraPublica`,o).length?(e(),h(i(`div`),{key:1,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`danosInfraPublica`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`danosInfraPublica`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,Ti),n.lat||n.lon?(e(),u(`span`,Ei,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,wi))),128))]),_:2},1024)):b(``,!0)]))),128))]))),128))])):b(``,!0),G(`servicios`)?(e(),u(`div`,Di,[n[98]||=l(`h3`,null,[l(`span`,{class:`section-num`},`06`),g(` Impacto en servicios básicos`)],-1),l(`div`,Oi,[l(`div`,ki,[n[94]||=l(`label`,null,`Servicios con datos`,-1),l(`span`,null,C($(q.value.servicios)),1)])]),(e(!0),u(p,null,m(K.value.servicios,(t,r)=>(e(),u(`div`,{key:`serv-`+r,class:`bloque-localidad`},[l(`p`,Ai,[g(`Lugar `+C(Z(r)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),Array.isArray(t.serviciosBasicos)&&t.serviciosBasicos.length?(e(!0),u(p,{key:0},m(t.serviciosBasicos,(t,r)=>(e(),u(`div`,{key:`srv-`+r,class:`detail-card`},[l(`div`,ji,[n[95]||=l(`span`,{class:`card-label`},`Servicio`,-1),l(`span`,null,C(t.etiqueta||t.tipo||`-`),1)]),l(`div`,Mi,[t.danoParcial?(e(),u(`span`,Ni,`Parcial`)):b(``,!0),t.danoTotal?(e(),u(`span`,Pi,`Total`)):b(``,!0)]),t.necesidadesInmediatas?(e(),u(`div`,Fi,[n[96]||=l(`span`,{class:`card-label`},`Necesidades`,-1),l(`span`,null,C(t.necesidadesInmediatas),1)])):b(``,!0),t.observaciones?(e(),u(`div`,Ii,[n[97]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(t.observaciones),1)])):b(``,!0)]))),128)):t.serviciosBasicos?(e(),u(`div`,Li,[t.serviciosBasicos.luzElectrica?(e(),u(`span`,Ri,`Luz`)):b(``,!0),t.serviciosBasicos.aguaPotable?(e(),u(`span`,zi,`Agua`)):b(``,!0),t.serviciosBasicos.alcantarillado?(e(),u(`span`,Bi,`Alcantarillado`)):b(``,!0),t.serviciosBasicos.gasDomiciliario?(e(),u(`span`,Vi,`Gas`)):b(``,!0),t.serviciosBasicos.telecomunicaciones?(e(),u(`span`,Hi,`Telecomunicaciones`)):b(``,!0)])):(e(),u(`p`,Ui,`Sin registros.`))]))),128))])):b(``,!0),G(`educacion`)?(e(),u(`div`,Wi,[n[109]||=l(`h3`,null,[l(`span`,{class:`section-num`},`07`),g(` Impacto en educación`)],-1),l(`div`,Gi,[l(`div`,Ki,[n[99]||=l(`label`,null,`Unidades educativas`,-1),l(`span`,null,C($(q.value.educacion)),1)]),l(`div`,qi,[n[100]||=l(`label`,null,`Estudiantes`,-1),l(`span`,null,C($(q.value.estudiantes)),1)]),l(`div`,Ji,[n[101]||=l(`label`,null,`Profesores`,-1),l(`span`,null,C($(q.value.profesores)),1)]),l(`div`,Yi,[n[102]||=l(`label`,null,`Administrativos`,-1),l(`span`,null,C($(q.value.administrativos)),1)])]),(e(!0),u(p,null,m(K.value.educacion,(t,a)=>(e(),u(`div`,{key:`edu-`+a,class:`bloque-localidad`},[l(`p`,Xi,[g(`Lugar `+C(Z(a)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),t.unidadesEducativas?.length?b(``,!0):(e(),u(`p`,Zi,`Sin registros.`)),(e(!0),u(p,null,m(t.unidadesEducativas,(a,o)=>(e(),u(`div`,{key:`ed-`+o,class:`detail-card`},[l(`div`,Qi,[n[103]||=l(`span`,{class:`card-label`},`Unidad`,-1),l(`span`,null,C(a.nombreEstablecimiento||`-`),1)]),l(`div`,$i,[l(`div`,ea,[n[104]||=l(`label`,null,`Comunidad`,-1),l(`span`,null,C(a.comunidad||`-`),1)]),l(`div`,ta,[n[105]||=l(`label`,null,`Estudiantes`,-1),l(`span`,null,C($(a.estudiantes)),1)]),l(`div`,na,[n[106]||=l(`label`,null,`Profesores`,-1),l(`span`,null,C($(a.profesores)),1)]),l(`div`,ra,[n[107]||=l(`label`,null,`Administrativos`,-1),l(`span`,null,C($(a.administrativos)),1)])]),l(`div`,ia,[a.danoParcial?(e(),u(`span`,aa,`Daño parcial`)):b(``,!0),a.danoTotal?(e(),u(`span`,oa,`Daño total`)):b(``,!0),a.suspensionClases?(e(),u(`span`,sa,`Suspensión de clases`)):b(``,!0),a.perdidaMaterial?(e(),u(`span`,ca,`Pérdida de material`)):b(``,!0),a.funcionaAlbergue?(e(),u(`span`,la,`Funciona como albergue`)):b(``,!0)]),a.observaciones?(e(),u(`div`,ua,[n[108]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`unidadesEducativas`,o).length?(e(),h(i(`div`),{key:1,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`unidadesEducativas`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`unidadesEducativas`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,fa),n.lat||n.lon?(e(),u(`span`,pa,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,da))),128))]),_:2},1024)):b(``,!0)]))),128))]))),128))])):b(``,!0),G(`vivienda`)?(e(),u(`div`,ma,[n[117]||=l(`h3`,null,[l(`span`,{class:`section-num`},`08`),g(` Impacto en viviendas`)],-1),l(`div`,ha,[l(`div`,ga,[n[110]||=l(`label`,null,`Viviendas dañadas parcial`,-1),l(`span`,null,C($(q.value.vivParcial)),1)]),l(`div`,_a,[n[111]||=l(`label`,null,`Viviendas dañadas total`,-1),l(`span`,va,C($(q.value.vivTotal)),1)])]),(e(!0),u(p,null,m(K.value.vivienda,(t,a)=>(e(),u(`div`,{key:`viv-`+a,class:`bloque-localidad`},[l(`p`,ya,[g(`Lugar `+C(Z(a)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),t.danosVivienda?.length?b(``,!0):(e(),u(`p`,ba,`Sin registros.`)),(e(!0),u(p,null,m(t.danosVivienda,(a,o)=>(e(),u(`div`,{key:`vivi-`+o,class:`detail-card`},[l(`div`,xa,[n[112]||=l(`span`,{class:`card-label`},`Comunidad`,-1),l(`span`,null,C(a.comunidad||`-`),1)]),l(`div`,Sa,[l(`div`,Ca,[n[113]||=l(`label`,null,`Daño parcial`,-1),l(`span`,null,C($(a.danoParcial))+` viviendas`,1)]),l(`div`,wa,[n[114]||=l(`label`,null,`Daño total`,-1),l(`span`,Ta,C($(a.danoTotal))+` viviendas`,1)])]),a.necesidadesInmediatas?(e(),u(`div`,Ea,[n[115]||=l(`span`,{class:`card-label`},`Necesidades`,-1),l(`span`,null,C(a.necesidadesInmediatas),1)])):b(``,!0),a.observaciones?(e(),u(`div`,Da,[n[116]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`danosVivienda`,o).length?(e(),h(i(`div`),{key:2,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`danosVivienda`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`danosVivienda`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,ka),n.lat||n.lon?(e(),u(`span`,Aa,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,Oa))),128))]),_:2},1024)):b(``,!0)]))),128))]))),128))])):b(``,!0),G(`agropecuario`)?(e(),u(`div`,ja,[n[138]||=l(`h3`,null,[l(`span`,{class:`section-num`},`09`),g(` Impacto agropecuario`)],-1),l(`div`,Ma,[l(`div`,Na,[n[118]||=l(`label`,null,`Cultivos dañados`,-1),l(`span`,null,C($(q.value.cultivos)),1)]),l(`div`,Pa,[n[119]||=l(`label`,null,`Animales afectados`,-1),l(`span`,null,C($(q.value.animalesAfectados)),1)]),l(`div`,Fa,[n[120]||=l(`label`,null,`Animales muertos`,-1),l(`span`,Ia,C($(q.value.animalesMuertos)),1)]),l(`div`,La,[n[121]||=l(`label`,null,`Infraestructura productiva`,-1),l(`span`,null,C($(q.value.infraProductiva)),1)])]),(e(!0),u(p,null,m(K.value.agropecuario,(t,a)=>(e(),u(`div`,{key:`agr-`+a,class:`bloque-localidad`},[l(`p`,Ra,[g(`Lugar `+C(Z(a)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),n[135]||=l(`p`,{class:`doc-sub`},`Daños en agricultura`,-1),t.danosAgricultura?.length?b(``,!0):(e(),u(`p`,za,`Sin registros.`)),(e(!0),u(p,null,m(t.danosAgricultura,(a,o)=>(e(),u(`div`,{key:`agri-`+o,class:`detail-card`},[l(`div`,Ba,[l(`div`,Va,[n[122]||=l(`label`,null,`Cultivo`,-1),l(`span`,null,C(a.tipoCultivo||`-`),1)]),l(`div`,Ha,[n[123]||=l(`label`,null,`Has afectadas`,-1),l(`span`,null,C($(a.hectareasAfectadas)),1)]),l(`div`,Ua,[n[124]||=l(`label`,null,`Has perdidas`,-1),l(`span`,Wa,C($(a.hectareasPerdidas)),1)])]),a.necesidadesInmediatas?(e(),u(`div`,Ga,[n[125]||=l(`span`,{class:`card-label`},`Necesidades`,-1),l(`span`,null,C(a.necesidadesInmediatas),1)])):b(``,!0),a.observaciones?(e(),u(`div`,Ka,[n[126]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`danosAgricultura`,o).length?(e(),h(i(`div`),{key:2,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`danosAgricultura`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`danosAgricultura`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,Ja),n.lat||n.lon?(e(),u(`span`,Ya,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,qa))),128))]),_:2},1024)):b(``,!0)]))),128)),n[136]||=l(`p`,{class:`doc-sub`},`Daños pecuarios`,-1),t.danosPecuarios?.length?b(``,!0):(e(),u(`p`,Xa,`Sin registros.`)),(e(!0),u(p,null,m(t.danosPecuarios,(a,o)=>(e(),u(`div`,{key:`pec-`+o,class:`detail-card`},[l(`div`,Za,[l(`div`,Qa,[n[127]||=l(`label`,null,`Especie`,-1),l(`span`,null,C(a.especie||`-`),1)]),l(`div`,$a,[n[128]||=l(`label`,null,`Raza`,-1),l(`span`,null,C(a.raza||`-`),1)]),l(`div`,eo,[n[129]||=l(`label`,null,`Afectados`,-1),l(`span`,null,C($(a.animalesAfectados)),1)]),l(`div`,to,[n[130]||=l(`label`,null,`Muertos`,-1),l(`span`,no,C($(a.animalesMuertos)),1)])]),a.necesidadesInmediatas?(e(),u(`div`,ro,[n[131]||=l(`span`,{class:`card-label`},`Necesidades`,-1),l(`span`,null,C(a.necesidadesInmediatas),1)])):b(``,!0),a.observaciones?(e(),u(`div`,io,[n[132]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`danosPecuarios`,o).length?(e(),h(i(`div`),{key:2,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`danosPecuarios`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`danosPecuarios`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,oo),n.lat||n.lon?(e(),u(`span`,so,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,ao))),128))]),_:2},1024)):b(``,!0)]))),128)),n[137]||=l(`p`,{class:`doc-sub`},`Infraestructura productiva`,-1),t.infraProductiva?.length?b(``,!0):(e(),u(`p`,co,`Sin registros.`)),(e(!0),u(p,null,m(t.infraProductiva,(a,o)=>(e(),u(`div`,{key:`iprod-`+o,class:`detail-card`},[l(`div`,lo,[n[133]||=l(`span`,{class:`card-label`},`Tipo`,-1),l(`span`,null,C(a.tipo||`-`),1)]),l(`div`,uo,[a.danoParcial?(e(),u(`span`,fo,`Parcial`)):b(``,!0),a.danoTotal?(e(),u(`span`,po,`Total`)):b(``,!0)]),a.observaciones?(e(),u(`div`,mo,[n[134]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(a.observaciones),1)])):b(``,!0),J(t,`infraProductiva`,o).length?(e(),h(i(`div`),{key:1,class:`item-fotos`},{default:r(()=>[(e(!0),u(p,null,m(J(t,`infraProductiva`,o),(n,r)=>(e(),u(`div`,{key:r,class:`foto-thumb`,onClick:e=>Wc(t,`infraProductiva`,o,r)},[l(`img`,{src:n.url,alt:`Foto `+Z(r),loading:`lazy`,onError:Ul},null,40,go),n.lat||n.lon?(e(),u(`span`,_o,C(Q(n.lat))+`, `+C(Q(n.lon)),1)):b(``,!0)],8,ho))),128))]),_:2},1024)):b(``,!0)]))),128))]))),128))])):b(``,!0),G(`proteccion`)?(e(),u(`div`,vo,[n[144]||=l(`h3`,null,[l(`span`,{class:`section-num`},`10`),g(` Impacto en protección`)],-1),(e(!0),u(p,null,m(K.value.proteccion,(t,r)=>(e(),u(`div`,{key:`prot-`+r,class:`bloque-localidad`},[l(`p`,yo,[g(`Lugar `+C(Z(r)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),gt(t).length?b(``,!0):(e(),u(`p`,bo,`Sin registros.`)),(e(!0),u(p,null,m(gt(t),(t,r)=>(e(),u(`div`,{key:`pro-`+r,class:`detail-card`},[l(`div`,xo,[n[139]||=l(`span`,{class:`card-label`},`Grupo`,-1),l(`span`,null,C(t.grupo||t.nombreGrupo||t.grupoVulnerable||`Grupo `+Z(r)),1)]),l(`div`,So,[l(`div`,Co,[n[140]||=l(`label`,null,`Mujeres`,-1),l(`span`,null,C($(t.mujeres)),1)]),l(`div`,wo,[n[141]||=l(`label`,null,`Hombres`,-1),l(`span`,null,C($(t.hombres)),1)]),l(`div`,To,[n[142]||=l(`label`,null,`Total`,-1),l(`span`,null,C($(t.total)),1)])]),l(`div`,Eo,[t.apoyoPsicologico?(e(),u(`span`,Do,`Apoyo psicológico`)):b(``,!0),t.reposicionDocumentos?(e(),u(`span`,Oo,`Reposición de documentos`)):b(``,!0)]),t.observaciones?(e(),u(`div`,ko,[n[143]||=l(`span`,{class:`card-label`},`Observaciones`,-1),l(`span`,null,C(t.observaciones),1)])):b(``,!0)]))),128))]))),128))])):b(``,!0),G(`necesidades`)?(e(),u(`div`,Ao,[n[151]||=l(`h3`,null,[l(`span`,{class:`section-num`},`11`),g(` Necesidades humanitarias`)],-1),l(`div`,jo,[l(`div`,Mo,[n[145]||=l(`label`,null,`Localidades`,-1),l(`span`,null,C($(q.value.huLocalidades)),1)]),l(`div`,No,[n[146]||=l(`label`,null,`Con alimentos`,-1),l(`span`,null,C($(q.value.huAlimentos)),1)]),l(`div`,Po,[n[147]||=l(`label`,null,`Con refugio/vivienda`,-1),l(`span`,null,C($(q.value.huRefugio)),1)]),l(`div`,Fo,[n[148]||=l(`label`,null,`Con ropa de cama`,-1),l(`span`,null,C($(q.value.huRopaCama)),1)]),l(`div`,Io,[n[149]||=l(`label`,null,`Almacenamiento agua`,-1),l(`span`,null,C($(q.value.huAgua)),1)]),l(`div`,Lo,[n[150]||=l(`label`,null,`Baños`,-1),l(`span`,null,C($(q.value.huBanos)),1)])]),(e(!0),u(p,null,m(K.value.necesidades,(t,n)=>(e(),u(`div`,{key:`hu-`+n,class:`bloque-localidad`},[l(`p`,Ro,[g(`Lugar `+C(Z(n)),1),X(t)?(e(),u(p,{key:0},[g(` · `+C(X(t)),1)],64)):b(``,!0)]),t.necesidadHumanitaria?(e(),u(`div`,zo,[l(`div`,Bo,[t.necesidadHumanitaria.alimentos?(e(),u(`span`,Vo,`Alimentos`)):b(``,!0),t.necesidadHumanitaria.refugioVivienda?(e(),u(`span`,Ho,`Refugio / vivienda`)):b(``,!0),t.necesidadHumanitaria.ropaCama?(e(),u(`span`,Uo,`Ropa de cama`)):b(``,!0),t.necesidadHumanitaria.articulosHigiene?(e(),u(`span`,Wo,`Artículos de higiene`)):b(``,!0),t.necesidadHumanitaria.articulosCocina?(e(),u(`span`,Go,`Artículos de cocina`)):b(``,!0),t.necesidadHumanitaria.prendasVestir?(e(),u(`span`,Ko,`Prendas de vestir`)):b(``,!0),t.necesidadHumanitaria.herramientas?(e(),u(`span`,qo,`Herramientas`)):b(``,!0),t.necesidadHumanitaria.almacenamientoAgua?(e(),u(`span`,Jo,`Almacenamiento de agua`)):b(``,!0),t.necesidadHumanitaria.banos?(e(),u(`span`,Yo,`Baños`)):b(``,!0)]),(e(!0),u(p,null,m(vt(t),t=>(e(),u(`div`,{key:t.label,class:`card-row`,style:{"margin-top":`8px`}},[l(`span`,Xo,`Obs · `+C(t.label),1),l(`span`,null,C(t.value),1)]))),128))])):(e(),u(`p`,Zo,`Sin registros.`))]))),128))])):b(``,!0),l(`div`,Qo,[n[160]||=l(`h3`,null,[l(`span`,{class:`section-num`},`13`),g(` Responsable`)],-1),l(`div`,$o,[l(`div`,es,[n[152]||=l(`label`,null,`Nombre`,-1),l(`span`,null,C(bt.value),1)]),l(`div`,ts,[n[153]||=l(`label`,null,`Cargo`,-1),l(`span`,null,C(xt.value),1)]),l(`div`,ns,[n[154]||=l(`label`,null,`Fono`,-1),l(`span`,null,C(St.value),1)]),l(`div`,rs,[n[155]||=l(`label`,null,`Correo`,-1),l(`span`,null,C(Ct.value),1)]),l(`div`,is,[n[156]||=l(`label`,null,`Carnet`,-1),l(`span`,null,C(wt.value),1)]),l(`div`,as,[n[157]||=l(`label`,null,`Departamento`,-1),l(`span`,null,C(M.value.departamento?.nombre||`-`),1)]),l(`div`,os,[n[158]||=l(`label`,null,`Provincia`,-1),l(`span`,null,C(M.value.provincia?.nombre||`-`),1)]),l(`div`,ss,[n[159]||=l(`label`,null,`Municipio`,-1),l(`span`,null,C(M.value.municipio?.nombre||`-`),1)])])]),l(`div`,cs,[(e(),u(`svg`,ls,[...n[161]||=[l(`path`,{d:`M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z`},null,-1)]])),n[162]||=l(`div`,null,` Declaración jurada: La información presentada en este formulario EDAN tiene carácter de declaración jurada. La información proporcionada debe ser correcta y será verificada por las autoridades correspondientes. `,-1)])])]),l(`div`,us,[l(`div`,ds,[l(`div`,{class:`panel-header`,onClick:n[1]||=e=>Ne.value=!Ne.value},[n[164]||=l(`span`,{class:`panel-icon-box`},[l(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z`}),l(`circle`,{cx:`12`,cy:`10`,r:`3`})])],-1),l(`span`,fs,`EDANs del lugar (`+C(W.value.length)+`)`,1),(e(),u(`svg`,{class:`chevron`,width:`18`,height:`18`,style:x({transform:Ne.value?`rotate(180deg)`:``}),viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[...n[163]||=[l(`polyline`,{points:`6 9 12 15 18 9`},null,-1)]],4))]),Ne.value?(e(),u(p,{key:0},[W.value.length?b(``,!0):(e(),u(`p`,ps,`Sin localidades registradas.`)),(e(!0),u(p,null,m(W.value,(t,r)=>(e(),u(`div`,{key:`loc-`+r,class:`localidad-row`,onClick:e=>Jc(t),style:{cursor:`pointer`}},[l(`span`,{class:`localidad-dot`,style:x({background:Xc(Yc(t))})},null,4),l(`div`,hs,[l(`span`,gs,C(X(t)||`Localidad `+Z(r)),1),l(`span`,{class:`localidad-estado`,style:x({color:Xc(Yc(t))})},C(Yc(t)),5)]),n[165]||=l(`svg`,{class:`chevron`,width:`16`,height:`16`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`polyline`,{points:`9 18 15 12 9 6`})],-1)],8,ms))),128))],64)):b(``,!0)])])]),P.value!==null&&Uc.value?(e(),u(`div`,{key:1,class:`visor`,onClick:T(Gc,[`self`])},[l(`span`,_s,`Respaldo · `+C(jt(P.value.section)),1),l(`button`,{class:`visor-close`,onClick:Gc,"aria-label":`Cerrar`},`×`),Y.value.length>1?(e(),u(`button`,{key:0,class:`visor-nav visor-prev`,onClick:Kc,"aria-label":`Anterior`},`‹`)):b(``,!0),l(`img`,{src:Uc.value.url,alt:`Foto `+(P.value.pIdx+1)},null,8,vs),Y.value.length>1?(e(),u(`button`,{key:1,class:`visor-nav visor-next`,onClick:qc,"aria-label":`Siguiente`},`›`)):b(``,!0),Uc.value.lat||Uc.value.lon?(e(),u(`div`,ys,[n[166]||=l(`svg`,{width:`12`,height:`12`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":`2`},[l(`path`,{d:`M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z`}),l(`circle`,{cx:`12`,cy:`10`,r:`3`})],-1),g(` `+C(Q(Uc.value.lat))+`, `+C(Q(Uc.value.lon))+` `,1),Uc.value.precision>0?(e(),u(`span`,bs,` ±`+C(Math.round(Uc.value.precision))+`m`,1)):b(``,!0)])):b(``,!0),Y.value.length>1?(e(),u(`span`,xs,C(P.value.pIdx+1)+` / `+C(Y.value.length),1)):b(``,!0)])):b(``,!0),Be.value?(e(),u(`div`,{key:2,class:`modal-overlay`,onClick:T(wl,[`self`])},[l(`div`,Ss,[l(`div`,{class:`modal-header`},[n[167]||=l(`h3`,null,`Subir documento al EDAN`,-1),l(`button`,{class:`btn-close`,onClick:wl,"aria-label":`Cerrar`},`×`)]),l(`div`,Cs,[l(`div`,ws,[n[168]||=l(`label`,{class:`required`},`Archivo (PDF)`,-1),l(`input`,{type:`file`,class:`form-input`,accept:`.pdf,application/pdf`,ref:`fileInput`,onChange:kl,required:``},null,544)]),l(`div`,Ts,[n[169]||=l(`label`,{class:`required`},`Nombre del documento`,-1),o(l(`input`,{"onUpdate:modelValue":n[2]||=e=>z.value.nombre=e,type:`text`,class:`form-input`,placeholder:`Ej. Acta de consolidación`,required:``},null,512),[[w,z.value.nombre]])]),l(`div`,Es,[n[171]||=l(`label`,{class:`required`},`Tipo de documento`,-1),o(l(`select`,{"onUpdate:modelValue":n[3]||=e=>z.value.idTipo=e,class:`form-input`,required:``},[n[170]||=l(`option`,{value:``},`Seleccionar tipo`,-1),(e(!0),u(p,null,m(He.value,t=>(e(),u(`option`,{key:Al(t),value:Al(t)},C(jl(t)),9,Ds))),128))],512),[[E,z.value.idTipo]])]),l(`div`,Os,[n[172]||=l(`label`,{class:`required`},`Fecha`,-1),o(l(`input`,{"onUpdate:modelValue":n[4]||=e=>z.value.fecha=e,type:`date`,class:`form-input`,required:``},null,512),[[w,z.value.fecha]])]),l(`div`,ks,[n[173]||=l(`label`,{class:`required`},`Observaciones`,-1),o(l(`textarea`,{"onUpdate:modelValue":n[5]||=e=>z.value.observaciones=e,class:`form-input form-input-italic`,rows:`2`,placeholder:`Ej. Documento firmado por el responsable municipal, contiene el acta de consolidación del EDAN...`,required:``},null,512),[[w,z.value.observaciones]])]),Ve.value?(e(),u(`p`,As,C(Ve.value),1)):b(``,!0)]),l(`div`,js,[l(`button`,{class:`btn btn-secondary`,onClick:wl},`Cancelar`),l(`button`,{class:`btn btn-primary`,disabled:!R.value||!z.value.nombre||!z.value.idTipo||!z.value.fecha||!z.value.observaciones||Ue.value,onClick:Pl},[Ue.value?(e(),u(`span`,Ns)):b(``,!0),g(` `+C(Ue.value?`Validando firma...`:`Subir`),1)],8,Ms)])])])):b(``,!0),We.value?(e(),u(`div`,{key:3,class:`modal-overlay`,onClick:T(Fl,[`self`])},[l(`div`,Ps,[l(`div`,{class:c([`confirm-icon`,Ll])},[B.value?.tipo===`con`?(e(),u(`svg`,Fs,[...n[174]||=[l(`path`,{d:`M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z`},null,-1),l(`path`,{d:`m9 12 2 2 4-4`},null,-1)]])):B.value?.tipo===`sin`?(e(),u(`svg`,Is,[...n[175]||=[l(`circle`,{cx:`12`,cy:`12`,r:`10`},null,-1),l(`line`,{x1:`12`,y1:`8`,x2:`12`,y2:`12`},null,-1),l(`line`,{x1:`12`,y1:`16`,x2:`12.01`,y2:`16`},null,-1)]])):(e(),u(`svg`,Ls,[...n[176]||=[l(`circle`,{cx:`12`,cy:`12`,r:`10`},null,-1),l(`path`,{d:`M12 8v4`},null,-1),l(`path`,{d:`M12 16h.01`},null,-1)]]))]),l(`h3`,Rs,C(Il()),1),l(`p`,zs,C(B.value?.detalle),1),B.value?.mensaje?(e(),u(`p`,Bs,C(B.value.mensaje),1)):b(``,!0),l(`div`,Vs,[l(`button`,{type:`button`,class:`btn btn-secondary`,onClick:Fl,disabled:L.value},`Cancelar`,8,Hs),l(`button`,{type:`button`,class:c([`btn`,B.value?.tipo===`con`?`btn-success`:`btn-primary`]),disabled:L.value,onClick:Ml},[L.value?(e(),u(`span`,Ws)):b(``,!0),g(` `+C(L.value?`Subiendo...`:B.value?.tipo===`error`?`Subir de todos modos`:`Subir`),1)],10,Us)])])])):b(``,!0),V.value.open?(e(),u(`div`,{key:4,class:`modal-overlay`,onClick:n[7]||=T(e=>V.value.open=!1,[`self`])},[l(`div`,Gs,[n[179]||=_(`<div class="confirm-icon" data-v-3cda5bb7><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-v-3cda5bb7><polyline points="3 6 5 6 21 6" data-v-3cda5bb7></polyline><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" data-v-3cda5bb7></path></svg></div><h3 class="confirm-title" data-v-3cda5bb7>¿Eliminar documento?</h3>`,2),l(`p`,Ks,[n[177]||=g(`Se eliminará `,-1),l(`strong`,null,C(V.value.nombre),1),n[178]||=g(`.`,-1)]),n[180]||=l(`p`,{class:`confirm-subtext`},`El archivo se eliminará permanentemente. Esta acción no se puede deshacer.`,-1),l(`div`,qs,[l(`button`,{type:`button`,class:`btn btn-secondary`,onClick:n[6]||=e=>V.value.open=!1},`Cancelar`),l(`button`,{type:`button`,class:`btn btn-danger`,disabled:Ge.value,onClick:bl},[Ge.value?(e(),u(`span`,Ys)):b(``,!0),g(` `+C(Ge.value?`Eliminando...`:`Eliminar`),1)],8,Js)])])])):b(``,!0),f(pe,{show:Ie.value,url:Le.value,nombre:Re.value,origen:`edan`,tipo:I.value?$c(I.value):``,meta:I.value?el(I.value):``,firma:I.value?nl(I.value):null,onClose:al,onVerFirma:n[8]||=e=>I.value&&sl(I.value)},null,8,[`show`,`url`,`nombre`,`tipo`,`meta`,`firma`]),ol.value?(e(),u(`div`,{key:5,class:`modal-overlay`,onClick:n[10]||=T(e=>ol.value=null,[`self`])},[l(`div`,Xs,[l(`div`,Zs,[n[181]||=l(`h3`,null,`Información de la firma digital`,-1),l(`button`,{class:`modal-close`,onClick:n[9]||=e=>ol.value=null,"aria-label":`Cerrar`},`×`)]),l(`div`,Qs,[l(`p`,$s,C(ml.value),1),l(`div`,ec,[l(`span`,{class:c([`firma-chip`,ll.value?`ok`:`bad`])},[(e(),u(`svg`,tc,[ll.value?(e(),u(`path`,nc)):b(``,!0),ll.value?(e(),u(`path`,rc)):b(``,!0),ll.value?b(``,!0):(e(),u(`circle`,ic)),ll.value?b(``,!0):(e(),u(`line`,ac)),ll.value?b(``,!0):(e(),u(`line`,oc))])),g(` `+C(ll.value?`Firma válida`:`Revisar firma`),1)],2),l(`span`,sc,`Firmas detectadas: `+C(ul.value),1),pl.value?(e(),u(`span`,cc,`Validado: `+C(pl.value),1)):b(``,!0)]),dl.value?(e(),u(`p`,lc,C(dl.value),1)):b(``,!0),fl.value?(e(),u(`div`,uc,[n[182]||=l(`span`,{class:`fl`},`Hash del documento`,-1),l(`code`,null,C(fl.value),1)])):b(``,!0),hl.value.length?b(``,!0):(e(),u(`div`,dc,`No hay información detallada de firmas registrada.`)),(e(!0),u(p,null,m(hl.value,(t,r)=>(e(),u(`div`,{key:r,class:`firma-card`},[l(`div`,fc,[l(`span`,pc,`Firma `+C(r+1),1),l(`span`,{class:c([`firma-estado`,gl(t)?`ok`:`bad`])},C(gl(t)?`Válida`:`Rechazada`),3)]),l(`div`,mc,[l(`div`,hc,[n[183]||=l(`span`,{class:`fl`},`Firmante`,-1),l(`span`,gc,C(t.certificado?.nombreSignatario||t.certificado?.nombre||`—`),1)]),l(`div`,_c,[n[184]||=l(`span`,{class:`fl`},`CI / NIT`,-1),l(`span`,vc,C(t.certificado?.ciSignatario||t.certificado?.ci||t.certificado?.nitSignatario||`—`),1)]),l(`div`,yc,[n[185]||=l(`span`,{class:`fl`},`Cargo`,-1),l(`span`,bc,C(t.certificado?.cargoSignatario||`—`),1)]),l(`div`,xc,[n[186]||=l(`span`,{class:`fl`},`Organización`,-1),l(`span`,Sc,C(t.certificado?.organizacionSignatario||`—`),1)]),l(`div`,Cc,[n[187]||=l(`span`,{class:`fl`},`Correo electrónico`,-1),l(`span`,wc,C(t.certificado?.correoElectronicoSignatario||t.certificado?.emailSignatario||`—`),1)]),l(`div`,Tc,[n[188]||=l(`span`,{class:`fl`},`Fecha de firma`,-1),l(`span`,Ec,C(t.fechaFirma?a(he)(t.fechaFirma):`—`),1)])]),l(`div`,Dc,[l(`span`,{class:c(_l(t.noModificado))},`No modificado`,2),l(`span`,{class:c(_l(t.cadenaConfianza))},`Cadena de confianza`,2),l(`span`,{class:c(_l(t.firmadoDuranteVigencia))},`Firmado en vigencia`,2),l(`span`,{class:c(_l(t.timeStamp))},`Sello de tiempo`,2)])]))),128))])])])):b(``,!0),Ke.value?(e(),u(`div`,{key:6,class:`modal-overlay`,onClick:n[12]||=T(e=>Ke.value=!1,[`self`])},[l(`div`,Oc,[n[191]||=_(`<div class="confirm-icon" data-v-3cda5bb7><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-v-3cda5bb7><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" data-v-3cda5bb7></path><polyline points="14 2 14 8 20 8" data-v-3cda5bb7></polyline></svg></div><h3 class="confirm-title" data-v-3cda5bb7>Primero elimina los PDFs</h3>`,2),l(`p`,kc,[n[189]||=g(`Este EDAN tiene `,-1),l(`strong`,null,C(F.value.length)+` documento(s) vinculado(s)`,1),n[190]||=g(`.`,-1)]),n[192]||=l(`p`,{class:`confirm-subtext`},`Para deshacer la consolidación debes eliminar primero los documentos PDF desde el panel "Documentos vinculados" (botón de papelera).`,-1),l(`div`,Ac,[l(`button`,{type:`button`,class:`btn btn-primary`,onClick:n[11]||=e=>Ke.value=!1},`Entendido`)])])])):b(``,!0),qe.value?(e(),u(`div`,{key:7,class:`modal-overlay`,onClick:n[14]||=T(e=>qe.value=!1,[`self`])},[l(`div`,jc,[n[195]||=_(`<div class="confirm-icon" data-v-3cda5bb7><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-v-3cda5bb7><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" data-v-3cda5bb7></path><path d="M3 3v5h5" data-v-3cda5bb7></path></svg></div><h3 class="confirm-title" data-v-3cda5bb7>¿Deshacer consolidación?</h3>`,2),l(`p`,Mc,[n[193]||=g(`Se eliminará el EDAN consolidado `,-1),l(`strong`,null,`#`+C(M.value.idEdan),1),n[194]||=g(`.`,-1)]),l(`p`,Nc,`Las `+C(W.value.length)+` localidades volverán a quedar disponibles para re-consolidarse. Esta acción no se puede deshacer.`,1),l(`div`,Pc,[l(`button`,{type:`button`,class:`btn btn-secondary`,onClick:n[13]||=e=>qe.value=!1},`Cancelar`),l(`button`,{type:`button`,class:`btn btn-danger`,disabled:H.value,onClick:Sl},[H.value?(e(),u(`span`,Ic)):b(``,!0),g(` `+C(H.value?`Deshaciendo...`:`Deshacer consolidación`),1)],8,Fc)])])])):b(``,!0),f(ye,{visible:Je.value,html:Ye.value,"nombre-archivo":Xe.value,"modo-prueba":Ze.value,onCerrar:Dl,onModoPruebaCambio:Ol},null,8,[`visible`,`html`,`nombre-archivo`,`modo-prueba`])])):ke.value?(e(),u(`div`,Lc,[...n[196]||=[l(`div`,{class:`loading-spinner`,style:{width:`40px`,height:`40px`}},null,-1)]])):(e(),u(`div`,Rc,[l(`p`,null,C(Ae.value||`EDAN no encontrado`),1)])),f(j,{modelValue:_e.value,"onUpdate:modelValue":n[15]||=e=>_e.value=e,pages:Oe.value,sistema:`Consolidado, firmas y aprobaciones`,perfil:Te.value,badge:`MUNICIPAL`,"portada-sub":`Guía del documento oficial y su cadena de aprobación`,accent:`#0891B2`,"anchor-id":`edan-consol-manual`,titulo:`Manual del EDAN consolidado`,"titulo-line1":`Manual del EDAN`,"titulo-line2":`consolidado`},null,8,[`modelValue`,`pages`,`perfil`])],64))}}),[[`__scopeId`,`data-v-3cda5bb7`]]);export{Bc as default};