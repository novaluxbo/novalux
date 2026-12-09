// src/app/dashboard/roles/[id]/page.jsx
'use client'

import { useState, useEffect, use, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { usePermisos } from '@/hooks/usePermisos'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import {
    LockClosedIcon,
    PencilSquareIcon,
    KeyIcon,
    MagnifyingGlassIcon,
    CheckCircleIcon,
    XCircleIcon,
    ExclamationTriangleIcon,
    ChevronDownIcon,
    ChevronUpIcon,
} from '@heroicons/react/24/outline'
import RolesHeader from '../components/RolesHeader'

export default function EditarRolPage({ params }) {
    const { id } = use(params)
    const router = useRouter()
    const { puede, loading: permisosLoading } = usePermisos()

    const [rol, setRol] = useState(null)
    const [permisosPorModulo, setPermisosPorModulo] = useState({})
    const [seleccionados, setSeleccionados] = useState(new Set())
    const [loading, setLoading] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState(null)
    const [busqueda, setBusqueda] = useState('')
    const [modulosColapsados, setModulosColapsados] = useState({})

    useEffect(() => {
        if (permisosLoading) return
        if (!puede('roles.leer')) {
            setLoading(false)
            return
        }

        const cargar = async () => {
            try {
                const res = await fetch(`/api/roles/${id}/permisos`)
                if (!res.ok) {
                    const e = await res.json()
                    throw new Error(e.error || 'Error cargando')
                }
                const data = await res.json()
                setRol(data.rol)
                setPermisosPorModulo(data.permisosPorModulo)
                const sel = new Set()
                for (const mod of Object.values(data.permisosPorModulo)) {
                    for (const p of mod) {
                        if (p.asignado) sel.add(p.id)
                    }
                }
                setSeleccionados(sel)
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }
        cargar()
    }, [id, puede, permisosLoading])

    const toggle = (permisoId) => {
        setSeleccionados(prev => {
            const next = new Set(prev)
            if (next.has(permisoId)) next.delete(permisoId)
            else next.add(permisoId)
            return next
        })
    }

    const toggleModulo = (modulo, activar) => {
        setSeleccionados(prev => {
            const next = new Set(prev)
            for (const p of permisosPorModulo[modulo]) {
                if (activar) next.add(p.id)
                else next.delete(p.id)
            }
            return next
        })
    }

    const seleccionarTodos = () => {
        const next = new Set()
        for (const mod of Object.values(permisosPorModulo)) {
            for (const p of mod) next.add(p.id)
        }
        setSeleccionados(next)
    }

    const limpiarTodos = () => setSeleccionados(new Set())

    const guardar = async () => {
        setGuardando(true)
        try {
            const res = await fetch(`/api/roles/${id}/permisos`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ permisoIds: Array.from(seleccionados) }),
            })
            if (!res.ok) {
                const e = await res.json()
                throw new Error(e.error || 'Error guardando')
            }
            toast.success('Permisos guardados correctamente')
            router.push('/dashboard/roles')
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

    const editable = rol && !rol.es_sistema && puede('roles.editar')
    const cargando = permisosLoading || loading
    const sinPermiso = !permisosLoading && !puede('roles.leer')

    const chips = rol
        ? [{ icon: KeyIcon, label: 'Asignados', value: `${seleccionados.size} / ${totalPermisos}` }]
        : []

    const badge = rol ? (
        rol.es_sistema ? (
            <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs bg-amber-400 text-emerald-950 px-2 py-0.5 rounded-full font-semibold">
                <LockClosedIcon className="h-3 w-3" />
                Sistema
            </span>
        ) : (
            <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs bg-emerald-800 border border-emerald-700 text-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                <PencilSquareIcon className="h-3 w-3 text-amber-400" />
                Personalizado
            </span>
        )
    ) : null

    return (
        <div className="p-3 sm:p-6 w-full space-y-4 pb-24">
            <RolesHeader
                title={rol?.nombre || 'Cargando rol...'}
                subtitle={rol?.descripcion || ''}
                chips={chips}
                backHref="/dashboard/roles"
                right={badge}
            />

            {cargando ? (
                <div className="min-h-[40vh] flex flex-col items-center justify-center bg-white rounded-xl border border-emerald-200">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mb-3" />
                    <p className="text-sm text-emerald-800 font-medium">Cargando permisos...</p>
                </div>
            ) : sinPermiso ? (
                <div className="min-h-[40vh] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-xl shadow-md border border-red-200 p-8 max-w-md text-center"
                    >
                        <div className="p-3 bg-red-100 rounded-full w-fit mx-auto mb-3">
                            <LockClosedIcon className="h-8 w-8 text-red-600" />
                        </div>
                        <h2 className="text-lg font-bold text-red-800 mb-1">Acceso denegado</h2>
                        <p className="text-sm text-red-600">
                            No tenés permiso para ver los roles y permisos.
                        </p>
                    </motion.div>
                </div>
            ) : error ? (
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
                            onClick={() => router.push('/dashboard/roles')}
                            className="px-4 py-2 bg-emerald-700 text-emerald-50 rounded-full text-sm font-semibold hover:bg-emerald-600 transition-colors"
                        >
                            Volver a roles
                        </button>
                    </motion.div>
                </div>
            ) : !rol ? null : (
                <>
                    {rol.es_sistema && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                            <ExclamationTriangleIcon className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-800">
                                Este es un rol de sistema. No se puede editar desde aquí.
                            </p>
                        </div>
                    )}

                    {/* Barra de herramientas */}
                    <div className="bg-white rounded-xl shadow-md border border-emerald-200 p-3">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar permiso por nombre o código..."
                                    className="w-full pl-9 pr-8 py-2 ring-1 ring-emerald-300 bg-emerald-50/40 text-emerald-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                                <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-4 w-4 text-emerald-500" />
                                {busqueda && (
                                    <button
                                        onClick={() => setBusqueda('')}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-600 hover:text-emerald-800 cursor-pointer"
                                    >
                                        <XCircleIcon className="h-4 w-4" />
                                    </button>
                                )}
                            </div>

                            {editable && (
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        onClick={seleccionarTodos}
                                        className="inline-flex items-center gap-1 px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-emerald-50 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                        <CheckCircleIcon className="h-4 w-4" />
                                        Todos
                                    </button>
                                    <button
                                        onClick={limpiarTodos}
                                        className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                        <XCircleIcon className="h-4 w-4" />
                                        Limpiar
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-emerald-700 mb-1">
                                <span>Permisos asignados</span>
                                <span className="font-semibold text-emerald-900">
                                    {seleccionados.size} de {totalPermisos}
                                </span>
                            </div>
                            <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${totalPermisos > 0 ? (seleccionados.size / totalPermisos) * 100 : 0}%` }}
                                    transition={{ duration: 0.3 }}
                                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Módulos de permisos */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-3 items-start">
                        {Object.keys(permisosFiltrados).length === 0 && busqueda ? (
                            <div className="xl:col-span-2 2xl:col-span-3 bg-white rounded-xl shadow-md border border-emerald-200 p-8 text-center text-emerald-600">
                                <MagnifyingGlassIcon className="h-10 w-10 mx-auto mb-2 text-emerald-300" />
                                <p className="font-medium">Sin resultados</p>
                                <p className="text-sm">No se encontraron permisos para "{busqueda}"</p>
                            </div>
                        ) : (
                            Object.entries(permisosFiltrados).map(([modulo, permisos]) => {
                                const todosSeleccionados = permisos.every(p => seleccionados.has(p.id))
                                const algunosSeleccionados = permisos.some(p => seleccionados.has(p.id)) && !todosSeleccionados
                                const colapsado = modulosColapsados[modulo]
                                const seleccionadosModulo = permisos.filter(p => seleccionados.has(p.id)).length

                                return (
                                    <motion.div
                                        key={modulo}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-white rounded-xl shadow-md border border-emerald-200 overflow-hidden"
                                    >
                                        <div className="flex items-center justify-between p-3 bg-emerald-50 border-b border-emerald-200">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="bg-emerald-100 border border-emerald-200 p-1.5 rounded-lg shrink-0">
                                                    <KeyIcon className="h-4 w-4 text-emerald-700" />
                                                </div>
                                                <h2 className="font-semibold text-emerald-950 capitalize truncate">
                                                    {modulo}
                                                </h2>
                                                <span className={`inline-flex items-center gap-1 text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${todosSeleccionados
                                                    ? 'bg-emerald-200 text-emerald-800'
                                                    : algunosSeleccionados
                                                        ? 'bg-amber-200 text-amber-800'
                                                        : 'bg-emerald-100 text-emerald-700'
                                                    }`}>
                                                    {seleccionadosModulo} / {permisos.length}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                {editable && (
                                                    <label className="text-xs flex items-center gap-2 cursor-pointer text-emerald-800 hover:text-emerald-900">
                                                        <input
                                                            type="checkbox"
                                                            checked={todosSeleccionados}
                                                            onChange={(e) => toggleModulo(modulo, e.target.checked)}
                                                            className="w-4 h-4 accent-emerald-600 cursor-pointer"
                                                        />
                                                        <span className="font-semibold">Todos</span>
                                                    </label>
                                                )}
                                                <button
                                                    onClick={() => setModulosColapsados(prev => ({ ...prev, [modulo]: !prev[modulo] }))}
                                                    className="p-1 hover:bg-emerald-100 rounded transition-colors cursor-pointer"
                                                >
                                                    {colapsado ? (
                                                        <ChevronDownIcon className="h-4 w-4 text-emerald-700" />
                                                    ) : (
                                                        <ChevronUpIcon className="h-4 w-4 text-emerald-700" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        <AnimatePresence initial={false}>
                                            {!colapsado && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                                        {permisos.map(p => {
                                                            const activo = seleccionados.has(p.id)
                                                            return (
                                                                <label
                                                                    key={p.id}
                                                                    className={`flex items-start gap-2 p-2 rounded-lg transition-colors ${editable
                                                                        ? 'cursor-pointer hover:bg-emerald-50'
                                                                        : 'cursor-not-allowed opacity-75'
                                                                        } ${activo ? 'bg-emerald-50 ring-1 ring-emerald-200' : ''}`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={activo}
                                                                        onChange={() => toggle(p.id)}
                                                                        disabled={!editable}
                                                                        className="w-4 h-4 mt-0.5 accent-emerald-600 cursor-pointer disabled:cursor-not-allowed"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <span className={`text-sm block truncate ${activo ? 'font-medium text-emerald-900' : 'text-emerald-800'}`}>
                                                                            {p.nombre}
                                                                        </span>
                                                                        {p.codigo && (
                                                                            <span className="text-[10px] text-emerald-500 block truncate">
                                                                                {p.codigo}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </label>
                                                            )
                                                        })}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                )
                            })
                        )}
                    </div>

                    {/* Footer sticky */}
                    <div className="sticky bottom-0 z-20 -mx-3 sm:-mx-6 px-3 sm:px-6 py-3 bg-white/95 backdrop-blur-sm border-t border-emerald-200 shadow-lg">
                        <div className="w-full flex items-center justify-between gap-3">
                            <div className="text-xs sm:text-sm text-emerald-800">
                                <span className="font-semibold text-emerald-950">{seleccionados.size}</span> permisos seleccionados
                                {!editable && (
                                    <span className="ml-2 text-amber-700 font-medium">
                                        · Solo lectura
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => router.push('/dashboard/roles')}
                                    className="px-3 sm:px-4 py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                {editable && (
                                    <button
                                        onClick={guardar}
                                        disabled={guardando}
                                        className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-emerald-50 rounded-full text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {guardando ? (
                                            <>
                                                <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-emerald-200 border-t-transparent" />
                                                Guardando...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircleIcon className="h-4 w-4" />
                                                Guardar ({seleccionados.size})
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}