// src/app/dashboard/gestion-usuarios/[id]/permisos/components/FooterSticky.jsx
'use client'

import { CheckCircleIcon } from '@heroicons/react/24/outline'

export default function FooterSticky({ totalOverrides, totalPermisos, guardando, onGuardar, onCancelar }) {
    return (
        <div className="bg-white/95 backdrop-blur-sm border-t border-emerald-200 shadow-lg rounded-xl px-3 sm:px-4 py-3">
            <div className="w-full flex items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-emerald-800">
                    <span className="font-semibold text-emerald-950">{totalOverrides}</span> override(s)
                    <span className="ml-2 text-emerald-600">· {totalPermisos} permisos totales</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onCancelar}
                        className="px-3 sm:px-4 py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onGuardar}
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
                                Guardar ({totalOverrides})
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}