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

/** POST /auth/login — { usuario, contrasena } → envolvente con data.access_token.
    Siempre fresco: sin JWT viejo, sin cache del navegador y con 1 reintento
    si el servidor responde 200 pero sin token. */
export async function login(usuario: string, contrasena: string): Promise<LoginDataSinb> {
  const cfg = {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache'
    },
    // @ts-ignore — evita que un adapter cachee la respuesta
    cache: 'no-store'
  }

  let res: any = null
  let intento = 0
  while (true) {
    intento++
    res = await client.post('/auth/login', { usuario, contrasena }, cfg)
    const d = extraerData<LoginDataSinb>(res.data)
    const tok = d?.access_token || (res.data as any)?.access_token || (d as any)?.data?.access_token
    if (tok) return { ...d, access_token: tok }
    if (intento >= 2) {
      const msg = res.data?.success === false && (res.data?.message || res.data?.detail)
        ? String(res.data.message || res.data.detail)
        : 'No se recibio token de autenticacion del servidor'
      throw new Error(msg)
    }
    // 200 sin token → respuesta incompleta/cacheada: se reintenta una vez.
  }
}

/** GET /auth/mis-permisos — permisos del usuario autenticado según su rol. */
export async function misPermisos(): Promise<any> {
  const res = await client.get('/auth/mis-permisos')
  return extraerData(res.data)
}
