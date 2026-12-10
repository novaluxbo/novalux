// src/app/api/usuarios/[id]/route.js  (editar, cambiar contraseña, activar/desactivar, cambiar email)
import { NextResponse } from 'next/server'
import { exigirAdmin } from '@/lib/adminGuard'
import { createAdminClient } from '@/lib/supabase/admin'
import { validarCambios, emailPara, escaparILike, USUARIOS_SELECT } from '@/lib/usuariosApi'

const fallo = (mensaje, status = 400) => NextResponse.json({ error: mensaje }, { status })
const BLOQUEO = '876000h' // ~100 años

export async function PATCH(request, { params }) {
    const guard = await exigirAdmin()
    if (guard.error) return guard.error

    const { id: idParam } = await params
    const id = Number(idParam)
    if (!Number.isInteger(id) || id <= 0) return fallo('Usuario inválido')

    let body
    try { body = await request.json() } catch { return fallo('Solicitud inválida') }

    const v = validarCambios(body)
    if (v.error) return fallo(v.error)
    const c = v.cambios

    let admin
    try { admin = createAdminClient() } catch (e) {
        console.error(e.message)
        return fallo('El servidor no está configurado para editar usuarios', 500)
    }

    const { data: actual } = await admin
        .from('usuarios')
        .select('id, nombre, email, auth_id, rol_id, sucursal_id, activo, roles:rol_id(nombre)')
        .eq('id', id)
        .maybeSingle()
    if (!actual) return fallo('El usuario no existe', 404)

    // 🔒 Protección del admin principal: nadie más puede modificarlo
    const ADMIN_PRINCIPAL_ID = Number(process.env.ADMIN_PRINCIPAL_ID || 1)
    if (actual.id === ADMIN_PRINCIPAL_ID && guard.usuario.id !== ADMIN_PRINCIPAL_ID) {
        return fallo('No se puede modificar al administrador principal', 403)
    }

    // Rol resultante
    let nombreRol = actual.roles?.nombre
    if (c.rol_id !== undefined && c.rol_id !== actual.rol_id) {
        const { data: rol } = await admin.from('roles').select('id, nombre').eq('id', c.rol_id).maybeSingle()
        if (!rol) return fallo('El rol no existe')
        nombreRol = rol.nombre
    }
    const esAdmin = nombreRol?.toLowerCase() === 'admin'

    // Sucursal resultante
    const sucursal_id = esAdmin ? null : ('sucursal_id' in c ? c.sucursal_id : actual.sucursal_id)
    if (!esAdmin && !sucursal_id) return fallo('Seleccione una sucursal')
    if (sucursal_id && sucursal_id !== actual.sucursal_id) {
        const { data: suc } = await admin.from('sucursales').select('id').eq('id', sucursal_id).maybeSingle()
        if (!suc) return fallo('La sucursal no existe')
    }

    // Un administrador no puede quitarse el acceso a sí mismo
    if (actual.id === guard.usuario.id) {
        if (c.activo === false) return fallo('No puede desactivar su propia cuenta')
        if (!esAdmin) return fallo('No puede quitarse a sí mismo el rol de administrador')
    }

    // Nombre único
    if (c.nombre && c.nombre.toLowerCase() !== actual.nombre?.toLowerCase()) {
        const { data: repetido } = await admin
            .from('usuarios').select('id').ilike('nombre', escaparILike(c.nombre)).neq('id', id).limit(1)
        if (repetido?.length) return fallo('Ya existe un usuario con ese nombre', 409)
    }

    // Email: opcional, editable. Único en usuarios.
    let emailNuevo = null
    if (c.email !== undefined) {
        const emailLimpio = String(c.email || '').trim()
        if (!emailLimpio) return fallo('El correo no puede quedar vacío')
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio)) {
            return fallo('El correo no tiene un formato válido')
        }
        if (emailLimpio.toLowerCase() !== (actual.email || '').toLowerCase()) {
            const { data: repetidoEmail } = await admin
                .from('usuarios').select('id').ilike('email', escaparILike(emailLimpio)).neq('id', id).limit(1)
            if (repetidoEmail?.length) return fallo('Ese correo ya está en uso', 409)
            emailNuevo = emailLimpio
        }
    }

    // ── Auth ──
    let authId = actual.auth_id

    if (c.clave) {
        if (authId) {
            const { error } = await admin.auth.admin.updateUserById(authId, {
                password: c.clave,
                ...(emailNuevo ? { email: emailNuevo, email_confirm: true } : {}),
            })
            if (error) return fallo(`No se pudo cambiar la contraseña: ${error.message}`)
        } else {
            // Usuario del sistema anterior: se le crea el acceso ahora
            const email = emailNuevo || actual.email || emailPara(c.nombre || actual.nombre, process.env.USUARIOS_EMAIL_DOMINIO || 'novalux.com')
            const { data: creado, error } = await admin.auth.admin.createUser({
                email,
                password: c.clave,
                email_confirm: true,
                user_metadata: { nombre: c.nombre || actual.nombre },
            })
            if (error || !creado?.user) return fallo(`No se pudo crear el acceso: ${error?.message}`)
            authId = creado.user.id
            emailNuevo = email

            if ((c.activo ?? actual.activo) === false) {
                const { error: errBloqueo } = await admin.auth.admin.updateUserById(authId, { ban_duration: BLOQUEO })
                if (errBloqueo) {
                    await admin.auth.admin.deleteUser(authId)
                    return fallo(`No se pudo bloquear el acceso: ${errBloqueo.message}`)
                }
            }
        }
    } else if (authId && emailNuevo) {
        // Solo cambia el email, sin tocar contraseña
        const { error } = await admin.auth.admin.updateUserById(authId, {
            email: emailNuevo,
            email_confirm: true,
        })
        if (error) return fallo(`No se pudo cambiar el correo: ${error.message}`)
    }

    if (authId && c.activo !== undefined && c.activo !== actual.activo) {
        const { error } = await admin.auth.admin.updateUserById(authId, {
            ban_duration: c.activo ? 'none' : BLOQUEO,
        })
        if (error) return fallo(`No se pudo actualizar el acceso: ${error.message}`)
    }

    // ── Tabla usuarios ──
    const cambios = { rol_id: c.rol_id ?? actual.rol_id, sucursal_id, updated_at: new Date().toISOString() }
    if (c.nombre !== undefined) cambios.nombre = c.nombre
    if (c.activo !== undefined) cambios.activo = c.activo
    if (authId && authId !== actual.auth_id) cambios.auth_id = authId
    if (emailNuevo) cambios.email = emailNuevo

    const { data: fila, error: dbError } = await admin
        .from('usuarios').update(cambios).eq('id', id).select(USUARIOS_SELECT).single()
    if (dbError) {
        console.error('update usuarios:', dbError)
        return fallo('No se pudo guardar el usuario', 500)
    }

    return NextResponse.json({ usuario: fila })
}