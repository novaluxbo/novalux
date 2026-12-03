// src/app/dashboard/roles/page.jsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { usePermisos } from '@/hooks/usePermisos'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'
import {
    ShieldCheckIcon,
    PencilSquareIcon,
    LockClosedIcon,
    UserGroupIcon,
    KeyIcon,
    ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

export default function RolesPage() {
    const [roles, setRoles] = useState([])
    const [loading, setLoading] = useState(true)
    const { puede, loading: permisosLoading } = usePermisos()

    useEffect(() => {
        if (permisosLoading) return
        if (!puede('roles.leer')) {
            setLoading(false)
            return
        }

        const cargar = async () => {
            const supabase = createClient()
            const { data, error } = await supabase
                .from('roles')
                .select(`
                    id, nombre, descripcion, es_sistema,
                    rol_permisos (count)
                `)
                .order('id')

            if (error) {
                toast.error('Error cargando roles')
                console.error(error)
            } else {
                setRoles(data || [])
            }
            setLoading(false)
        }
        cargar()
    }, [puede, permisosLoading])

    if (permisosLoading || loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mb-3" />
                <p className="text-sm text-emerald-800 font-medium">Cargando roles...</p>
            </div>
        )
    }

    if (!puede('roles.leer')) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-4">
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
        )
    }

    const totalPermisos = roles.reduce((sum, rol) => sum + (rol.rol_permisos?.[0]?.count ?? 0), 0)
    const rolesSistema = roles.filter(r => r.es_sistema).length
    const rolesPersonalizados = roles.length - rolesSistema

    return (
        <div className="p-3 sm:p-6 max-w-5xl mx-auto space-y-4">
            {/* Header emerald */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-emerald-900 p-3 sm:p-4 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="bg-emerald-800 border border-emerald-700 p-2 rounded-lg">
                            <ShieldCheckIcon className="h-6 w-6 text-amber-400" />
                        </div>
                        <div>
                            <h1 className="text-lg sm:text-xl font-bold text-emerald-50">
                                Roles y Permisos
                            </h1>
                            <p className="text-xs sm:text-sm text-emerald-300">
                                Gestiona los permisos de cada rol del sistema
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                            <UserGroupIcon className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-emerald-300 text-xs font-medium">Roles:</span>
                            <span className="font-semibold text-emerald-50 text-xs">{roles.length}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                            <KeyIcon className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-emerald-300 text-xs font-medium">Permisos:</span>
                            <span className="font-semibold text-emerald-50 text-xs">{totalPermisos}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                            <LockClosedIcon className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-emerald-300 text-xs font-medium">Sistema:</span>
                            <span className="font-semibold text-emerald-50 text-xs">{rolesSistema}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                            <PencilSquareIcon className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-emerald-300 text-xs font-medium">Personalizados:</span>
                            <span className="font-semibold text-emerald-50 text-xs">{rolesPersonalizados}</span>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Lista de roles */}
            <div className="bg-white rounded-xl shadow-md border border-emerald-200 overflow-hidden">
                <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200">
                    <h2 className="text-sm font-semibold text-emerald-900">
                        Roles del sistema
                    </h2>
                    <p className="text-xs text-emerald-600">
                        Los roles marcados como "sistema" no se pueden eliminar
                    </p>
                </div>

                <div className="divide-y divide-emerald-100">
                    {roles.length === 0 ? (
                        <div className="p-8 text-center text-emerald-600">
                            <ExclamationTriangleIcon className="h-10 w-10 mx-auto mb-2 text-emerald-300" />
                            <p className="font-medium">No hay roles registrados</p>
                            <p className="text-sm">Crea un rol para empezar a asignar permisos</p>
                        </div>
                    ) : (
                        roles.map((rol, index) => {
                            const count = rol.rol_permisos?.[0]?.count ?? 0
                            return (
                                <motion.div
                                    key={rol.id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/50 transition-colors"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="bg-emerald-100 border border-emerald-200 p-2 rounded-lg shrink-0">
                                            <ShieldCheckIcon className="h-5 w-5 text-emerald-700" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-emerald-950 capitalize">
                                                    {rol.nombre}
                                                </h3>
                                                {rol.es_sistema ? (
                                                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold border border-amber-200">
                                                        <LockClosedIcon className="h-3 w-3" />
                                                        Sistema
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold border border-emerald-200">
                                                        <PencilSquareIcon className="h-3 w-3" />
                                                        Personalizado
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-emerald-700 mt-0.5">
                                                {rol.descripcion || 'Sin descripción'}
                                            </p>
                                            <div className="flex items-center gap-1 mt-1.5">
                                                <KeyIcon className="h-3.5 w-3.5 text-emerald-500" />
                                                <span className="text-xs text-emerald-600">
                                                    <span className="font-semibold text-emerald-800">{count}</span> permisos asignados
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <Link
                                        href={`/dashboard/roles/${rol.id}`}
                                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-emerald-50 rounded-full text-sm font-semibold transition-colors shrink-0"
                                    >
                                        <PencilSquareIcon className="h-4 w-4" />
                                        Editar permisos
                                    </Link>
                                </motion.div>
                            )
                        })
                    )}
                </div>
            </div>

            {/* Info footer */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2"
            >
                <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-800">
                    <p className="font-semibold">Sobre los permisos</p>
                    <p className="mt-0.5">
                        Los permisos determinan qué acciones puede realizar cada rol en el sistema.
                        Los roles marcados como "sistema" son esenciales y no pueden eliminarse,
                        pero sus permisos sí se pueden ajustar.
                    </p>
                </div>
            </motion.div>
        </div>
    )
}