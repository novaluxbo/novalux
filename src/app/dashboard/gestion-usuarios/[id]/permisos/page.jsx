// src/app/dashboard/gestion-usuarios/[id]/permisos/page.jsx
'use client'

import { useState, useEffect, use, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { usePermisos } from '@/hooks/usePermisos'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'
import { XCircleIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import Header from './components/Header'
import Buscador from './components/Buscador'
import ModuloPermisos from './components/ModuloPermisos'
import FooterSticky from './components/FooterSticky'

export default function PermisosUsuarioPage({ params }) {
    const { id } = use(params)
    const router = useRouter()
    const { puede, loading: permisosLoading } = usePermisos()

    const [usuario, setUsuario] = useState(null)
    const [permisosPorModulo, setPermisosPorModulo] = useState({})
    const [estados, setEstados] = useState({})
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState(null)
    const [busqueda, setBusqueda] = useState('')
    const [modulosColapsados, setModulosColapsados] = useState({})

    useEffect(() => {
        if (permisosLoading) return
        if (!puede('usuarios.permisos')) return

        const cargar = async () => {
            try {
                const res = await fetch(`/api/usuarios/${id}/permisos`)
                if (!res.ok) {
                    const e = await res.json()
                    throw new Error(e.error || 'Error cargando')
                }
                const data = await res.json()
                setUsuario(data.usuario)
                setPermisosPorModulo(data.permisosPorModulo)

                const init = {}
                for (const mod of Object.values(data.permisosPorModulo)) {
                    for (const p of mod) {
                        init[p.id] = p.estado || 'heredado'
                    }
                }
                setEstados(init)
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }
        cargar()
    }, [id, puede, permisosLoading])

    const ciclar = (permiso) => {
        setEstados(prev => {
            const actual = prev[permiso.id] || 'heredado'
            let siguiente
            if (actual === 'heredado') {
                siguiente = permiso.heredado ? 'revoke' : 'grant'
            } else {
                siguiente = 'heredado'
            }
            return { ...prev, [permiso.id]: siguiente }
        })
    }

    const resetModulo = (modulo) => {
        setEstados(prev => {
            const next = { ...prev }
            for (const p of permisosPorModulo[modulo]) {
                next[p.id] = 'heredado'
            }
            return next
        })
    }

    const guardar = async () => {
        setGuardando(true)
        try {
            const overrides = []
            for (const [permisoId, estado] of Object.entries(estados)) {
                if (estado === 'grant') {
                    overrides.push({ permiso_id: parseInt(permisoId), permitido: true })
                } else if (estado === 'revoke') {
                    overrides.push({ permiso_id: parseInt(permisoId), permitido: false })
                }
            }

            const res = await fetch(`/api/usuarios/${id}/permisos`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ overrides }),
            })
            if (!res.ok) {
                const e = await res.json()
                throw new Error(e.error || 'Error guardando')
            }
            toast.success('Permisos guardados')
            router.push('/dashboard/gestion-usuarios')
        } catch (err) {
            toast.error(err.message)
        } finally {
            setGuardando(false)
        }
    }

    const permisosFiltrados = useMemo(() => {
        if (!busqueda.trim()) return permisosPorModulo
        const q = busqueda.toLowerCase()
        const resultado = {}
        for (const [modulo, permisos] of Object.entries(permisosPorModulo)) {
            const filtrados = permisos.filter(p =>
                p.nombre.toLowerCase().includes(q) ||
                p.codigo?.toLowerCase().includes(q)
            )
            if (filtrados.length > 0) resultado[modulo] = filtrados
        }
        return resultado
    }, [permisosPorModulo, busqueda])

    const totalPermisos = Object.values(permisosPorModulo).reduce((sum, arr) => sum + arr.length, 0)
    const totalOverrides = Object.values(estados).filter(e => e !== 'heredado').length

    if (permisosLoading || loading) {
        return (
            <div className="p-3 sm:p-6 w-full">
                <div className="min-h-[40vh] flex flex-col items-center justify-center bg-white rounded-xl border border-emerald-200">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mb-3" />
                    <p className="text-sm text-emerald-800 font-medium">Cargando permisos...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="p-3 sm:p-6 w-full">
                <div className="min-h-[40vh] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-xl shadow-md border border-red-200 p-8 max-w-md text-center"
                    >
                        <div className="p-3 bg-red-100 rounded-full w-fit mx-auto mb-3">
                            <XCircleIcon className="h-8 w-8 text-red-600" />
                        </div>
                        <h2 className="text-lg font-bold text-red-800 mb-1">Error</h2>
                        <p className="text-sm text-red-600 mb-4">{error}</p>
                        <button
                            onClick={() => router.push('/dashboard/gestion-usuarios')}
                            className="px-4 py-2 bg-emerald-700 text-emerald-50 rounded-full text-sm font-semibold hover:bg-emerald-600 transition-colors"
                        >
                            Volver a usuarios
                        </button>
                    </motion.div>
                </div>
            </div>
        )
    }

    if (!usuario) return null

    return (
        <div className="h-screen flex flex-col p-3 sm:p-6 pb-0">
            <Header
                usuario={usuario}
                totalOverrides={totalOverrides}
                guardando={guardando}
                onGuardar={guardar}
                onCancelar={() => router.push('/dashboard/gestion-usuarios')}
            />

            <div className="flex-1 overflow-auto space-y-3 -mx-3 sm:-mx-6 px-3 sm:px-6 py-3">
                <Buscador busqueda={busqueda} setBusqueda={setBusqueda} />

                <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-3 items-start">
                    {Object.keys(permisosFiltrados).length === 0 && busqueda ? (
                        <div className="xl:col-span-2 2xl:col-span-3 bg-white rounded-xl shadow-md border border-emerald-200 p-8 text-center text-emerald-600">
                            <MagnifyingGlassIcon className="h-10 w-10 mx-auto mb-2 text-emerald-300" />
                            <p className="font-medium">Sin resultados</p>
                            <p className="text-sm">No se encontraron permisos para "{busqueda}"</p>
                        </div>
                    ) : (
                        Object.entries(permisosFiltrados).map(([modulo, permisos]) => (
                            <ModuloPermisos
                                key={modulo}
                                modulo={modulo}
                                permisos={permisos}
                                estados={estados}
                                colapsado={modulosColapsados[modulo]}
                                onToggleColapsado={() => setModulosColapsados(prev => ({ ...prev, [modulo]: !prev[modulo] }))}
                                onResetModulo={() => resetModulo(modulo)}
                                onCiclar={ciclar}
                            />
                        ))
                    )}
                </div>
            </div>

            <div className="shrink-0 -mx-3 sm:-mx-6 px-3 sm:px-6 pb-3">
                <FooterSticky
                    totalOverrides={totalOverrides}
                    totalPermisos={totalPermisos}
                    guardando={guardando}
                    onGuardar={guardar}
                    onCancelar={() => router.push('/dashboard/gestion-usuarios')}
                />
            </div>
        </div>
    )
}