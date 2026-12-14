/* ═══════════════════════════════════════════════════════════════════
   ENTORNO ACTIVO — CAMBIA SOLO AQUÍ
   ─────────────────────────────────────────────────────────────────────
   'prod' → https://sinagersat.defensacivil.gob.bo
   'dev'  → https://api.climbat.net
   Afecta build/producción y también el proxy de `npm run dev`
   (salvo que VITE_DEV_API_TARGET esté definido en .env.development).
   ═══════════════════════════════════════════════════════════════════ */
export type ApiEnv = 'prod' | 'dev'

export const API_ENV: ApiEnv = 'prod'

export const HOSTS: Record<ApiEnv, string> = {
  prod: 'https://sinagersat.defensacivil.gob.bo',
  dev: 'https://api.climbat.net',
}

export const API_HOST = HOSTS[API_ENV]
