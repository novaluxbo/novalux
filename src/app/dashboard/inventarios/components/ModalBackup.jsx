// src/app/dashboard/inventarios/components/ModalBackup.jsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Save, X, Loader2, AlertTriangle } from 'lucide-react';

export default function ModalBackup({ abierto, onCerrar, onConfirmar, cerrando, anio, mes, sucursal }) {
    const nombreMes = new Date(anio, mes - 1, 1).toLocaleString('es', { month: 'long', year: 'numeric' });

    return (
        <AnimatePresence>
            {abierto && (
                <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                    onClick={onCerrar}
                >
                    <motion.div
                        initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
                    >
                        <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-100 bg-emerald-50">
                            <h3 className="text-sm font-semibold flex items-center gap-2 text-emerald-900">
                                <Save className="w-4 h-4" /> Guardar backup
                            </h3>
                            <button onClick={onCerrar} className="p-1 hover:bg-emerald-100 rounded-full">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 space-y-3">
                            <p className="text-sm text-gray-700">
                                Vas a guardar un backup del inventario de <b>{nombreMes}</b> para la sucursal <b>{sucursal?.nombre}</b>.
                            </p>
                            <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                <div>
                                    Este backup congela los datos actuales. Si luego hay cambios en movimientos o ventas del mes, el backup <b>no se actualizará</b>. Guardá al final del mes para mayor precisión.
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2 px-4 pb-4">
                            <button onClick={onCerrar} className="flex-1 text-sm py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50">
                                Cancelar
                            </button>
                            <button
                                onClick={onConfirmar}
                                disabled={cerrando}
                                className="flex-[2] text-sm py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                            >
                                {cerrando ? <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</> : 'Guardar backup'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}