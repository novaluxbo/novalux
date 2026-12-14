// components/layout/sidebar/LogoutButton.jsx
"use client"

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LogoutButton({ isCollapsed }) {
    const { logout, user } = useAuth()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const router = useRouter()

    // Necesario para que createPortal funcione (SSR safety)
    useEffect(() => {
        setMounted(true)
    }, [])

    const openModal = () => setIsModalOpen(true)
    const closeModal = () => setIsModalOpen(false)

    const handleCancel = () => closeModal()

    const handleConfirm = async () => {
        closeModal()
        const loadingToast = toast.loading('Cerrando sesión...', {
            position: 'top-center',
        })

        try {
            await logout(true)
        } catch (error) {
            console.error('Error en logout:', error)
        } finally {
            toast.success(`¡Hasta pronto ${user?.nombre || ''}! 👋`, {
                id: loadingToast,
                duration: 1500,
            })
            router.replace('/login')
        }
    }

    // Cerrar con Escape
    useEffect(() => {
        if (!isModalOpen) return
        const handleKey = (e) => {
            if (e.key === 'Escape') closeModal()
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [isModalOpen])

    // Bloquear scroll del body cuando el modal está abierto
    useEffect(() => {
        if (!isModalOpen) return
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => { document.body.style.overflow = prev }
    }, [isModalOpen])

    if (!user) {
        return (
            <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-emerald-950" />
                </div>
                {!isCollapsed && (
                    <div className="h-4 w-24 bg-emerald-800 rounded animate-pulse" />
                )}
                {!isCollapsed && (
                    <div className="w-8 h-8 rounded-lg bg-emerald-800 animate-pulse" />
                )}
            </div>
        )
    }

    return (
        <>
            <div
                className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'} relative`}
                style={{ transition: 'gap 150ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-amber-400 to-amber-500">
                    <User className="w-5 h-5 text-emerald-950" />
                </div>

                <div
                    className={`
                        min-w-0 w-full flex-1 transition-opacity duration-150 ease-out
                        ${isCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}
                    `}
                >
                    <p className="font-medium text-emerald-50 text-sm truncate">
                        {user.nombre || 'Usuario'}
                    </p>
                    <p className="text-xs text-emerald-300 truncate">
                        {user.roles?.nombre || '—'}
                    </p>
                </div>

                <button
                    onClick={openModal}
                    className={`
                        flex items-center gap-2 rounded-lg cursor-pointer
                        active:scale-95
                        transition-colors duration-150
                        ${isCollapsed
                            ? 'p-2 bg-rose-950 text-rose-300 hover:bg-rose-900'
                            : 'px-2.5 py-1.5 text-emerald-300 hover:bg-rose-950 hover:text-rose-300'
                        }
                    `}
                >
                    <LogOut className={`${isCollapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
                    {!isCollapsed && (
                        <span className="text-sm font-medium">Salir</span>
                    )}
                </button>
            </div>

            {/* Modal renderizado con PORTAL — fuera del sidebar, en document.body.
                Así NO está afectado por overflow:hidden ni contain del sidebar. */}
            {mounted && isModalOpen && createPortal(
                <div
                    className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
                    onClick={handleCancel}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white shadow-2xl rounded-2xl p-6 border border-emerald-200 w-full max-w-md"
                    >
                        <div className="text-center">
                            <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <LogOut className="w-7 h-7 text-rose-600" />
                            </div>

                            <h3 className="text-xl font-bold text-emerald-950 mb-2">
                                Cerrar Sesión
                            </h3>
                            <p className="text-emerald-700 mb-1">
                                ¿Estás seguro de que quieres salir?
                            </p>
                            <p className="text-sm text-emerald-600 mb-6">
                                Usuario: <span className="font-semibold">{user?.nombre || 'Usuario'}</span>
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 py-2.5 px-4 border border-emerald-300 text-emerald-800 rounded-xl font-semibold hover:bg-emerald-50 transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    className="flex-1 py-2.5 px-4 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
                                >
                                    Sí, Salir
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    )
}