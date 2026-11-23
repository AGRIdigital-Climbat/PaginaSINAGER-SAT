<template>
  <!--
    Espejo de `EdanSeccionInstruction`
    (temp-apprea/lib/screens/role_screens/resp/edan/edan_section_instruction.dart).

    Ojo con las diferencias respecto a la versión anterior de la web:
      1. el texto `instruccion` en Flutter **no se pinta** (`build` de
         `edan_section_instruction.dart:24-116`), pero acá **sí se conserva**
         visible: criterio "funcionalidad primero" (ver comentario en el
         template). Sigue sirviendo además de fallback de la guía
         (`edan_form_wizard.dart:1461`).
      2. el estado ahora se deriva: `Completada` / `Pendiente`
         (`edan_form_wizard.dart:1440-1443`), no un literal fijo.
    El número de página tampoco aparece aquí: en Flutter lo lleva el indicador
    de pasos ("Paso N de M"); la tarjeta lleva el **icono** de la sección.
  -->
  <div class="ws-instruction">
    <div class="ws-top">
      <span v-if="icono" class="ws-icono" v-html="icono"></span>
      <span class="ws-titulo">{{ titulo }}</span>
    </div>

    <!--
      Criterio acordado: **funcionalidad primero, diseño lo más parecido**.
      En Flutter este texto no se pinta, pero ocultarlo empeora el llenado del
      formulario, así que se conserva visible (es la única desviación respecto
      de `EdanSeccionInstruction` y es intencional).
    -->
    <p v-if="instruccion" class="ws-instruccion">{{ instruccion }}</p>

    <div v-if="hayFilaInferior" class="ws-bottom">
      <span class="ws-badge" :class="completada ? 'is-done' : 'is-pending'">
        {{ completada ? 'Completada' : 'Pendiente' }}
      </span>
      <span class="ws-spacer"></span>
      <button v-if="ayudaVisible" type="button" class="ws-ayuda" @click="ayudaAbierta = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M11 18h2v-2h-2v2z" />
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z" />
        </svg>
        Ayuda
      </button>
    </div>

    <WizardAyuda v-model:visible="ayudaAbierta" :titulo="tituloAyuda" :consejos="consejos" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import WizardAyuda from './WizardAyuda.vue'
import {
  AYUDAS_HABILITADAS,
  consejosDePagina,
  tituloAyudaDePagina
} from '../../utils/edanAyudas'

const props = withDefaults(
  defineProps<{
    /** Clave del paso (`datos`, `salud`, `vivienda`, …): indexa la guía. */
    pagina: string
    titulo: string
    /** Texto de instrucción: NO se pinta; es el fallback de la guía. */
    instruccion?: string
    /** SVG completo (salida de `S(...)`) con el icono de la sección. */
    icono?: string
    completada?: boolean
  }>(),
  { instruccion: '', icono: '', completada: false }
)

const ayudaAbierta = ref(false)

const ayudaVisible = computed(
  () => AYUDAS_HABILITADAS && !!props.instruccion
)

/** Flutter pinta la fila inferior solo si hay estado o ayuda
 *  (`edan_section_instruction.dart:55`); acá siempre hay al menos una. */
const hayFilaInferior = computed(() => true)

const tituloAyuda = computed(() => tituloAyudaDePagina(props.pagina, props.titulo))
const consejos = computed(() => consejosDePagina(props.pagina, props.instruccion))
</script>

<style scoped>
/* Container: padding 16, fondo primary 6%, borde primary 20%, radio 12
 * (edan_section_instruction.dart:26-33). */
.ws-instruction {
  width: 100%;
  padding: 16px;
  background: rgba(37, 99, 235, 0.06);
  border: 1px solid rgba(37, 99, 235, 0.2);
  border-radius: 12px;
}

/* Fila 1: icono 22 + 12 + título 14/w700 en color primario (:38-52). */
.ws-top {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ws-icono {
  display: inline-flex;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  color: var(--primary);
}
.ws-icono :deep(svg) {
  width: 22px;
  height: 22px;
}
.ws-titulo {
  font-size: 14px;
  font-weight: 700;
  color: var(--primary);
  line-height: 1.35;
}

/* Texto de instrucción visible (ver comentario en el template). */
.ws-instruccion {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--gray-600, #475569);
}

/* Fila 2: estado a la izquierda, Ayuda a la derecha (:56-112). */
.ws-bottom {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}
.ws-spacer { flex: 1; }

/* Badge: padding 8×3, radio 20, 10/w600 blanco; verde al completar (:61-76). */
.ws-badge {
  padding: 3px 8px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
}
.ws-badge.is-done { background: #4caf50; }
.ws-badge.is-pending { background: var(--primary); }

/* Botón Ayuda: pill #2563EB, icono 16 + "Ayuda" 12/w700, padding 12×7 (:80-110). */
.ws-ayuda {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: none;
  border-radius: 20px;
  background: #2563eb;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.45);
}
.ws-ayuda:hover { background: #1d4ed8; }
.ws-ayuda:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }
</style>
