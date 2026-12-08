// src/hooks/data/useUsuarios.js
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { USUARIOS_SELECT, escaparILike } from '@/lib/usuariosApi'

const supabase = createClient()

const ordenar = (lista) =>
    [...lista].sort((a, b) =>
        (a.rol_id ?? 0) - (b.rol_id ?? 0) ||
        String(b.created_at).localeCompare(String(a.created_at))
    )

// Crear/editar pasa por el servidor: solo allí se puede administrar Supabase Auth
async function llamarApi(url, method, body) {
    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) return { success: false, error: json.error || `Error ${res.status}` }
        return { success: true, data: json.usuario }
    } catch (err) {
        return { success: false, error: err.message || 'Error de conexión' }
    }
}

export const useUsuarios = (sucursalId = null) => {
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const mountedRef = useRef(true)
    const cargadoRef = useRef(false)   // ya hubo una carga exitosa
    const peticionRef = useRef(0)      // descarta respuestas viejas

    useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
    }, [])

    const fetchUsuarios = useCallback(async (filtros = {}) => {
        const numero = ++peticionRef.current
        // Solo la primera carga muestra "cargando": las siguientes no hacen parpadear la tabla
        if (mountedRef.current && !cargadoRef.current) setLoading(true)

        try {
            let query = supabase.from('usuarios').select(USUARIOS_SELECT)

            if (filtros.sucursalId) query = query.eq('sucursal_id', filtros.sucursalId)
            else if (sucursalId && !filtros.todasSucursales) query = query.eq('sucursal_id', sucursalId)

            if (filtros.activo !== undefined) query = query.eq('activo', filtros.activo)
            if (filtros.rol_id) query = query.eq('rol_id', filtros.rol_id)
            if (filtros.search) query = query.ilike('nombre', `%${escaparILike(filtros.search)}%`)

            query = query.order('rol_id', { ascending: true }).order('created_at', { ascending: false })

            const { data, error: err } = await query
            if (err) throw err

            if (mountedRef.current && numero === peticionRef.current) {
                cargadoRef.current = true
                setError(null)
                setUsuarios(data || [])
            }
            return { success: true, data: data || [] }
        } catch (err) {
            console.error('useUsuarios fetchUsuarios error:', err)
            if (mountedRef.current && numero === peticionRef.current) setError(err.message)
            return { success: false, error: err.message }
        } finally {
            if (mountedRef.current && numero === peticionRef.current) setLoading(false)
        }
    }, [sucursalId])

    const crearUsuario = useCallback(async (datos) => {
        const result = await llamarApi('/api/usuarios', 'POST', datos)
        if (result.success) setUsuarios((prev) => ordenar([result.data, ...prev]))
        return result
    }, [])

    const actualizarUsuario = useCallback(async (id, cambios) => {
        const result = await llamarApi(`/api/usuarios/${id}`, 'PATCH', cambios)
        if (result.success) {
            setUsuarios((prev) => ordenar(prev.map((u) => (u.id === id ? result.data : u))))
        }
        return result
    }, [])

    const eliminarUsuario = useCallback((id) => actualizarUsuario(id, { activo: false }), [actualizarUsuario])

    const obtenerUsuarioPorId = useCallback(async (id) => {
        try {
            const { data, error: err } = await supabase
                .from('usuarios').select(USUARIOS_SELECT).eq('id', id).single()
            if (err) throw err
            return { success: true, data }
        } catch (err) {
            return { success: false, error: err.message }
        }
    }, [])

    useEffect(() => {
        fetchUsuarios()
    }, [fetchUsuarios])

    return {
        usuarios,
        loading,
        error,

        fetchUsuarios,
        crearUsuario,
        actualizarUsuario,
        eliminarUsuario,
        obtenerUsuarioPorId,
        buscarUsuarios: (termino) => fetchUsuarios({ search: termino }),

        inactivarUsuario: (id) => actualizarUsuario(id, { activo: false }),
        reactivarUsuario: (id) => actualizarUsuario(id, { activo: true }),

        filtrarPorSucursal: (id) => fetchUsuarios({ sucursalId: id }),
        filtrarPorEstado: (activo) => fetchUsuarios({ activo }),
        filtrarPorRol: (rol_id) => fetchUsuarios({ rol_id }),
        mostrarTodos: () => fetchUsuarios({ todasSucursales: true }),
    }
}
