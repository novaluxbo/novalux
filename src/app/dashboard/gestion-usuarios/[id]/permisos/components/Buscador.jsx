// src/app/dashboard/gestion-usuarios/[id]/permisos/components/Buscador.jsx
'use client'

import { MagnifyingGlassIcon, XCircleIcon } from '@heroicons/react/24/outline'

export default function Buscador({ busqueda, setBusqueda }) {
    return (
        <div className="bg-white rounded-xl shadow-md border border-emerald-200 p-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2">
                {/* Buscador */}
                <div className="relative flex-1 min-w-0">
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

                {/* Badges de leyenda */}
                <div className="flex items-center gap-1.5 flex-wrap lg:flex-nowrap shrink-0 text-[10px] sm:text-xs">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 ring-1 ring-emerald-200 text-emerald-800 font-medium whitespace-nowrap">
                        ☑ Heredado
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 ring-2 ring-emerald-500 text-emerald-950 font-semibold whitespace-nowrap">
                        ✅ Grant
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 ring-2 ring-red-400 text-red-900 font-semibold whitespace-nowrap">
                        🚫 Revoke
                    </span>
                </div>
            </div>
        </div>
    )
}