// src/app/dashboard/ajustes-usuario/hooks/useEditCurrentUser.js
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export function useEditCurrentUser() {
    const currentUser = useCurrentUser();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    /**
     * Cambia la contraseña del usuario autenticado usando Supabase Auth.
     * - Valida que la nueva contraseña cumpla requisitos mínimos.
     * - Usa `supabase.auth.updateUser({ password })`.
     * - NO toca `usuarios.clave` (legacy, ya no se usa).
     */
    const changePassword = async (claveActual, claveNueva) => {
        if (!currentUser?.id) {
            setError('No hay usuario autenticado');
            return { success: false, error: 'No hay usuario autenticado' };
        }

        if (!claveActual || !claveNueva) {
            setError('Debés completar ambos campos');
            return { success: false, error: 'Debés completar ambos campos' };
        }

        if (claveNueva.length < 6) {
            setError('La nueva contraseña debe tener al menos 6 caracteres');
            return { success: false, error: 'La nueva contraseña debe tener al menos 6 caracteres' };
        }

        if (claveActual === claveNueva) {
            setError('La nueva contraseña debe ser distinta a la actual');
            return { success: false, error: 'La nueva contraseña debe ser distinta a la actual' };
        }

        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const supabase = createClient()

            // 1. Verificar la contraseña actual haciendo un signIn "silencioso"
            //    (Supabase Auth no tiene "verify password" directo; re-loguear es la forma)
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: currentUser.email,
                password: claveActual,
            })

            if (signInError) {
                setError('La contraseña actual es incorrecta');
                setLoading(false);
                return { success: false, error: 'La contraseña actual es incorrecta' };
            }

            // 2. Actualizar la contraseña
            const { error: updateError } = await supabase.auth.updateUser({
                password: claveNueva,
            })

            if (updateError) throw updateError;

            setSuccess(true);
            setLoading(false);
            return { success: true };

        } catch (err) {
            console.error('Error al cambiar contraseña:', err);
            const msg = err.message || 'Error al cambiar la contraseña';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg };
        }
    };

    /**
     * Actualiza el perfil del usuario (nombre, caja).
     * - Actualiza `usuarios` (la tabla de negocio).
     * - NO escribe en localStorage: el AuthContext escucha realtime
     *   sobre `usuarios` y refresca el `user` automáticamente.
     */
    const updateProfile = async (userData) => {
        if (!currentUser?.id) {
            setError('No hay usuario autenticado');
            return { success: false, error: 'No hay usuario autenticado' };
        }

        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const supabase = createClient()

            const updates = { updated_at: new Date().toISOString() };
            if (userData.nombre !== undefined) updates.nombre = userData.nombre;
            if (userData.caja !== undefined) updates.caja = userData.caja;

            const { data, error: updateError } = await supabase
                .from('usuarios')
                .update(updates)
                .eq('id', currentUser.id)
                .select(`
                    id,
                    nombre,
                    caja,
                    roles:rol_id ( nombre )
                `)
                .single();

            if (updateError) throw updateError;

            // El AuthContext (realtime sobre `usuarios`) va a detectar el cambio
            // y actualizar el `user` en el contexto automáticamente.
            setSuccess(true);
            setLoading(false);
            return { success: true };

        } catch (err) {
            console.error('Error al actualizar perfil:', err);
            const msg = err.message || 'Error al actualizar el perfil';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg };
        }
    };

    return {
        currentUser,
        changePassword,
        updateProfile,
        loading,
        error,
        success,
        resetStates: () => {
            setError(null);
            setSuccess(false);
        }
    };
}