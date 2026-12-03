// src/app/dashboard/traspasos-aumentos/components/Header.jsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';

export default function Header({
    onRealizarTraspaso,
    onAgregarStock,
    onRecargar,
    loading,
    sucursalSeleccionada,
    currentUser,
    puedeCrear,
    puedeAnular,
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-emerald-900 p-2 sm:p-3 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400"
        >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <motion.h1
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-lg sm:text-xl font-bold text-emerald-50 mb-2"
                    >
                        Gestión de Traspasos y Stock
                    </motion.h1>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 }}
                            className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full max-w-full"
                        >
                            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="text-emerald-300 font-medium">Sucursal:</span>
                            <span className="font-semibold text-emerald-50 truncate">
                                {sucursalSeleccionada?.nombre || 'No seleccionada'}
                            </span>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 }}
                            className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full max-w-full"
                        >
                            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="text-emerald-300 font-medium">Usuario:</span>
                            <span className="font-semibold text-emerald-50 truncate">{currentUser?.nombre || '—'}</span>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.4 }}
                            className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full max-w-full"
                        >
                            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            <span className="text-emerald-300 font-medium">Rol:</span>
                            <span className="font-semibold text-emerald-50 truncate">{currentUser?.roles?.nombre || '—'}</span>
                        </motion.div>
                    </div>
                </div>

                <AnimatePresence>
                    <motion.div
                        initial={{ scale: 0, opacity: 0, x: -100 }}
                        animate={{ scale: 1, opacity: 1, x: 0 }}
                        exit={{ scale: 0, opacity: 0, x: -20 }}
                        transition={{ duration: 0.3, type: 'spring', stiffness: 300, damping: 20 }}
                        className="flex flex-wrap items-center gap-2"
                    >
                        {puedeCrear && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onAgregarStock}
                                disabled={!sucursalSeleccionada || loading}
                                className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 cursor-pointer text-emerald-50 px-3 sm:pl-3 sm:pr-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <div className="bg-emerald-950/40 p-1 sm:p-1.5 rounded-full">
                                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                </div>
                                <span>Agregar Stock</span>
                            </motion.button>
                        )}

                        {puedeCrear && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onRealizarTraspaso}
                                disabled={!sucursalSeleccionada || loading}
                                className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 cursor-pointer text-emerald-950 px-3 sm:pl-3 sm:pr-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <div className="bg-emerald-950/20 p-1 sm:p-1.5 rounded-full">
                                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                    </svg>
                                </div>
                                <span>Realizar Traspaso</span>
                            </motion.button>
                        )}

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={onRecargar}
                            disabled={loading}
                            className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-700 cursor-pointer text-emerald-50 px-3 sm:pl-3 sm:pr-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-emerald-700"
                        >
                            <div className="bg-emerald-950/40 p-1 sm:p-1.5 rounded-full">
                                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                            </div>
                            <span>{loading ? 'Cargando...' : 'Recargar'}</span>
                        </motion.button>
                    </motion.div>
                </AnimatePresence>
            </div>
        </motion.div>
    );
}