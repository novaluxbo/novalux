// src/lib/permisos.js
import { createClient } from '@/lib/supabase/server'

// rolId es opcional: si ya lo tienes, se evita volver a consultar `usuarios`
export async function obtenerPermisosEfectivos(usuarioId, rolId = null) {
    const supabase = await createClient()

    if (rolId == null) {
        const { data: usuario, error } = await supabase
            .from('usuarios')
            .select('rol_id')
            .eq('id', usuarioId)
            .eq('activo', true)
            .single()

        if (error || !usuario) return []
        rolId = usuario.rol_id
    }

    // Las dos consultas son independientes: se piden en paralelo
    const [rol, propios] = await Promise.all([
        supabase
            .from('rol_permisos')
            .select('permisos:permiso_id (codigo)')
            .eq('rol_id', rolId),
        supabase
            .from('usuario_permisos')
            .select('permitido, permisos:permiso_id (codigo)')
            .eq('usuario_id', usuarioId),
    ])

    // Si una falla, no entregar permisos a medias (podría ignorar una restricción)
    const error = rol.error || propios.error
    if (error) throw new Error(`Error obteniendo permisos: ${error.message}`)

    const efectivos = new Set(
        (rol.data || []).map((rp) => rp.permisos?.codigo).filter(Boolean)
    )

    for (const o of propios.data || []) {
        const codigo = o.permisos?.codigo
        if (!codigo) continue
        if (o.permitido) efectivos.add(codigo)
        else efectivos.delete(codigo)
    }

    return Array.from(efectivos)
}

export async function tienePermiso(usuarioId, codigo) {
    const permisos = await obtenerPermisosEfectivos(usuarioId)
    return permisos.includes(codigo)
}

export async function tieneAlgunPermiso(usuarioId, codigos) {
    const permisos = await obtenerPermisosEfectivos(usuarioId)
    return codigos.some((c) => permisos.includes(c))
}