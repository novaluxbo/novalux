// src/lib/permisos.js
import { createClient } from '@/lib/supabase/server'

export async function obtenerPermisosEfectivos(usuarioId) {
    const supabase = await createClient()

    const { data: usuario, error: userError } = await supabase
        .from('usuarios')
        .select('rol_id')
        .eq('id', usuarioId)
        .eq('activo', true)
        .single()

    if (userError || !usuario) return []

    const { data: rolPermisos } = await supabase
        .from('rol_permisos')
        .select('permisos:permiso_id (codigo)')
        .eq('rol_id', usuario.rol_id)

    const permisosRol = new Set(
        (rolPermisos || []).map(rp => rp.permisos?.codigo).filter(Boolean)
    )

    const { data: overrides } = await supabase
        .from('usuario_permisos')
        .select('permitido, permisos:permiso_id (codigo)')
        .eq('usuario_id', usuarioId)

    const permisosEfectivos = new Set(permisosRol)
    for (const o of overrides || []) {
        const codigo = o.permisos?.codigo
        if (!codigo) continue
        if (o.permitido) permisosEfectivos.add(codigo)
        else permisosEfectivos.delete(codigo)
    }

    return Array.from(permisosEfectivos)
}

export async function tienePermiso(usuarioId, codigo) {
    const permisos = await obtenerPermisosEfectivos(usuarioId)
    return permisos.includes(codigo)
}

export async function tieneAlgunPermiso(usuarioId, codigos) {
    const permisos = await obtenerPermisosEfectivos(usuarioId)
    return codigos.some(c => permisos.includes(c))
}