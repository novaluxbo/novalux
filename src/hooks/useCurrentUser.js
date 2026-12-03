// src/hooks/useCurrentUser.js
'use client'
import { useAuth } from '@/contexts/AuthContext'

/**
 * Devuelve el usuario autenticado desde AuthContext.
 * Reemplaza a useMultiLocalStorageListener(['currentUser']).
 */
export function useCurrentUser() {
    const { user } = useAuth()
    return user
}