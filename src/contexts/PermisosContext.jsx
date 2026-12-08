"use client"

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const PermisosContext = createContext(undefined)
const SIN_PERMISOS = []

export function PermisosProvider({ children }) {
    const { user, loading: authLoading } = useAuth()
    const userId = user?.id

    // Guardamos de qué usuario son los permisos
    const [estado, setEstado] = useState({ userId: null, permisos: SIN_PERMISOS, error: null })

    useEffect(() => {
        if (!userId) {
            setEstado({ userId: null, permisos: SIN_PERMISOS, error: null })
            return
        }

        let cancelado = false

        const cargar = async () => {
            try {
                const res = await fetch('/api/auth/me', { cache: 'no-store' })
                if (!res.ok && res.status !== 401) throw new Error(`Error ${res.status}`)
                const data = res.ok ? await res.json() : {}
                if (!cancelado) {
                    setEstado({ userId, permisos: data.permisos || SIN_PERMISOS, error: null })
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
    // Sigue "cargando" hasta tener los permisos de este usuario (evita parpadeo del menú)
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