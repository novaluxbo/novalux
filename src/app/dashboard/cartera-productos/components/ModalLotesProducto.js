// src/app/dashboard/cartera-productos/components/ModalLotesProducto.jsx
'use client';

import { useEffect } from 'react';
import { X, Package, AlertTriangle, Loader2, Clock } from 'lucide-react';
import { useLotesProducto } from '../hooks/useLotesProducto';
import { formatearFechaVencimiento } from '@/utils/fechasProducto';

const diasRestantes = (fecha) => {
    if (!fecha) return null;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const venc = new Date(fecha + 'T00:00:00');
    return Math.ceil((venc - hoy) / (1000 * 60 * 60 * 24));
};

const getBadgeVencimiento = (dias) => {
    if (dias === null) return { bg: 'bg-emerald-100', text: 'text-emerald-700', label: '—' };
    if (dias < 0) return { bg: 'bg-red-100', text: 'text-red-700', label: `Vencido ${Math.abs(dias)}d` };
    if (dias === 0) return { bg: 'bg-red-100', text: 'text-red-700', label: 'Vence hoy' };
    if (dias <= 7) return { bg: 'bg-orange-100', text: 'text-orange-700', label: `${dias}d` };
    if (dias <= 30) return { bg: 'bg-amber-100', text: 'text-amber-700', label: `${dias}d` };
    if (dias <= 90) return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: `${dias}d` };
    return { bg: 'bg-emerald-100', text: 'text-emerald-700', label: `${dias}d` };
};

export default function ModalLotesProducto({
    abierto,
    onCerrar,
    producto,
    sucursalId,
    sucursalNombre,
}) {
    const { lotes, loading, error, cargarLotes } = useLotesProducto();

    useEffect(() => {
        if (abierto && producto?.id && sucursalId) {
            cargarLotes({ productoId: producto.id, sucursalId });
        }
    }, [abierto, producto?.id, sucursalId, cargarLotes]);

    if (!abierto) return null;

    const totalStock = lotes.reduce((a, l) => a + (l.stock_actual || 0), 0);
    const lotesConStock = lotes.filter(l => (l.stock_actual || 0) > 0);
    const lotesActivos = lotes.filter(l => l.activo);

    return (
        <div
            className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
            onClick={onCerrar}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-emerald-200"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-200 bg-emerald-900">
                    <div className="flex items-center gap-2 min-w-0">
                        <Package className="w-5 h-5 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-emerald-50 truncate">
                                Lotes del producto
                            </h2>
                            <p className="text-xs text-emerald-300 truncate">
                                {producto?.nombre} · {producto?.codigo}
                                {sucursalNombre && ` · ${sucursalNombre}`}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onCerrar}
                        className="p-1.5 rounded-full text-emerald-200 hover:bg-emerald-800 transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Stats */}
                {!loading && !error && lotes.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 px-5 py-3 border-b border-emerald-100 bg-emerald-50">
                        <div className="bg-white rounded-lg p-2 ring-1 ring-emerald-200">
                            <div className="text-[10px] uppercase tracking-wider text-emerald-600 font-medium">
                                Total lotes
                            </div>
                            <div className="text-lg font-bold text-emerald-900">{lotes.length}</div>
                            <div className="text-[10px] text-emerald-500">{lotesActivos.length} activos</div>
                        </div>
                        <div className="bg-white rounded-lg p-2 ring-1 ring-emerald-200">
                            <div className="text-[10px] uppercase tracking-wider text-emerald-600 font-medium">
                                Con stock
                            </div>
                            <div className="text-lg font-bold text-emerald-900">{lotesConStock.length}</div>
                            <div className="text-[10px] text-emerald-500">de {lotes.length} lotes</div>
                        </div>
                        <div className="bg-white rounded-lg p-2 ring-1 ring-amber-200">
                            <div className="text-[10px] uppercase tracking-wider text-amber-600 font-medium">
                                Stock total
                            </div>
                            <div className="text-lg font-bold text-amber-700">{totalStock}</div>
                            <div className="text-[10px] text-amber-600">unidades</div>
                        </div>
                    </div>
                )}

                {/* Contenido */}
                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16">
                            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                            <p className="text-sm text-emerald-800">Cargando lotes...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
                            <p className="text-sm font-medium text-red-700">Error al cargar lotes</p>
                            <p className="text-xs text-red-500 mt-1 max-w-md">{error}</p>
                        </div>
                    ) : lotes.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <Package className="w-10 h-10 text-emerald-300 mb-3" />
                            <p className="text-sm font-medium text-emerald-800">No hay lotes</p>
                            <p className="text-xs text-emerald-600 mt-1">
                                Este producto no tiene lotes registrados.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-xs divide-y divide-emerald-200">
                                <thead className="bg-emerald-800 text-emerald-50 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-2 py-2 text-left font-medium">Código lote</th>
                                        <th className="px-2 py-2 text-center font-medium">Vencimiento</th>
                                        <th className="px-2 py-2 text-center font-medium">Días</th>
                                        <th className="px-2 py-2 text-center font-medium bg-emerald-700">Stock inicial</th>
                                        <th className="px-2 py-2 text-center font-medium bg-amber-700">Stock actual</th>
                                        <th className="px-2 py-2 text-center font-medium">Estado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-emerald-100">
                                    {lotes.map((l) => {
                                        const dias = diasRestantes(l.fecha_vencimiento);
                                        const badge = getBadgeVencimiento(dias);
                                        const esInicial = l.codigo_lote === 'INICIAL';
                                        const sinStock = (l.stock_actual || 0) === 0;
                                        const esProximo = l.id === lotesConStock[0]?.id;

                                        return (
                                            <tr
                                                key={l.id}
                                                className={`hover:bg-amber-50/40 ${sinStock ? 'opacity-60' : ''}`}
                                            >
                                                <td className="px-2 py-2">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="font-mono text-[11px] font-semibold text-emerald-900">
                                                            {l.codigo_lote}
                                                        </span>
                                                        {esInicial && (
                                                            <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                                                                INICIAL
                                                            </span>
                                                        )}
                                                        {esProximo && !sinStock && (
                                                            <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">
                                                                PRÓXIMO
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-2 py-2 text-center">
                                                    <span className="font-semibold text-emerald-900">
                                                        {formatearFechaVencimiento(l.fecha_vencimiento)}
                                                    </span>
                                                </td>
                                                <td className="px-2 py-2 text-center">
                                                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.bg} ${badge.text}`}>
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td className="px-2 py-2 text-center text-emerald-700 font-semibold">
                                                    {l.stock_inicial}
                                                </td>
                                                <td className="px-2 py-2 text-center bg-amber-50/40">
                                                    <span className={`inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md font-bold ${sinStock ? 'bg-gray-100 text-gray-500' : 'bg-amber-100 text-amber-700'}`}>
                                                        {l.stock_actual}
                                                    </span>
                                                </td>
                                                <td className="px-2 py-2 text-center">
                                                    {l.activo ? (
                                                        <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                                                            Activo
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                                                            Inactivo
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot className="bg-emerald-100 border-t-2 border-emerald-300">
                                    <tr>
                                        <td colSpan={4} className="px-2 py-2 text-right font-bold text-emerald-900">
                                            TOTAL
                                        </td>
                                        <td className="px-2 py-2 text-center bg-amber-100">
                                            <span className="text-base font-bold text-amber-700">
                                                {totalStock}
                                            </span>
                                        </td>
                                        <td className="px-2 py-2"></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>

                {/* Footer */}
                {!loading && !error && lotes.length > 0 && (
                    <div className="px-5 py-2 border-t border-emerald-100 bg-emerald-50">
                        <p className="text-[11px] text-emerald-700 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                                El <b>stock se descuenta por FEFO</b>: primero del lote más próximo a vencer con stock.
                                Los lotes con <b>stock = 0</b> no se muestran como próximos.
                            </span>
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}