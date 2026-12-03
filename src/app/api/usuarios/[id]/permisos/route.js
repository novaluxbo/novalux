// src/app/api/usuarios/[id]/permisos/route.js
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { obtenerUsuarioAutenticado } from '@/lib/auth'
import { tienePermiso } from '@/lib/permisos'

export async function GET(request, { params }) {
    const auth = await obtenerUsuarioAutenticado()
    if (!auth) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    if (!(await tienePermiso(auth.usuario.id, 'usuarios.permisos'))) {
        return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const { id } = await params
    const usuarioId = parseInt(id)
    const supabase = await createClient()

    // 1. Usuario + rol
    const { data: usuario, error: userError } = await supabase
        .from('usuarios')
        .select(`
            id, nombre, email, rol_id, activo,
            roles:rol_id (id, nombre, descripcion)
        `)
        .eq('id', usuarioId)
        .single()

    if (userError || !usuario) {
        return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    // 2. Todos los permisos
    const { data: todosPermisos } = await supabase
        .from('permisos')
        .select('id, codigo, nombre, modulo, accion, orden')
        .order('modulo')
        .order('orden')

    // 3. Permisos del rol
    const { data: rolPermisos } = await supabase
        .from('rol_permisos')
        .select('permiso_id')
        .eq('rol_id', usuario.rol_id)

    const idsRol = new Set((rolPermisos || []).map(rp => rp.permiso_id))

    // 4. Overrides del usuario
    const { data: overrides } = await supabase
        .from('usuario_permisos')
        .select('permiso_id, permitido')
        .eq('usuario_id', usuarioId)

    const overrideMap = new Map((overrides || []).map(o => [o.permiso_id, o.permitido]))

    // 5. Armar estado efectivo por permiso
    const permisosConEstado = (todosPermisos || []).map(p => {
        const heredado = idsRol.has(p.id)
        const override = overrideMap.has(p.id) ? overrideMap.get(p.id) : null
        let estado = 'heredado'
        if (override === true) estado = 'grant'
        else if (override === false) estado = 'revoke'
        else if (!heredado) estado = 'no-tiene'

        const efectivo = override !== null ? override : heredado

        return { ...p, heredado, override, estado, efectivo }
    })

    // 6. Agrupar por módulo
    const porModulo = {}
    for (const p of permisosConEstado) {
        if (!porModulo[p.modulo]) porModulo[p.modulo] = []
        porModulo[p.modulo].push(p)
    }

    return NextResponse.json({
        usuario,
        permisosPorModulo: porModulo,
    })
}

export async function PUT(request, { params }) {
    const auth = await obtenerUsuarioAutenticado()
    if (!auth) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    if (!(await tienePermiso(auth.usuario.id, 'usuarios.permisos'))) {
        return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const { id } = await params
    const usuarioId = parseInt(id)
    const body = await request.json()
    const { overrides } = body

    if (!Array.isArray(overrides)) {
        return NextResponse.json({ error: 'overrides debe ser array' }, { status: 400 })
    }

    const supabase = await createClient()

    // Borrar overrides actuales
    const { error: delError } = await supabase
        .from('usuario_permisos')
        .delete()
        .eq('usuario_id', usuarioId)

    if (delError) return NextResponse.json({ error: 'Error borrando overrides' }, { status: 500 })

    // Insertar nuevos
    if (overrides.length > 0) {
        const filas = overrides.map(o => ({
            usuario_id: usuarioId,
            permiso_id: o.permiso_id,
            permitido: o.permitido,
        }))
        const { error: insError } = await supabase
            .from('usuario_permisos')
            .insert(filas)

        if (insError) return NextResponse.json({ error: 'Error insertando overrides' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, total: overrides.length })
}