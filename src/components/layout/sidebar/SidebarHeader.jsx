// src/components/layout/sidebar/SidebarHeader.jsx
"use client"

import { MapPin } from 'lucide-react'
import { useSucursal } from '@/contexts/SucursalContext'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useCallback, useMemo, memo, useEffect, useRef } from 'react'
import AnimatedLogo from './AnimatedLogo'

const SidebarHeader = memo(({ isCollapsed }) => {
    const {
        sucursalSeleccionada,
        sucursales,
        loading,
        selectSucursal,
    } = useSucursal()

    const currentUser = useCurrentUser()
    const selectRef = useRef(null)

    const handleSucursalChange = useCallback((e) => {
        const selectedId = parseInt(e.target.value)
        const sucursal = sucursales.find(s => s.id === selectedId)
        if (sucursal) {
            selectSucursal(sucursal.id, sucursal.nombre)
        }
    }, [sucursales, selectSucursal])

    const puedeCambiarSucursal = useMemo(() => {
        return currentUser?.roles?.nombre?.toLowerCase() === 'admin'
    }, [currentUser])

    useEffect(() => {
        if (isCollapsed && selectRef.current) {
            selectRef.current.blur()
        }
    }, [isCollapsed])

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                selectRef.current.blur()
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    useEffect(() => {
        if (!sucursalSeleccionada && currentUser && sucursales.length > 0 && !loading) {
            if (puedeCambiarSucursal) {
                const primeraSucursalActiva = sucursales.find(s => s.activo === true || s.activo === 1)
                if (primeraSucursalActiva) {
                    selectSucursal(primeraSucursalActiva.id, primeraSucursalActiva.nombre)
                }
            } else {
                const userSucursalId = currentUser?.sucursal_id
                const userSucursal = sucursales.find(s => s.id === userSucursalId && (s.activo === true || s.activo === 1))

                if (userSucursal) {
                    selectSucursal(userSucursal.id, userSucursal.nombre)
                } else if (sucursales.length > 0) {
                    const primeraSucursal = sucursales.find(s => s.activo === true || s.activo === 1)
                    if (primeraSucursal) {
                        selectSucursal(primeraSucursal.id, primeraSucursal.nombre)
                    }
                }
            }
        }
    }, [currentUser, sucursales, loading, sucursalSeleccionada, selectSucursal, puedeCambiarSucursal])

    return (
        <div className="border-b border-emerald-800 bg-gradient-to-r from-emerald-900 to-emerald-950">
            <div
                className={isCollapsed ? 'py-3 px-4' : 'py-4 px-6'}
                style={{ transition: 'padding 150ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
                <div className="flex items-center gap-3">
                    <div className="bg-emerald-50 p-2 rounded-xl flex-shrink-0">
                        <AnimatedLogo isCollapsed={isCollapsed} />
                    </div>

                    <div
                        className={`
                            min-w-0 flex-1 transition-opacity duration-150 ease-out
                            ${isCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}
                        `}
                    >
                        <h1 className="text-lg font-bold text-emerald-50 truncate">
                            Jard Complications
                        </h1>
                        <p className="text-emerald-300 text-xs truncate">
                            {sucursalSeleccionada?.nombre || 'Torre Fuerte'}
                        </p>
                    </div>
                </div>
            </div>

            {puedeCambiarSucursal && (
                <div
                    className={`
                        overflow-hidden
                        ${isCollapsed ? 'max-h-0 opacity-0' : 'max-h-32 opacity-100'}
                    `}
                    style={{
                        transition: 'max-height 150ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease-out',
                    }}
                >
                    <div className="px-4 pb-4">
                        <div className="bg-emerald-800/50 backdrop-blur-sm rounded-lg p-3 border border-emerald-700">
                            <div className="flex items-center gap-2 mb-2">
                                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0" />
                                <label className="text-emerald-200 text-sm font-medium truncate">
                                    Cambiar Sucursal
                                </label>
                            </div>

                            {loading ? (
                                <div className="text-center py-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-amber-400 mx-auto"></div>
                                </div>
                            ) : (
                                <select
                                    ref={selectRef}
                                    value={sucursalSeleccionada?.id || ''}
                                    onChange={handleSucursalChange}
                                    className="w-full bg-emerald-950 border border-emerald-700 rounded-lg px-3 py-2 text-sm text-emerald-50 focus:outline-none focus:ring-2 focus:ring-amber-400 transition-colors"
                                >
                                    <option value="">Seleccionar sucursal</option>
                                    {sucursales
                                        .filter(sucursal => {
                                            if (!sucursal?.activo) return false
                                            const userRole = currentUser?.roles?.nombre
                                            if (!userRole) return false
                                            if (userRole === 'admin') return true
                                            const userSucursalId = currentUser?.sucursal_id
                                            return sucursal.id === userSucursalId
                                        })
                                        .map((sucursal) => (
                                            <option key={sucursal.id} value={sucursal.id}>
                                                {sucursal.nombre}
                                            </option>
                                        ))}
                                </select>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
})

SidebarHeader.displayName = 'SidebarHeader';

export default SidebarHeader;