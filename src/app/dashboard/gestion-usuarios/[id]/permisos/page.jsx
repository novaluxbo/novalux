// src/app/dashboard/gestion-usuarios/[id]/permisos/page.jsx
'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { usePermisos } from '@/hooks/usePermisos'
import toast from 'react-hot-toast'

export default function PermisosUsuarioPage({ params }) {
    const { id } = use(params)
    const router = useRouter()
    const { puede, loading: permisosLoading } = usePermisos()

    const [usuario, setUsuario] = useState(null)
    const [permisosPorModulo, setPermisosPorModulo] = useState({})
    const [estados, setEstados] = useState({})  // { permiso_id: 'heredado' | 'grant' | 'revoke' }
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState(null)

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

                // Inicializar estados
                const init = {}
                for (const mod of Object.values(data.permisosPorModulo)) {
                    for (const p of mod) {
                        init[p.id] = p.estado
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

    // Ciclo de estados al clickear: heredado → grant → revoke → heredado
    const ciclar = (permiso) => {
        setEstados(prev => {
            const actual = prev[permiso.id]
            let siguiente
            if (actual === 'heredado') {
                siguiente = permiso.heredado ? 'revoke' : 'grant'
            } else if (actual === 'grant') {
                siguiente = 'heredado'
            } else if (actual === 'revoke') {
                siguiente = 'heredado'
            } else {
                siguiente = permiso.heredado ? 'revoke' : 'grant'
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
            // Convertir estados a overrides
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

    if (permisosLoading || loading) return <div className="p-8">Cargando...</div>
    if (error) return <div className="p-8 text-red-600">{error}</div>
    if (!usuario) return null

    const totalOverrides = Object.values(estados).filter(e => e !== 'heredado').length

    return (
        <div className="p-6 max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Permisos de {usuario.nombre}</h1>
                    <p className="text-sm text-gray-600">
                        Rol: {usuario.roles?.nombre} · {totalOverrides} override(s)
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => router.push('/dashboard/gestion-usuarios')}
                        className="px-4 py-2 border rounded hover:bg-gray-50"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={guardar}
                        disabled={guardando}
                        className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50"
                    >
                        {guardando ? 'Guardando...' : 'Guardar'}
                    </button>
                </div>
            </div>

            {/* Leyenda */}
            <div className="mb-4 p-3 bg-gray-50 rounded text-sm flex flex-wrap gap-4">
                <span>☑ <span className="text-gray-500">Heredado del rol</span></span>
                <span>✅ <span className="text-green-700">Grant (doy extra)</span></span>
                <span>🚫 <span className="text-red-700">Revoke (saco)</span></span>
            </div>

            <div className="space-y-4">
                {Object.entries(permisosPorModulo).map(([modulo, permisos]) => (
                    <div key={modulo} className="bg-white rounded-lg shadow">
                        <div className="p-4 border-b flex items-center justify-between">
                            <h2 className="font-semibold capitalize">{modulo}</h2>
                            <button
                                onClick={() => resetModulo(modulo)}
                                className="text-xs text-gray-500 hover:text-gray-700"
                            >
                                Resetear módulo
                            </button>
                        </div>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                            {permisos.map(p => {
                                const estado = estados[p.id] || 'heredado'
                                return (
                                    <button
                                        key={p.id}
                                        onClick={() => ciclar(p)}
                                        className={`flex items-center gap-2 p-2 rounded text-left text-sm ${estado === 'grant' ? 'bg-green-50 border border-green-300' :
                                            estado === 'revoke' ? 'bg-red-50 border border-red-300' :
                                                p.heredado ? 'bg-gray-50 border border-gray-200' :
                                                    'bg-white border border-gray-100'
                                            }`}
                                    >
                                        <span className="text-lg">
                                            {estado === 'grant' ? '✅' :
                                                estado === 'revoke' ? '🚫' :
                                                    p.heredado ? '☑' : '☐'}
                                        </span>
                                        <span>{p.nombre}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}