import client from './client'
import { extraerData } from './env'

/* ═══ Usuarios / perfil (C12) — spec v2:
   GET /api/v2/usuarios/{id}              Obtener Usuario (UsuarioResponse)
   PUT /api/v2/usuarios/{id}              Editar perfil (PerfilUpdate — SIN
                                          contraseña/rol/estado) */

export interface PerfilUpdate {
  nombre?: string | null
  celular?: string | null
  carnet?: string | null
  comunidad?: string | null
  correo?: string | null
  cargo?: string | null
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
}

/** GET /usuarios/{id} — ficha del usuario. */
export async function obtenerUsuario(id: number | string) {
  const res = await client.get(`/usuarios/${id}`)
  return extraerData(res.data)
}

/** PUT /usuarios/{id} — actualiza solo datos personales y geografía. */
export async function actualizarPerfil(id: number | string, body: PerfilUpdate) {
  const res = await client.put(`/usuarios/${id}`, body)
  return extraerData(res.data)
}
