// src/app/dashboard/inventarios/components/TablaInventario.jsx
'use client';

import { useMemo } from 'react';
import { AlertTriangle, Loader2, Package, RefreshCw } from 'lucide-react';

const MAX_FECHAS = 20;

export default function TablaInventario({
    productos,
    fechas,
    loading,
    error,
    onReintentar,
    puedeCerrar,
    onObservacionChange,
}) {
    const modoFecha = fechas.length <= MAX_FECHAS;
    const columnas = useMemo(() => {
        if (modoFecha) {
            return fechas.map(f => ({
                key: f,
                label: new Date(f + 'T00:00:00').toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit' }),
                esSemana: false,
            }));
        }
        return [
            { key: 'sem1', label: 'Sem 1', esSemana: true, rango: [1, 7] },
            { key: 'sem2', label: 'Sem 2', esSemana: true, rango: [8, 14] },
            { key: 'sem3', label: 'Sem 3', esSemana: true, rango: [15, 21] },
            { key: 'sem4', label: 'Sem 4', esSemana: true, rango: [22, 31] },
        ];
    }, [fechas, modoFecha]);

    const valorCelda = (prod, col) => {
        const mapa = prod.movimientos_por_fecha || {};
        if (!col.esSemana) {
            return mapa[col.key] || { aumento: 0, traspaso_entrante: 0 };
        }
        const [ini, fin] = col.rango;
        let aumento = 0, traspaso = 0;
        for (const [fecha, movs] of Object.entries(mapa)) {
            const d = new Date(fecha + 'T00:00:00').getDate();
            if (d >= ini && d <= fin) {
                aumento += Number(movs.aumento) || 0;
                traspaso += Number(movs.traspaso_entrante) || 0;
            }
        }
        return { aumento, traspaso_entrante: traspaso };
    };

    const calcularFinal = (prod) => {
        const inicial = Number(prod.stock_inicial) || 0;
        const aumentos = Number(prod.total_aumentos) || 0;
        const ventas = Number(prod.total_ventas) || 0;
        const traspSal = Number(prod.total_traspasos_salientes) || 0;
        const traspEnt = Number(prod.total_traspasos_entrantes) || 0;
        const ajustes = Number(prod.total_ajustes) || 0;
        return inicial + aumentos - ventas - traspSal + traspEnt + ajustes;
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[40vh] flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                <p className="text-sm text-emerald-800 font-medium">Cargando inventario...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-xl border border-red-200 border-l-4 border-l-red-400 min-h-[40vh] flex flex-col items-center justify-center px-4">
                <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
                <p className="text-sm text-red-700 font-medium">No se pudo cargar el inventario</p>
                <p className="text-xs text-red-500 mt-1 text-center max-w-md">{error}</p>
                <button
                    onClick={onReintentar}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-emerald-50 rounded-lg transition-colors font-semibold text-sm"
                >
                    <RefreshCw className="w-4 h-4" />
                    Reintentar
                </button>
            </div>
        );
    }

    if (!productos?.length) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[40vh] flex flex-col items-center justify-center px-4">
                <Package className="w-10 h-10 text-emerald-300 mb-3" />
                <p className="text-sm text-emerald-800 font-medium">No hay productos activos en esta sucursal</p>
                <p className="text-xs text-emerald-600 mt-1">Cargá stock desde traspasos para empezar.</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 overflow-hidden h-full flex flex-col">
            <div className="overflow-x-auto overflow-y-auto flex-1">
                <table className="w-full table-fixed text-xs sm:text-sm divide-y divide-emerald-200">
                    <thead className="sticky top-0 z-20 text-emerald-50">
                        <tr className="bg-emerald-900">
                            <th className="px-2 sm:px-3 py-2 text-left font-medium">
                                Producto
                            </th>
                            <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-emerald-800 border-l border-emerald-700">
                                Inicial
                            </th>
                            {columnas.map(c => (
                                <th key={c.key} className="w-12 sm:w-14 px-1 sm:px-2 py-2 text-center font-medium">
                                    {c.label}
                                </th>
                            ))}
                            <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-red-800 border-l border-red-700">
                                Ventas
                            </th>
                            <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-amber-700 border-l border-amber-600">
                                Final
                            </th>
                            <th className="px-2 sm:px-3 py-2 text-left font-medium border-l border-emerald-700">
                                Observaciones
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100">
                        {productos.map((prod) => {
                            const finalCalculado = calcularFinal(prod);

                            return (
                                <tr key={prod.producto_id} className="hover:bg-amber-50/40 even:bg-emerald-50/20 transition-colors">
                                    <td className="px-2 sm:px-3 py-1.5 sm:py-2">
                                        <div className="font-semibold text-emerald-950 text-sm sm:text-base lg:text-[15px] leading-tight truncate">
                                            {prod.producto_nombre}
                                        </div>
                                        <div className="text-[10px] sm:text-xs text-emerald-600 mt-0.5 truncate">
                                            {prod.producto_codigo} · {prod.categoria_nombre || '—'}
                                        </div>
                                    </td>
                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-emerald-50/60 border-l border-emerald-100">
                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs sm:text-sm">
                                            {prod.stock_inicial ?? 0}
                                        </span>
                                    </td>
                                    {columnas.map(c => {
                                        const { aumento, traspaso_entrante } = valorCelda(prod, c);
                                        const tieneAlgo = aumento > 0 || traspaso_entrante > 0;
                                        return (
                                            <td key={c.key} className="px-1 sm:px-2 py-1.5 sm:py-2 text-center">
                                                {tieneAlgo ? (
                                                    <div className="flex flex-col items-center gap-0.5">
                                                        {aumento > 0 && (
                                                            <span className="inline-block px-1 py-0.5 rounded-md text-[10px] sm:text-xs font-bold bg-emerald-100 text-emerald-700">
                                                                +{aumento}
                                                            </span>
                                                        )}
                                                        {traspaso_entrante > 0 && (
                                                            <span className="inline-block px-1 py-0.5 rounded-md text-[10px] sm:text-xs font-bold bg-amber-100 text-amber-700">
                                                                +{traspaso_entrante}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-emerald-200">—</span>
                                                )}
                                            </td>
                                        );
                                    })}
                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-red-50/60 border-l border-red-100">
                                        {Number(prod.total_ventas) > 0 ? (
                                            <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-red-100 text-red-700 font-bold text-xs sm:text-sm">
                                                -{prod.total_ventas}
                                            </span>
                                        ) : (
                                            <span className="text-emerald-300">0</span>
                                        )}
                                    </td>
                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-amber-50/60 border-l border-amber-100">
                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 font-bold text-xs sm:text-sm">
                                            {finalCalculado}
                                        </span>
                                    </td>
                                    <td className="px-2 sm:px-3 py-1.5 sm:py-2 border-l border-emerald-100">
                                        <input
                                            type="text"
                                            defaultValue={prod.observaciones || ''}
                                            onBlur={(e) => onObservacionChange(prod.producto_id, e.target.value)}
                                            placeholder="Notas..."
                                            className="w-full text-xs sm:text-sm text-emerald-950 placeholder-emerald-400 bg-emerald-50/40 ring-1 ring-emerald-200 rounded-md px-1.5 sm:px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-colors"
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}