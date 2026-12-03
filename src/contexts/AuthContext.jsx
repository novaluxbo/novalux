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

    // ============================================================
    // Helper: cargar usuario SIN join a sucursales
    // (la sucursal del usuario se obtiene de SucursalContext)
    // ============================================================
    const cargarUsuarioPorAuthId = useCallback(async (authId) => {
        const supabase = createClient()
        const { data, error } = await supabase
            .from('usuarios')
            .select(`
                *,
                roles:rol_id (id, nombre, descripcion)
            `)
            .eq('auth_id', authId)
            .eq('activo', true)
            .single()

        if (error || !data) return null
        const { clave, ...safe } = data
        return safe
    }, [])

    // ============================================================
    // Helper: solo actualizar user si CAMBIÓ algo relevante
    // ============================================================
    const setUserSiCambio = useCallback((nuevoUser) => {
        const anterior = userRef.current
        if (!anterior || !nuevoUser) {
            setUser(nuevoUser)
            return
        }
        // Comparar solo campos relevantes (no el objeto completo)
        const cambio =
            anterior.id !== nuevoUser.id ||
            anterior.rol_id !== nuevoUser.rol_id ||
            anterior.activo !== nuevoUser.activo ||
            anterior.nombre !== nuevoUser.nombre ||
            anterior.sucursal_id !== nuevoUser.sucursal_id ||
            anterior.updated_at !== nuevoUser.updated_at

        if (cambio) setUser(nuevoUser)
        // Si no cambió, no hacer setUser → no re-renderiza el árbol
    }, [])

    // ============================================================
    // INIT: recuperar sesión
    // ============================================================
    useEffect(() => {
        isMountedRef.current = true
        const supabase = createClient()

        const init = async () => {
            try {
                const { data: { user: authUser } } = await supabase.auth.getUser()

                if (authUser) {
                    const fullUser = await cargarUsuarioPorAuthId(authUser.id)
                    if (fullUser && isMountedRef.current) {
                        setUserSiCambio(fullUser)
                    } else if (!fullUser) {
                        await supabase.auth.signOut()
                    }
                }
            } catch (err) {
                console.error('Error init auth:', err)
            } finally {
                if (isMountedRef.current) setLoading(false)
            }
        }

        init()

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (event === 'SIGNED_OUT') {
                    setUser(null)
                    setSessionValid(false)
                } else if (event === 'SIGNED_IN' && session?.user) {
                    const fullUser = await cargarUsuarioPorAuthId(session.user.id)
                    if (fullUser && isMountedRef.current) {
                        setUserSiCambio(fullUser)
                        setSessionValid(true)
                    }
                }
                // 👇 IGNORAR TOKEN_REFRESHED y USER_UPDATED
                //    Supabase los dispara al recuperar foco. No cambian los datos.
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
        if (typeof window === 'undefined') return

        if (user) {
            localStorage.setItem('currentUser', JSON.stringify(user))
            localStorage.setItem('jc_currentUser', JSON.stringify(user))
        } else {
            localStorage.removeItem('currentUser')
            localStorage.removeItem('jc_currentUser')
        }
    }, [user])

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
                    const actualizado = await cargarUsuarioPorAuthId(userRef.current.auth_id)
                    if (actualizado && isMountedRef.current) setUserSiCambio(actualizado)
                }
            )
            .subscribe()

        realtimeChannelRef.current = channel

        // 👇 Polling cada 60s solo para detectar desactivación, sin re-render si no cambió
        const interval = setInterval(async () => {
            const actualizado = await cargarUsuarioPorAuthId(userRef.current.auth_id)
            if (!actualizado) {
                await logout(true)
            } else if (isMountedRef.current) {
                setUserSiCambio(actualizado)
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
        setUser(userData)
        setSessionValid(true)
        return { success: true }
    }, [])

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