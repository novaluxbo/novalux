// src/app/api/usuarios/route.js  (crear usuario: Auth + tabla usuarios)
import { NextResponse } from 'next/server'
import { exigirAdmin } from '@/lib/adminGuard'
import { createAdminClient } from '@/lib/supabase/admin'
import { validarNuevo, emailPara, escaparILike, USUARIOS_SELECT } from '@/lib/usuariosApi'

const fallo = (mensaje, status = 400) => NextResponse.json({ error: mensaje }, { status })

export async function POST(request) {
    const guard = await exigirAdmin()
    if (guard.error) return guard.error

    let body
    try { body = await request.json() } catch { return fallo('Solicitud inválida') }

    const v = validarNuevo(body)
    if (v.error) return fallo(v.error)
    const d = v.datos

    let admin
    try { admin = createAdminClient() } catch (e) {
        console.error(e.message)
        return fallo('El servidor no está configurado para crear usuarios', 500)
    }

    // Rol y sucursal
    const { data: rol } = await admin.from('roles').select('id, nombre').eq('id', d.rol_id).maybeSingle()
    if (!rol) return fallo('El rol no existe')
    const esAdmin = rol.nombre?.toLowerCase() === 'admin'
    const sucursal_id = esAdmin ? null : d.sucursal_id
    if (!esAdmin && !sucursal_id) return fallo('Seleccione una sucursal')
    if (sucursal_id) {
        const { data: suc } = await admin.from('sucursales').select('id').eq('id', sucursal_id).maybeSingle()
        if (!suc) return fallo('La sucursal no existe')
    }

    // El login es por nombre: no puede repetirse
    const { data: repetido } = await admin
        .from('usuarios').select('id').ilike('nombre', escaparILike(d.nombre)).limit(1)
    if (repetido?.length) return fallo('Ya existe un usuario con ese nombre', 409)

    const email = d.email || emailPara(d.nombre, process.env.USUARIOS_EMAIL_DOMINIO || 'usuarios.interno')

    const { data: creado, error: authError } = await admin.auth.admin.createUser({
        email,
        password: d.clave,
        email_confirm: true,
        user_metadata: { nombre: d.nombre },
        ...(d.activo ? {} : { ban_duration: '876000h' }),
    })
    if (authError || !creado?.user) {
        const msg = authError?.message || ''
        if (/already|registered|exists/i.test(msg)) return fallo('Ese correo ya está en uso', 409)
        console.error('createUser:', msg)
        return fallo(`No se pudo crear el acceso: ${msg}`)
    }

    const { data: fila, error: dbError } = await admin
        .from('usuarios')
        .insert({
            nombre: d.nombre,
            email,
            auth_id: creado.user.id,
            rol_id: d.rol_id,
            sucursal_id,
            activo: d.activo,
        })
        .select(USUARIOS_SELECT)
        .single()

    if (dbError) {
        // No dejar un acceso huérfano en Auth
        await admin.auth.admin.deleteUser(creado.user.id)
        console.error('insert usuarios:', dbError)
        return fallo('No se pudo guardar el usuario', 500)
    }

    return NextResponse.json({ usuario: fila }, { status: 201 })
}
