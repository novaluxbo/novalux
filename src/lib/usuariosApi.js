// src/lib/usuariosApi.js
// Reglas compartidas (validación, select). Sin dependencias de servidor.

export const CLAVE_MIN = 6   // mínimo por defecto de Supabase Auth
export const CLAVE_MAX = 72

// Nunca incluye `clave`
export const USUARIOS_SELECT = `
  id, nombre, email, auth_id, rol_id, sucursal_id, activo, created_at, updated_at,
  roles:rol_id(id, nombre, descripcion),
  sucursales:sucursal_id(id, nombre)
`

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const entero = (v) => {
    const n = Number(v)
    return Number.isInteger(n) && n > 0 ? n : null
}

export const limpiarNombre = (v) =>
    typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : ''

export const escaparILike = (s) => String(s).replace(/[\\%_]/g, '\\$&')

// Correo interno cuando el usuario no tiene uno real.
// Formato: nombre@dominio (ej: daniel@novalux.com)
export function emailPara(nombre, dominio = 'novalux.com') {
    const base = String(nombre)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'usuario'
    return `${base}@${dominio}`
}

function validarEmail(v) {
    if (v == null || v === '') return { valor: null }
    const e = String(v).trim().toLowerCase()
    if (e.length > 120 || !EMAIL_RE.test(e)) return { error: 'El correo no es válido' }
    return { valor: e }
}

function validarClave(v) {
    if (typeof v !== 'string' || v.length < CLAVE_MIN) {
        return { error: `La contraseña debe tener al menos ${CLAVE_MIN} caracteres` }
    }
    if (v.length > CLAVE_MAX) return { error: `La contraseña no puede superar ${CLAVE_MAX} caracteres` }
    return { valor: v }
}

export function validarNuevo(b) {
    const nombre = limpiarNombre(b?.nombre)
    if (!nombre || nombre.length > 60) return { error: 'El nombre es obligatorio (máximo 60 caracteres)' }

    const clave = validarClave(b?.clave)
    if (clave.error) return { error: clave.error }

    const rol_id = entero(b?.rol_id)
    if (!rol_id) return { error: 'Debe seleccionar un rol' }

    let sucursal_id = null
    if (b?.sucursal_id != null && b.sucursal_id !== '') {
        sucursal_id = entero(b.sucursal_id)
        if (!sucursal_id) return { error: 'Sucursal inválida' }
    }

    const email = validarEmail(b?.email)
    if (email.error) return { error: email.error }

    return {
        datos: { nombre, clave: clave.valor, rol_id, sucursal_id, email: email.valor, activo: b?.activo !== false },
    }
}

export function validarCambios(b) {
    const c = {}
    if (b && 'nombre' in b) {
        const nombre = limpiarNombre(b.nombre)
        if (!nombre || nombre.length > 60) return { error: 'El nombre es obligatorio (máximo 60 caracteres)' }
        c.nombre = nombre
    }
    if (b && 'email' in b) {
        const email = validarEmail(b.email)
        if (email.error) return { error: email.error }
        c.email = email.valor
    }
    if (b && 'rol_id' in b) {
        const rol_id = entero(b.rol_id)
        if (!rol_id) return { error: 'Rol inválido' }
        c.rol_id = rol_id
    }
    if (b && 'sucursal_id' in b) {
        if (b.sucursal_id == null || b.sucursal_id === '') c.sucursal_id = null
        else {
            const s = entero(b.sucursal_id)
            if (!s) return { error: 'Sucursal inválida' }
            c.sucursal_id = s
        }
    }
    if (b && 'activo' in b) {
        if (typeof b.activo !== 'boolean') return { error: 'Estado inválido' }
        c.activo = b.activo
    }
    if (b && typeof b.clave === 'string' && b.clave !== '') {
        const clave = validarClave(b.clave)
        if (clave.error) return { error: clave.error }
        c.clave = clave.valor
    }
    if (!Object.keys(c).length) return { error: 'No hay cambios para guardar' }
    return { cambios: c }
}