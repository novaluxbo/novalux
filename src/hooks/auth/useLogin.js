// src/hooks/auth/useLogin.js
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const DOMINIO_DEFAULT = 'novalux.com'

// Si el texto no tiene @, se asume nombre y se completa con el dominio interno
const resolverEmail = (texto) => {
    const t = texto.trim()
    if (!t) return ''
    if (t.includes('@')) return t
    return `${t}@${DOMINIO_DEFAULT}`
}

export const useLogin = () => {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const login = async (identificador, password) => {
        setLoading(true)
        setError(null)

        try {
            if (!identificador?.trim() || !password) {
                throw new Error('Usuario y contraseña son obligatorios')
            }

            const email = resolverEmail(identificador)
            const supabase = createClient()

            const { data, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (authError || !data?.user) {
                // Mensaje genérico: no revelar si el email existe
                throw new Error('Usuario o contraseña incorrectos')
            }

            // El perfil completo lo carga AuthContext a partir de la sesión
            return { email }
        } catch (err) {
            setError(err.message || 'Error al iniciar sesión')
            return null
        } finally {
            setLoading(false)
        }
    }

    const clearError = () => setError(null)

    return { login, loading, error, clearError }
}