// src/hooks/data/useRoles.js
// Los roles casi nunca cambian: se piden una vez y se reutilizan (evita el parpadeo del <select>).
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

let cache = null
let enCurso = null

const cargar = () => {
    if (!enCurso) {
        enCurso = createClient()
            .from('roles').select('id, nombre').order('nombre')
            .then(({ data, error }) => {
                if (error) throw error
                cache = data || []
                return cache
            })
            .finally(() => { enCurso = null })
    }
    return enCurso
}

export const useRoles = () => {
    const [roles, setRoles] = useState(cache || [])
    const [loading, setLoading] = useState(!cache)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (cache) return
        let activo = true
        cargar()
            .then((r) => { if (activo) { setRoles(r); setLoading(false) } })
            .catch((e) => { console.error('Error cargando roles:', e); if (activo) { setError('Error al cargar roles'); setLoading(false) } })
        return () => { activo = false }
    }, [])

    return { roles, loading, error }
}
