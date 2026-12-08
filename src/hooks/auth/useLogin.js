// src/hooks/auth/useLogin.js
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Escapa los comodines de ILIKE (% y _)
const escaparILike = (str) => str.replace(/[%_]/g, '\\$&')

export const useLogin = () => {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const login = async (nombre, password) => {
        setLoading(true)
        setError(null)

        try {
            if (!nombre?.trim() || !password) {
                throw new Error('Usuario y contraseña son obligatorios')
            }

            const supabase = createClient()

            // PENDIENTE (seguridad): esta consulta se hace sin sesión
            const { data: usuarios, error: userError } = await supabase
                .from('usuarios')
                .select('nombre, email')
                .ilike('nombre', escaparILike(nombre.trim()))
                .eq('activo', true)

            if (userError) throw new Error('Error al buscar usuario')
            if (!usuarios?.length) throw new Error('Usuario o contraseña incorrectos')

            // Puede haber homónimos: probar con cada email
            for (const u of usuarios) {
                if (!u.email) continue
                const { error: authError } = await supabase.auth.signInWithPassword({
                    email: u.email,
                    password,
                })
                // El perfil completo lo carga AuthContext (una sola vez)
                if (!authError) return u
            }

            throw new Error('Usuario o contraseña incorrectos')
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