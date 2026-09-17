import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  Departamento,
  Provincia,
  Municipio,
  TipoEvento,
  Estado,
  Rol,
  TipoLocalidad,
  CultivoCatalogo,
  PecuarioCatalogo,
  GrupoEtarioCatalogo,
  GrupoVulnerableCatalogo
} from '../types'
import { catalogosService } from '../api/catalogos'

export const useCatalogosStore = defineStore('catalogos', () => {
  const departamentos = ref<Departamento[]>([])
  const provincias = ref<Provincia[]>([])
  const municipios = ref<Municipio[]>([])
  const tiposEvento = ref<TipoEvento[]>([])
  const tiposLocalidad = ref<TipoLocalidad[]>([])
  const cultivos = ref<CultivoCatalogo[]>([])
  const pecuario = ref<PecuarioCatalogo[]>([])
  const gruposEtarios = ref<GrupoEtarioCatalogo[]>([])
  const gruposVulnerables = ref<GrupoVulnerableCatalogo[]>([])
  const estados = ref<Estado[]>([])
  const roles = ref<Rol[]>([])

  const porNombre = (a: { nombre?: string }, b: { nombre?: string }) =>
    String(a.nombre ?? '').localeCompare(String(b.nombre ?? ''), 'es')

  const isLoadingDepartamentos = ref(false)
  const isLoadingProvincias = ref(false)
  const isLoadingMunicipios = ref(false)
  const isLoadingCatalogs = ref(false)

  async function fetchDepartamentos() {
    isLoadingDepartamentos.value = true
    try {
      departamentos.value = [...(await catalogosService.getDepartamentos())].sort(porNombre)
    } catch {
      departamentos.value = []
    } finally {
      isLoadingDepartamentos.value = false
    }
  }

  async function fetchProvincias(idDepartamento: number) {
    isLoadingProvincias.value = true
    provincias.value = []
    municipios.value = []
    try {
      provincias.value = [...(await catalogosService.getProvincias(idDepartamento))].sort(porNombre)
    } catch {
      provincias.value = []
    } finally {
      isLoadingProvincias.value = false
    }
  }

  async function fetchMunicipios(idProvincia: number, idDepartamento: number) {
    isLoadingMunicipios.value = true
    municipios.value = []
    try {
      municipios.value = [...(await catalogosService.getMunicipios(idProvincia, idDepartamento))].sort(porNombre)
    } catch {
      municipios.value = []
    } finally {
      isLoadingMunicipios.value = false
    }
  }

  async function fetchCatalogs() {
    isLoadingCatalogs.value = true
    try {
      const [tipos, eds, rolesList] = await Promise.all([
        catalogosService.getTiposEvento(),
        catalogosService.getEstados(),
        catalogosService.getRoles()
      ])
      tiposEvento.value = [...tipos].sort(porNombre)
      estados.value = eds
      roles.value = rolesList
    } catch {
    } finally {
      isLoadingCatalogs.value = false
    }
  }

  async function fetchRoles() {
    try {
      roles.value = await catalogosService.getRoles()
    } catch {
      roles.value = []
    }
  }

  async function fetchTiposLocalidad() {
    try {
      tiposLocalidad.value = await catalogosService.getTiposLocalidad()
    } catch {
      tiposLocalidad.value = []
    }
  }

  async function fetchCultivos() {
    try {
      cultivos.value = await catalogosService.getCultivos()
    } catch {
      cultivos.value = []
    }
  }

  async function fetchPecuario() {
    try {
      pecuario.value = await catalogosService.getPecuario()
    } catch {
      pecuario.value = []
    }
  }

  async function fetchGruposEtarios() {
    try {
      gruposEtarios.value = await catalogosService.getGruposEtarios()
    } catch {
      gruposEtarios.value = []
    }
  }

  async function fetchGruposVulnerables() {
    try {
      gruposVulnerables.value = await catalogosService.getGruposVulnerables()
    } catch {
      gruposVulnerables.value = []
    }
  }

  function getEstadoNombre(id: number): string {
    return estados.value.find(e => e.id_estado === id)?.nombre || 'Desconocido'
  }

  function getTipoEventoNombre(id: number): string {
    return tiposEvento.value.find(t => t.id_tipo_evento === id)?.nombre || 'Desconocido'
  }

  return {
    departamentos, provincias, municipios, tiposEvento, tiposLocalidad,
    cultivos, pecuario, gruposEtarios, gruposVulnerables,
    estados, roles,
    isLoadingDepartamentos, isLoadingProvincias, isLoadingMunicipios, isLoadingCatalogs,
    fetchDepartamentos, fetchProvincias, fetchMunicipios, fetchCatalogs, fetchRoles,
    fetchTiposLocalidad, fetchCultivos, fetchPecuario, fetchGruposEtarios, fetchGruposVulnerables,
    getEstadoNombre, getTipoEventoNombre
  }
})
