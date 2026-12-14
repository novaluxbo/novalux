// src/app/dashboard/layout.jsx
"use client"

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Sidebar from '@/components/layout/sidebar/Sidebar'

// Ancho reservado para el sidebar colapsado.
// El contenido NUNCA se reajusta: el sidebar expandido se superpone.
const SIDEBAR_COLLAPSED_WIDTH = 80

export default function DashboardLayout({ children }) {
    const { user, loading } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login')
        }
    }, [loading, user, router])

    if (loading || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />
            <main
                className="overflow-auto"
                style={{
                    marginLeft: SIDEBAR_COLLAPSED_WIDTH,
                    minHeight: '100vh',
                    // Sin transición: el contenido nunca se mueve.
                    // Solo el sidebar se superpone cuando se expande.
                }}
            >
                {children}
            </main>
        </div>
    )
}