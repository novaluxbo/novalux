// src/contexts/PermisosContext.jsx
"use client"

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const PermisosContext = createContext(undefined)

export function PermisosProvider({ children }) {
    const { user } = useAuth()
    const [permisos, setPermisos] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    // 👇 Ref para trackear el último userId con el que se cargaron permisos
    const ultimoUserIdRef = useRef(null)
    const userId = user?.id

    useEffect(() => {
        // Si no hay user, limpiar
        if (!userId) {
            setPermisos([])
            setLoading(false)
            ultimoUserIdRef.current = null
            return
        }

        // 👇 Si ya cargamos permisos para este mismo userId, no re-fetchear
        //    (evita el /api/auth/me en cada re-validación de sesión o foco)
        if (ultimoUserIdRef.current === userId && permisos.length > 0) {
            return
        }

        let cancelado = false

        const cargar = async () => {
            try {
                setLoading(true)
                const res = await fetch('/api/auth/me', { cache: 'no-store' })
                if (!res.ok) {
                    if (res.status === 401) {
                        if (!cancelado) {
                            setPermisos([])
                            setLoading(false)
                            ultimoUserIdRef.current = null
                        }
                        return
                    }
                    throw new Error(`Error ${res.status}`)
                }
                const data = await res.json()
                if (!cancelado) {
                    setPermisos(data.permisos || [])
                    setError(null)
                    setLoading(false)
                    ultimoUserIdRef.current = userId
                }
            } catch (err) {
                if (!cancelado) {
                    console.error('Error cargando permisos:', err)
                    setError(err.message)
                    setLoading(false)
                }
            }
        }

        cargar()

        return () => { cancelado = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId])  // 👈 SOLO userId, sin authLoading

    const puede = useCallback(
        (codigo) => permisos.includes(codigo),
        [permisos]
    )

    const puedeAlguno = useCallback(
        (codigos) => codigos.some(c => permisos.includes(c)),
        [permisos]
    )

    const value = useMemo(() => ({
        permisos,
        puede,
        puedeAlguno,
        loading,
        error,
    }), [permisos, puede, puedeAlguno, loading, error])

    return (
        <PermisosContext.Provider value={value}>
            {children}
        </PermisosContext.Provider>
    )
}

export const usePermisos = () => {
    const ctx = useContext(PermisosContext)
    if (ctx === undefined) {
        throw new Error('usePermisos must be used within PermisosProvider')
    }
    return ctx
}