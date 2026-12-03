// src/hooks/auth/useLogin.js
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

/**
 * Escapa caracteres especiales de ILIKE (% y _) para que el usuario
 * no pueda hacer wildcards accidentales.
 */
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
            const nombreLimpio = nombre.trim()
            const nombreEscapado = escaparILike(nombreLimpio)

            // 1. Buscar email por nombre de usuario (ILIKE, case-insensitive)
            const { data: usuariosData, error: userError } = await supabase
                .from('usuarios')
                .select('id, email, auth_id')
                .ilike('nombre', nombreEscapado)
                .eq('activo', true)

            if (userError) {
                console.error('Error buscando usuario:', userError)
                throw new Error('Error al buscar usuario')
            }

            if (!usuariosData || usuariosData.length === 0) {
                throw new Error('Usuario no encontrado o inactivo')
            }

            // Puede haber homónimos: probar login con cada email
            let authData = null
            let authError = null
            let usuarioEncontrado = null

            for (const u of usuariosData) {
                if (!u.email) continue

                const { data, error: err } = await supabase.auth.signInWithPassword({
                    email: u.email,
                    password,
                })

                if (!err) {
                    authData = data
                    usuarioEncontrado = u
                    break
                }
                authError = err
            }

            if (!authData || !usuarioEncontrado) {
                throw new Error(
                    authError?.message?.includes('Invalid login')
                        ? 'Contraseña incorrecta'
                        : 'Credenciales inválidas'
                )
            }

            // 2. Cargar usuario completo desde `usuarios` (con roles y sucursales)
            const { data: fullUser, error: fullError } = await supabase
                .from('usuarios')
                .select(`
                    *,
                    roles:rol_id (*),
                    sucursales:sucursal_id (*)
                `)
                .eq('id', usuarioEncontrado.id)
                .single()

            if (fullError || !fullUser) {
                throw new Error('Error cargando datos del usuario')
            }

            // 3. Remover `clave` (legacy, ya no se usa)
            const { clave, ...userWithoutPassword } = fullUser
            return userWithoutPassword

        } catch (err) {
            const errorMessage = err.message || 'Error al iniciar sesión'
            setError(errorMessage)
            return null
        } finally {
            setLoading(false)
        }
    }

    const clearError = () => setError(null)

    return { login, loading, error, clearError }
}