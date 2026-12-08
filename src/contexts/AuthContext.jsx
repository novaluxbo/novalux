// src/contexts/AuthContext.jsx
"use client"

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [sessionValid, setSessionValid] = useState(true)

    const isMountedRef = useRef(true)
    const realtimeChannelRef = useRef(null)
    // 👇 Ref para comparar sin re-renderizar
    const userRef = useRef(null)
    useEffect(() => { userRef.current = user }, [user])

    // ============================================================
    // Logout
    // ============================================================
    const logout = useCallback(async (silent = false, redirect = true) => {
        const supabase = createClient()
        setUser(null)
        setSessionValid(false)

        if (typeof window !== 'undefined') {
            ['currentUser', 'jc_currentUser', 'auth_user_id', 'auth_login_timestamp',
                'jc_auth_user_id', 'jc_auth_login_timestamp', 'jc_auth_user_updated_at',
                'auth_user_updated_at', 'auth_clave_hash_prefix']
                .forEach(k => localStorage.removeItem(k))
        }

        try {
            await supabase.auth.signOut()
        } catch (error) {
            console.error('Error cerrando sesión:', error)
        }
        if (!silent) toast.success('Sesión cerrada correctamente')
        if (redirect && typeof window !== 'undefined') {
            window.location.href = '/login'
        }
    }, [])

    const cargarUsuarioPorAuthId = useCallback(async (authId) => {
        const supabase = createClient()
        const { data, error } = await supabase
            .from('usuarios')
            .select(`
            id,
            auth_id,
            nombre,
            email,
            caja,
            rol_id,
            sucursal_id,
            activo,
            debe_cambiar_password,
            created_at,
            updated_at,
            roles:rol_id (id, nombre, descripcion)
        `)
            .eq('auth_id', authId)
            .eq('activo', true)
            .maybeSingle()

        if (error) throw error
        if (!data) return null
        return data
    }, [])

    // ============================================================
    // Helper: solo actualizar user si CAMBIÓ algo relevante
    // ============================================================
    const setUserSiCambio = useCallback((nuevoUser) => {
        setUser((anterior) => {
            if (!anterior || !nuevoUser) return nuevoUser
            const campos = ['id', 'rol_id', 'activo', 'nombre', 'sucursal_id', 'updated_at']
            const cambio = campos.some((c) => anterior[c] !== nuevoUser[c])
            return cambio ? nuevoUser : anterior
        })
    }, [])

    // ============================================================
    // INIT: recuperar sesión
    // ============================================================
    useEffect(() => {
        isMountedRef.current = true
        const supabase = createClient()

        const cargar = async (authId) => {
            try {
                const fullUser = await cargarUsuarioPorAuthId(authId)
                if (!isMountedRef.current) return
                if (fullUser) {
                    setUserSiCambio(fullUser)
                    setSessionValid(true)
                } else {
                    await supabase.auth.signOut()
                }
            } catch (err) {
                console.error('Error cargando usuario:', err)
            } finally {
                if (isMountedRef.current) setLoading(false)
            }
        }

        // INITIAL_SESSION se dispara solo al suscribirse: no hace falta un init() aparte
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                if (event === 'SIGNED_OUT') {
                    setUser(null)
                    setSessionValid(false)
                    setLoading(false)
                    return
                }
                if (event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN') return
                if (!session?.user) {
                    setLoading(false)
                    return
                }
                // SIGNED_IN se repite al recuperar el foco: si ya está cargado, no repetir
                if (userRef.current?.auth_id === session.user.id) {
                    setSessionValid(true)
                    return
                }
                // setTimeout: Supabase recomienda no llamar a la BD dentro de este callback
                setTimeout(() => cargar(session.user.id), 0)
            }
        )

        return () => {
            isMountedRef.current = false
            subscription.unsubscribe()
        }
    }, [cargarUsuarioPorAuthId, setUserSiCambio])

    // ============================================================
    // PUENTE localStorage
    // ============================================================
    useEffect(() => {
        if (typeof window === 'undefined' || loading) return

        if (user) {
            localStorage.setItem('currentUser', JSON.stringify(user))
            localStorage.setItem('jc_currentUser', JSON.stringify(user))
        } else {
            localStorage.removeItem('currentUser')
            localStorage.removeItem('jc_currentUser')
        }
    }, [user, loading])

    // ============================================================
    // Realtime + polling (solo si hay user)
    // ============================================================
    useEffect(() => {
        if (!user?.id) return
        const supabase = createClient()
        const channelName = `usuario-${user.id}-changes-${Date.now()}`

        const channel = supabase
            .channel(channelName)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'usuarios',
                    filter: `id=eq.${Number(user.id)}`,
                },
                async (payload) => {
                    const { new: newRow } = payload
                    if (newRow.activo === false) {
                        toast.error('Tu cuenta ha sido desactivada.')
                        await logout(true)
                        return
                    }
                    if (newRow.rol_id !== userRef.current?.rol_id) {
                        toast.error('Tu rol fue modificado. Inicia sesión nuevamente.')
                        await logout(true)
                        return
                    }
                    try {
                        const actualizado = await cargarUsuarioPorAuthId(userRef.current.auth_id)
                        if (actualizado && isMountedRef.current) setUserSiCambio(actualizado)
                    } catch (err) {
                        console.error('No se pudo refrescar el usuario:', err)
                    }
                }
            )
            .subscribe()

        realtimeChannelRef.current = channel

        // 👇 Polling cada 60s solo para detectar desactivación, sin re-render si no cambió
        const interval = setInterval(async () => {
            try {
                const actualizado = await cargarUsuarioPorAuthId(userRef.current.auth_id)
                if (!actualizado) {
                    await logout(true)
                } else if (isMountedRef.current) {
                    setUserSiCambio(actualizado)
                }
            } catch (err) {
                console.error('No se pudo verificar la sesión:', err)
            }
        }, 60000)

        return () => {
            clearInterval(interval)
            if (realtimeChannelRef.current) {
                supabase.removeChannel(realtimeChannelRef.current)
                realtimeChannelRef.current = null
            }
        }
    }, [user?.id, logout, cargarUsuarioPorAuthId, setUserSiCambio])

    // ============================================================
    // Login
    // ============================================================
    const login = useCallback((userData) => {
        if (!userData) return { success: false, error: 'Datos inválidos' }
        setUserSiCambio(userData)
        setSessionValid(true)
        setLoading(false)
        return { success: true }
    }, [setUserSiCambio])

    const isAuthenticated = useCallback(() => !!user && sessionValid, [user, sessionValid])

    const value = useMemo(() => ({
        user,
        loading,
        login,
        logout,
        isAuthenticated,
        hasRole: (roleId) => user?.rol_id === roleId,
        sessionValid,
    }), [user, loading, login, logout, isAuthenticated, sessionValid])

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (context === undefined) throw new Error('useAuth must be used within an AuthProvider')
    return context
}