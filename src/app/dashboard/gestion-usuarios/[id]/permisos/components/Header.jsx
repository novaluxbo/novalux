// src/app/dashboard/gestion-usuarios/[id]/permisos/components/Header.jsx
'use client'

import { KeyIcon, ArrowPathIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

export default function Header({ usuario, totalOverrides, guardando, onGuardar, onCancelar }) {
    return (
        <div className="sticky top-0 z-30 bg-emerald-900/95 backdrop-blur-sm p-3 sm:p-4 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400 shrink-0">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    <div className="bg-emerald-800 border border-emerald-700 p-2 rounded-lg shrink-0">
                        <KeyIcon className="h-6 w-6 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-base sm:text-lg lg:text-xl font-bold text-emerald-50 leading-tight truncate">
                            Permisos de {usuario.nombre}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-2.5 py-0.5 rounded-full">
                                <span className="text-emerald-300 text-[10px] sm:text-xs font-medium">Rol:</span>
                                <span className="font-semibold text-emerald-50 text-[10px] sm:text-xs truncate">
                                    {usuario.roles?.nombre || '—'}
                                </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs bg-emerald-800 border border-emerald-700 text-amber-300 px-2.5 py-0.5 rounded-full font-medium">
                                <ArrowPathIcon className="w-3 h-3" />
                                {totalOverrides} override(s)
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={onCancelar}
                        className="px-3 py-1.5 bg-emerald-800 border border-emerald-700 hover:bg-emerald-700 text-emerald-100 rounded-full text-xs font-semibold transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onGuardar}
                        disabled={guardando}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 rounded-full text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                        {guardando ? (
                            <>
                                <div className="animate-spin rounded-full h-3 w-3 border-2 border-emerald-800 border-t-transparent" />
                                Guardando...
                            </>
                        ) : (
                            <>
                                <CheckCircleIcon className="h-3.5 w-3.5" />
                                Guardar ({totalOverrides})
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}