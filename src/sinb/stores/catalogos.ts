import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as shared from '../api/shared'
import { mensajeError } from '../api/env'
import type { Departamento, Provincia, Municipio, Comunidad } from '../types'

/* Catálogo de territorio del SIN-B (cascada Depto → Prov → Mun → Comunidad)
   sobre /api/v2/shared/* — espejo de src/stores/catalogos.ts de EDAN pero INDEPENDIENTE. */

export const useCatalogosStore = defineStore('sinb-catalogos', () => {
  const departamentos = ref<Departamento[]>([])
  const provincias = ref<Provincia[]>([])
  const municipios = ref<Municipio[]>([])
  const comunidades = ref<Comunidad[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function fetchDepartamentos(force = false) {
    if (departamentos.value.length && !force) return
    cargando.value = true
    error.value = null
    try {
      departamentos.value = await shared.getDepartamentos()
    } catch (e: any) {
      error.value = mensajeError(e)
    } finally {
      cargando.value = false
    }
  }

  async function fetchProvincias(idDepartamento: number) {
    provincias.value = []
    municipios.value = []
    if (!idDepartamento) return
    cargando.value = true
    error.value = null
    try {
      provincias.value = await shared.getProvincias(idDepartamento)
    } catch (e: any) {
      error.value = mensajeError(e)
    } finally {
      cargando.value = false
    }
  }

  async function fetchMunicipios(idProvincia: number, idDepartamento: number) {
    municipios.value = []
    if (!idProvincia || !idDepartamento) return
    cargando.value = true
    error.value = null
    try {
      municipios.value = await shared.getMunicipios(idProvincia, idDepartamento)
    } catch (e: any) {
      error.value = mensajeError(e)
    } finally {
      cargando.value = false
    }
  }

  async function fetchComunidades(idMunicipio?: number) {
    comunidades.value = []
    cargando.value = true
    error.value = null
    try {
      comunidades.value = await shared.getComunidades(idMunicipio ? { id_municipio: idMunicipio, limit: 200 } : { limit: 200 })
    } catch (e: any) {
      error.value = mensajeError(e)
    } finally {
      cargando.value = false
    }
  }

  /** Precarga la cascada para el alcance de un rol (departamento/municipio). */
  async function precargarAlcance(idDepartamento?: number | null, idProvincia?: number | null) {
    await fetchDepartamentos()
    if (idDepartamento) {
      await fetchProvincias(idDepartamento)
      if (idProvincia) await fetchMunicipios(idProvincia, idDepartamento)
    }
  }

  function limpiar() {
    provincias.value = []
    municipios.value = []
    comunidades.value = []
  }

  return {
    departamentos, provincias, municipios, comunidades, cargando, error,
    fetchDepartamentos, fetchProvincias, fetchMunicipios, fetchComunidades,
    precargarAlcance, limpiar
  }
})
