// src/app/dashboard/inventarios/components/ModalDeshacerBackup.jsx
'use client';

import { X, AlertTriangle, Loader2, RotateCcw } from 'lucide-react';

const nombreMes = (anio, mes) =>
    new Date(anio, mes - 1, 1).toLocaleString('es', { month: 'long', year: 'numeric' });

export default function ModalDeshacerBackup({
    abierto,
    onCerrar,
    onConfirmar,
    deshaciendo,
    anio,
    mes,
    sucursal,
}) {
    if (!abierto) return null;

    return (
        <div
            className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
            onClick={onCerrar}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-emerald-200"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-red-200 bg-red-50">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-red-900">
                        <RotateCcw className="w-4 h-4" />
                        Deshacer backup
                    </h3>
                    <button
                        onClick={onCerrar}
                        className="p-1 hover:bg-red-100 rounded-full transition-colors"
                    >
                        <X className="w-4 h-4 text-red-700" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-3">
                    <p className="text-sm text-gray-700">
                        Vas a <b>eliminar el backup</b> de <b>{nombreMes(anio, mes)}</b> para la sucursal <b>{sucursal?.nombre || '—'}</b>.
                    </p>

                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                            <b>Esto reabre el mes.</b> Los movimientos y ventas <b>NO se borran</b>. Solo se elimina el registro del backup (el snapshot).
                            <br /><br />
                            El mes quedará con los números <b>calculados en vivo</b> (despeje).
                            Si después querés volver a cerrarlo, podés hacerlo con "Guardar backup".
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-2 px-5 pb-5">
                    <button
                        onClick={onCerrar}
                        disabled={deshaciendo}
                        className="flex-1 text-sm py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onConfirmar}
                        disabled={deshaciendo}
                        className="flex-[2] text-sm py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                        {deshaciendo
                            ? <><Loader2 className="w-4 h-4 animate-spin" /> Deshaciendo...</>
                            : 'Sí, deshacer backup'}
                    </button>
                </div>
            </div>
        </div>
    );
}