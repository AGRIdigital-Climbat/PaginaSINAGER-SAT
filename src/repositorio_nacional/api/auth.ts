import client from './client'
import { extraerData } from './env'

export interface LoginDataRepo {
  access_token: string
  token_type?: string
  user_id: number
  usuario: string
  nombre: string
  rol?: string
  id_rol?: number
  permisos?: string
  activo?: boolean
  departamento?: { id: number; nombre?: string } | null
  provincia?: { id: number; nombre?: string } | null
  municipio?: { id: number; nombre?: string } | null
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  comunidad?: string | null
  [k: string]: any
}

export async function login(usuario: string, contrasena: string): Promise<LoginDataRepo> {
  const cfg = {
    headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
    // @ts-ignore
    cache: 'no-store'
  }
  let intento = 0
  while (true) {
    intento++
    const res = await client.post('/auth/login', { usuario, contrasena }, cfg)
    const d = extraerData<LoginDataRepo>(res.data)
    const tok = d?.access_token || (res.data as any)?.access_token || (d as any)?.data?.access_token
    if (tok) return { ...d, access_token: tok }
    if (intento >= 2) {
      const msg = res.data?.success === false && (res.data?.message || res.data?.detail)
        ? String(res.data.message || res.data.detail)
        : 'No se recibió token de autenticación del servidor'
      throw new Error(msg)
    }
  }
}

export async function misPermisos(): Promise<any> {
  const res = await client.get('/auth/mis-permisos')
  return extraerData(res.data)
}
