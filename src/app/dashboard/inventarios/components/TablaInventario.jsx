// src/app/dashboard/inventarios/components/TablaInventario.jsx
'use client';

import { Fragment, useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle, Loader2, Package } from 'lucide-react';
import DetalleProducto from './DetalleProducto';

const MAX_FECHAS = 20;

export default function TablaInventario({
    productos,
    fechas,
    loading,
    puedeCerrar,
    onObservacionChange,
}) {
    const [expandidos, setExpandidos] = useState({});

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

    const toggleExpandido = (id) => {
        setExpandidos(prev => ({ ...prev, [id]: !prev[id] }));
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

    if (!productos?.length) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[40vh] flex flex-col items-center justify-center px-4">
                <Package className="w-10 h-10 text-emerald-300 mb-3" />
                <p className="text-sm text-emerald-800 font-medium">No hay productos activos en esta sucursal</p>
                <p className="text-xs text-emerald-600 mt-1">Cargá stock desde traspasos para empezar.</p>
            </div>
        );
    }

    const totalColumnas = 2 + 1 + columnas.length + 1 + 1 + 1;

    return (
        <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 overflow-hidden">
            <div className="overflow-x-auto max-h-[75vh] overflow-y-auto">
                <table className="min-w-full text-xs divide-y divide-emerald-200">
                    <thead className="sticky top-0 z-20 text-emerald-50">
                        <tr className="bg-emerald-900">
                            <th className="px-2 py-2.5 text-left font-medium w-8"></th>
                            <th className="px-2 py-2.5 text-left font-medium min-w-[180px]">Producto</th>
                            <th className="px-2 py-2.5 text-center font-medium bg-emerald-800 border-l border-emerald-700">
                                Inicial
                            </th>

                            {columnas.map(c => (
                                <th key={c.key} className="px-2 py-2.5 text-center font-medium">{c.label}</th>
                            ))}

                            <th className="px-2 py-2.5 text-center font-medium bg-red-800 border-l border-red-700">
                                Ventas
                            </th>
                            <th className="px-2 py-2.5 text-center font-medium bg-amber-700 border-l border-amber-600">
                                Final
                            </th>

                            <th className="px-2 py-2.5 text-left font-medium min-w-[200px] border-l border-emerald-700">
                                Observaciones
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100">
                        {productos.map((prod) => {
                            const abierto = expandidos[prod.producto_id];
                            const finalCalculado = calcularFinal(prod);
                            const finalGuardado = Number(prod.stock_final) || 0;
                            const stockSistema = Number(prod.stock_sistema) || 0;
                            const difFormulaVsSistema = finalCalculado - stockSistema;
                            const hayInconsistencia = prod.tiene_backup && Math.abs(difFormulaVsSistema) > 0;

                            return (
                                <Fragment key={prod.producto_id}>
                                    <tr className="hover:bg-amber-50/40 even:bg-emerald-50/20 transition-colors">
                                        <td className="px-2 py-2 text-center">
                                            <button
                                                onClick={() => toggleExpandido(prod.producto_id)}
                                                className="p-1 hover:bg-emerald-100 rounded-md transition-colors"
                                            >
                                                {abierto
                                                    ? <ChevronDown className="w-3.5 h-3.5 text-emerald-700" />
                                                    : <ChevronRight className="w-3.5 h-3.5 text-emerald-700" />}
                                            </button>
                                        </td>
                                        <td className="px-2 py-2">
                                            <div className="font-semibold text-emerald-950 truncate max-w-[180px]">
                                                {prod.producto_nombre}
                                            </div>
                                            <div className="text-[10px] text-emerald-600">
                                                {prod.producto_codigo} · {prod.categoria_nombre || '—'}
                                            </div>
                                        </td>
                                        <td className="px-2 py-2 text-center bg-emerald-50/60 border-l border-emerald-100">
                                            <span className="inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                                                {prod.stock_inicial ?? 0}
                                            </span>
                                        </td>

                                        {columnas.map(c => {
                                            const { aumento, traspaso_entrante } = valorCelda(prod, c);
                                            const tieneAlgo = aumento > 0 || traspaso_entrante > 0;
                                            return (
                                                <td key={c.key} className="px-2 py-2 text-center">
                                                    {tieneAlgo ? (
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            {aumento > 0 && (
                                                                <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700">
                                                                    +{aumento}
                                                                </span>
                                                            )}
                                                            {traspaso_entrante > 0 && (
                                                                <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-700">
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

                                        <td className="px-2 py-2 text-center bg-red-50/60 border-l border-red-100">
                                            {Number(prod.total_ventas) > 0 ? (
                                                <span className="inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md bg-red-100 text-red-700 font-bold">
                                                    -{prod.total_ventas}
                                                </span>
                                            ) : (
                                                <span className="text-emerald-300">0</span>
                                            )}
                                        </td>

                                        <td className="px-2 py-2 text-center bg-amber-50/60 border-l border-amber-100">
                                            <div className="flex items-center justify-center gap-1">
                                                <span className={`inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md font-bold ${hayInconsistencia
                                                    ? 'bg-amber-200 text-amber-800'
                                                    : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                    {finalCalculado}
                                                </span>
                                                {hayInconsistencia && (
                                                    <span
                                                        className="cursor-help text-amber-600 hover:text-amber-800"
                                                        title={`Final calculado: ${finalCalculado}\nFinal guardado (backup): ${finalGuardado}\nStock sistema: ${stockSistema}\nDiferencia: ${difFormulaVsSistema > 0 ? '+' : ''}${difFormulaVsSistema}`}
                                                    >
                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-2 py-2 border-l border-emerald-100">
                                            <input
                                                type="text"
                                                defaultValue={prod.observaciones || ''}
                                                onBlur={(e) => onObservacionChange(prod.producto_id, e.target.value)}
                                                placeholder="Notas..."
                                                className="w-full text-xs text-emerald-950 placeholder-emerald-400 bg-emerald-50/40 ring-1 ring-emerald-200 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-colors"
                                            />
                                        </td>
                                    </tr>
                                    {abierto && (
                                        <tr>
                                            <td colSpan={totalColumnas} className="bg-emerald-50/40 p-3 border-t border-emerald-100">
                                                <DetalleProducto producto={prod} finalCalculado={finalCalculado} />
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}