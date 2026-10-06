import client from './client'
import { extraerData } from './env'

/* Auth SIN-B — POST /api/v2/auth/login (público) + GET /api/v2/auth/mis-permisos (JWT). */

export interface LoginDataSinb {
  access_token: string
  token_type?: string
  user_id: number
  usuario: string
  nombre: string
  rol?: string
  id_rol?: number
  permisos?: string
  activo?: boolean
  [k: string]: any
}

/** POST /auth/login — { usuario, contrasena } → envolvente con data.access_token. */
export async function login(usuario: string, contrasena: string): Promise<LoginDataSinb> {
  const res = await client.post('/auth/login', { usuario, contrasena })
  const data = extraerData<LoginDataSinb>(res.data)
  const token = data?.access_token || (res.data as any)?.access_token
  if (!token) throw new Error('No se recibio token de autenticacion del servidor')
  return { ...data, access_token: token }
}

/** GET /auth/mis-permisos — permisos del usuario autenticado según su rol. */
export async function misPermisos(): Promise<any> {
  const res = await client.get('/auth/mis-permisos')
  return extraerData(res.data)
}
