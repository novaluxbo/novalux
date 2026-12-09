"use client"

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const PermisosContext = createContext(undefined)
const SIN_PERMISOS = []
const CACHE_KEY = 'jc_permisos_cache'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutos

// ── Caché en sessionStorage ──
function leerCache(userId) {
    if (typeof window === 'undefined') return null
    try {
        const raw = sessionStorage.getItem(CACHE_KEY)
        if (!raw) return null
        const { userId: uid, permisos, ts } = JSON.parse(raw)
        if (uid !== userId) return null
        if (Date.now() - ts > CACHE_TTL_MS) return null
        return Array.isArray(permisos) ? permisos : null
    } catch {
        return null
    }
}

function guardarCache(userId, permisos) {
    if (typeof window === 'undefined') return
    try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({
            userId,
            permisos,
            ts: Date.now(),
        }))
    } catch { /* ignore */ }
}

function limpiarCache() {
    if (typeof window === 'undefined') return
    try { sessionStorage.removeItem(CACHE_KEY) } catch { /* ignore */ }
}

export function PermisosProvider({ children }) {
    const { user, loading: authLoading } = useAuth()
    const userId = user?.id

    const [estado, setEstado] = useState({ userId: null, permisos: SIN_PERMISOS, error: null })

    useEffect(() => {
        if (!userId) {
            setEstado({ userId: null, permisos: SIN_PERMISOS, error: null })
            limpiarCache()
            return
        }

        // 1) Intentar caché
        const cache = leerCache(userId)
        if (cache) {
            setEstado({ userId, permisos: cache, error: null })
            return
        }

        // 2) Fetch normal
        let cancelado = false
        const cargar = async () => {
            try {
                const res = await fetch('/api/auth/me', { cache: 'no-store' })
                if (!res.ok && res.status !== 401) throw new Error(`Error ${res.status}`)
                const data = res.ok ? await res.json() : {}
                const permisos = data.permisos || SIN_PERMISOS
                if (!cancelado) {
                    setEstado({ userId, permisos, error: null })
                    guardarCache(userId, permisos)
                }
            } catch (err) {
                console.error('Error cargando permisos:', err)
                if (!cancelado) setEstado({ userId, permisos: SIN_PERMISOS, error: err.message })
            }
        }

        cargar()
        return () => { cancelado = true }
    }, [userId])

    const vigente = !!userId && estado.userId === userId
    const permisos = vigente ? estado.permisos : SIN_PERMISOS
    const error = vigente ? estado.error : null
    const loading = authLoading || (!!userId && !vigente)

    const puede = useCallback((codigo) => permisos.includes(codigo), [permisos])
    const puedeAlguno = useCallback(
        (codigos) => codigos.some((c) => permisos.includes(c)),
        [permisos]
    )

    const value = useMemo(
        () => ({ permisos, puede, puedeAlguno, loading, error }),
        [permisos, puede, puedeAlguno, loading, error]
    )

    return <PermisosContext.Provider value={value}>{children}</PermisosContext.Provider>
}

export const usePermisos = () => {
    const ctx = useContext(PermisosContext)
    if (ctx === undefined) throw new Error('usePermisos must be used within PermisosProvider')
    return ctx
}