// src/app/dashboard/gestion-usuarios/[id]/permisos/components/ModuloPermisos.jsx
'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { KeyIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline'

const ESTADO_META = {
    heredado: {
        className: 'bg-emerald-50 ring-1 ring-emerald-200 text-emerald-800',
    },
    grant: {
        className: 'bg-emerald-100 ring-2 ring-emerald-500 text-emerald-950',
    },
    revoke: {
        className: 'bg-red-50 ring-2 ring-red-400 text-red-900',
    },
}

const getMeta = (estado) => ESTADO_META[estado] || ESTADO_META.heredado

export default function ModuloPermisos({
    modulo,
    permisos,
    estados,
    colapsado,
    onToggleColapsado,
    onResetModulo,
    onCiclar,
}) {
    const overridesModulo = permisos.filter(p => (estados[p.id] || 'heredado') !== 'heredado').length

    return (
        <motion.div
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
                    <span className={`inline-flex items-center gap-1 text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${overridesModulo > 0
                            ? 'bg-amber-200 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                        {overridesModulo} / {permisos.length}
                    </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {overridesModulo > 0 && (
                        <button
                            onClick={onResetModulo}
                            className="text-[10px] sm:text-xs text-emerald-700 hover:text-emerald-900 font-semibold underline"
                        >
                            Resetear
                        </button>
                    )}
                    <button
                        onClick={onToggleColapsado}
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
                                const estado = estados[p.id] || 'heredado'
                                const meta = getMeta(estado)
                                return (
                                    <button
                                        key={p.id}
                                        onClick={() => onCiclar(p)}
                                        className={`flex items-center gap-2 p-2 rounded-lg text-left transition-colors cursor-pointer ${meta.className}`}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <span className="text-sm block truncate font-medium">
                                                {p.nombre}
                                            </span>
                                            {p.codigo && (
                                                <span className="text-[10px] text-emerald-500 block truncate">
                                                    {p.codigo}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}