// src/lib/supabase/admin.js
// SOLO SERVIDOR (rutas /api). Nunca lo importes desde un componente "use client".
import { createClient } from '@supabase/supabase-js'

export function createAdminClient() {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en el servidor')

    return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
        auth: { autoRefreshToken: false, persistSession: false },
    })
}
