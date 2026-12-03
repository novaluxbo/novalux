// src/lib/auth.js
import { createClient } from '@/lib/supabase/server'

export async function obtenerUsuarioAutenticado() {
    const supabase = await createClient()

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    if (authError || !authUser) return null

    const { data: usuario, error: userError } = await supabase
        .from('usuarios')
        .select(`
            *,
            roles:rol_id (id, nombre, descripcion),
            sucursales:sucursal_id (id, nombre, direccion, telefono)
        `)
        .eq('auth_id', authUser.id)
        .eq('activo', true)
        .single()

    if (userError || !usuario) return null

    return { authUser, usuario }
}

export async function obtenerUsuario() {
    const result = await obtenerUsuarioAutenticado()
    return result?.usuario || null
}