// src/app/dashboard/inventarios/components/Header.jsx
'use client';

import { ChevronLeft, ChevronRight, Save, Loader2, RefreshCw, Calendar, CheckCircle, Package } from 'lucide-react';

export default function Header({
    mesSeleccionado, setMesSeleccionado, sucursal,
    onAbrirBackup, onRecargar, loading,
    puedeBackup, tieneBackup,
}) {
    const mesAnterior = () => { const d = new Date(mesSeleccionado); d.setMonth(d.getMonth() - 1); setMesSeleccionado(d); };
    const mesSiguiente = () => { const d = new Date(mesSeleccionado); d.setMonth(d.getMonth() + 1); setMesSeleccionado(d); };

    const esMesActual = () => {
        const a = new Date();
        return mesSeleccionado.getMonth() === a.getMonth() && mesSeleccionado.getFullYear() === a.getFullYear();
    };

    return (
        <div className="bg-emerald-900 p-3 sm:p-4 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="bg-emerald-800 border border-emerald-700 p-2 rounded-lg shrink-0">
                        <Package className="h-6 w-6 text-amber-400" />
                    </div>
                    <div>
                        <h1 className="text-lg sm:text-xl font-bold text-emerald-50">Inventario mensual</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-2.5 py-0.5 rounded-full">
                                <span className="text-emerald-300 text-xs font-medium">Sucursal:</span>
                                <span className="font-semibold text-emerald-50 text-xs truncate">{sucursal?.nombre || '—'}</span>
                            </div>
                            {tieneBackup && (
                                <span className="inline-flex items-center gap-1 text-xs bg-amber-400 text-emerald-950 px-2.5 py-0.5 rounded-full font-semibold">
                                    <CheckCircle className="w-3 h-3" /> Backup guardado
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* Navegador de mes */}
                    <div className="flex items-center gap-1 bg-emerald-800 border border-emerald-700 rounded-full px-1">
                        <button onClick={mesAnterior} className="p-1.5 text-emerald-200 hover:text-amber-300 hover:bg-emerald-700 rounded-full transition-colors">
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <div className="relative">
                            <select
                                value={`${mesSeleccionado.getFullYear()}-${String(mesSeleccionado.getMonth() + 1).padStart(2, '0')}`}
                                onChange={(e) => {
                                    const [y, m] = e.target.value.split('-');
                                    setMesSeleccionado(new Date(parseInt(y), parseInt(m) - 1, 1));
                                }}
                                className="appearance-none bg-emerald-800 text-emerald-50 text-sm rounded-full px-3 py-1.5 pr-8 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                            >
                                {Array.from({ length: 24 }).map((_, i) => {
                                    const d = new Date(); d.setMonth(d.getMonth() - i);
                                    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                                    const nom = d.toLocaleString('es', { month: 'long', year: 'numeric' });
                                    return <option key={val} value={val}>{nom}</option>;
                                })}
                            </select>
                            <Calendar className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-amber-400 pointer-events-none" />
                        </div>
                        <button onClick={mesSiguiente} disabled={esMesActual()} className="p-1.5 text-emerald-200 hover:text-amber-300 hover:bg-emerald-700 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Recargar */}
                    <button
                        onClick={onRecargar}
                        disabled={loading}
                        className="p-2 rounded-full bg-emerald-800 border border-emerald-700 hover:bg-emerald-700 text-emerald-200 disabled:opacity-50 transition-colors"
                        title="Recargar"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>

                    {/* Guardar backup */}
                    {puedeBackup && (
                        <button
                            onClick={onAbrirBackup}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-full transition-colors"
                        >
                            <Save className="w-3.5 h-3.5" />
                            Guardar backup
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}