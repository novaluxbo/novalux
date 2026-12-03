// src/app/api/roles/[id]/permisos/route.js
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { obtenerUsuarioAutenticado } from '@/lib/auth'
import { tienePermiso } from '@/lib/permisos'
import { registrarAuditoria } from '@/lib/auditoria'

// GET: devuelve todos los permisos del catálogo + cuáles tiene el rol
export async function GET(request, { params }) {
    const auth = await obtenerUsuarioAutenticado()
    if (!auth) {
        return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const puedeLeer = await tienePermiso(auth.usuario.id, 'roles.leer')
    if (!puedeLeer) {
        return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const { id } = await params
    const rolId = parseInt(id)
    const supabase = await createClient()

    const { data: rol, error: rolError } = await supabase
        .from('roles')
        .select('id, nombre, descripcion, es_sistema')
        .eq('id', rolId)
        .single()

    if (rolError || !rol) {
        return NextResponse.json({ error: 'Rol no encontrado' }, { status: 404 })
    }

    const { data: todosPermisos, error: permisosError } = await supabase
        .from('permisos')
        .select('id, codigo, nombre, modulo, accion, orden')
        .order('modulo', { ascending: true })
        .order('orden', { ascending: true })

    if (permisosError) {
        return NextResponse.json({ error: 'Error cargando permisos' }, { status: 500 })
    }

    const { data: rolPermisos, error: rpError } = await supabase
        .from('rol_permisos')
        .select('permiso_id')
        .eq('rol_id', rolId)

    if (rpError) {
        return NextResponse.json({ error: 'Error cargando rol_permisos' }, { status: 500 })
    }

    const asignados = new Set((rolPermisos || []).map(rp => rp.permiso_id))

    const porModulo = {}
    for (const p of todosPermisos || []) {
        if (!porModulo[p.modulo]) porModulo[p.modulo] = []
        porModulo[p.modulo].push({
            ...p,
            asignado: asignados.has(p.id),
        })
    }

    return NextResponse.json({
        rol,
        permisosPorModulo: porModulo,
        totalAsignados: asignados.size,
    })
}

// PUT: guarda los permisos del rol (reemplaza todo)
export async function PUT(request, { params }) {
    const auth = await obtenerUsuarioAutenticado()
    if (!auth) {
        return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const puedeEditar = await tienePermiso(auth.usuario.id, 'roles.editar')
    if (!puedeEditar) {
        return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const { id } = await params
    const rolId = parseInt(id)
    const body = await request.json()
    const { permisoIds } = body

    if (!Array.isArray(permisoIds)) {
        return NextResponse.json({ error: 'permisoIds debe ser un array' }, { status: 400 })
    }

    const supabase = await createClient()

    // No permitir editar roles de sistema
    const { data: rol } = await supabase
        .from('roles')
        .select('es_sistema')
        .eq('id', rolId)
        .single()

    if (rol?.es_sistema) {
        return NextResponse.json(
            { error: 'No se puede editar un rol de sistema' },
            { status: 403 }
        )
    }

    // ✅ Capturar permisos anteriores (para auditoría)
    const { data: permisosAnteriores } = await supabase
        .from('rol_permisos')
        .select('permiso_id')
        .eq('rol_id', rolId)

    const idsAnteriores = (permisosAnteriores || []).map(p => p.permiso_id)

    // 1. Borrar todos los permisos actuales del rol
    const { error: deleteError } = await supabase
        .from('rol_permisos')
        .delete()
        .eq('rol_id', rolId)

    if (deleteError) {
        return NextResponse.json({ error: 'Error borrando permisos' }, { status: 500 })
    }

    // 2. Insertar los nuevos
    if (permisoIds.length > 0) {
        const filas = permisoIds.map(pid => ({ rol_id: rolId, permiso_id: pid }))
        const { error: insertError } = await supabase
            .from('rol_permisos')
            .insert(filas)

        if (insertError) {
            return NextResponse.json({ error: 'Error insertando permisos' }, { status: 500 })
        }
    }

    // ✅ Auditoría: registrar el cambio
    await registrarAuditoria({
        tablaAfectada: 'rol_permisos',
        registroId: rolId,
        accion: 'actualizar',
        datosAnteriores: { permiso_ids: idsAnteriores },
        datosNuevos: { permiso_ids: permisoIds },
        usuarioId: auth.usuario.id,
    })

    return NextResponse.json({ ok: true, total: permisoIds.length })
}