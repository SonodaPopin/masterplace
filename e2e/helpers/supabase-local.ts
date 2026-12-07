import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const env = loadEnv('e2e', '.', 'VITE_')

const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY

export function crearClienteLocal() {
  if (url !== 'http://127.0.0.1:54321') {
    throw new Error('Se requiere Supabase local.')
  }

  if (!key) {
    throw new Error('Falta la clave publica de Supabase.')
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
