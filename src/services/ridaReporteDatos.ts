import { ridaService } from '../api/rida'
import { ridaEventosService } from '../api/ridaEventos'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import type {
  DatosComunidad,
  DatosEventoMunicipio
} from './ridaPdfMake'
import type { EventoRida, FormularioRida, LocalidadEvento, Necesidad } from '../types/rida'

/**
 * Carga de datos para los reportes RIDA (formulario / comunidad / municipio).
 * Las familias vienen embebidas en `GET /rida/formularios/{id}` (el endpoint
 * `/familias` responde 500, RIDA_FRONTEND.md §11.4) y las necesidades se traen
 * completas con `todos: true`. Todo tolerante: una comunidad que falla se
 * omite, no rompe el reporte.
 */

/** Datos completos de una comunidad: formulario (con familias) + necesidades. */
export async function cargarComunidad(idFormulario: number): Promise<DatosComunidad | null> {
  try {
    const formulario: FormularioRida = await ridaService.obtenerFormulario(idFormulario)
    let necesidades: Necesidad[] = []
    try {
      const lote = await ridaNecesidadesService.listarPorFormularioPaginado(idFormulario, { todos: true })
      necesidades = lote.rows
    } catch {
      necesidades = []
    }
    return { formulario, familias: formulario.familias || [], necesidades }
  } catch {
    return null
  }
}

/** Localidades de un evento: las embebidas o las del endpoint propio. */
export async function localidadesDe(evento: EventoRida): Promise<LocalidadEvento[]> {
  if (evento.localidades?.length) return evento.localidades
  try {
    return await ridaEventosService.listarLocalidades(evento.idEventoRida)
  } catch {
    return []
  }
}

/** Comunidades de un evento: un formulario por localidad, en paralelo. */
export async function comunidadesDeEvento(evento: EventoRida): Promise<DatosComunidad[]> {
  const locs = await localidadesDe(evento)
  const ids = Array.from(new Set(locs.map((l) => l.idFormulario).filter((x): x is number => x != null)))
  const res = await Promise.all(ids.map((id) => cargarComunidad(id)))
  return res.filter((c): c is DatosComunidad => c != null)
}

/** Agrupa eventos por tipo de evento (el orden de llegada se conserva). */
export function gruposPorTipo(
  eventosConComunidades: { evento: EventoRida; comunidades: DatosComunidad[] }[]
): { tipo: string; eventos: DatosEventoMunicipio[] }[] {
  const mapa = new Map<string, DatosEventoMunicipio[]>()
  for (const x of eventosConComunidades) {
    const tipo = String(x.evento.tipoEvento?.nombre || 'Sin tipo de evento')
    const lista = mapa.get(tipo) ?? []
    lista.push({ evento: x.evento, comunidades: x.comunidades })
    mapa.set(tipo, lista)
  }
  return Array.from(mapa.entries()).map(([tipo, eventos]) => ({ tipo, eventos }))
}
