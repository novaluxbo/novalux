// src/app/dashboard/ventas/components/ModalReciboVenta.jsx
'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Printer, Loader2 } from 'lucide-react';
import ReciboVenta from './ReciboVenta';
import { useReciboVenta } from '../hooks/useReciboVenta';

export default function ModalReciboVenta({
    abierto,
    onCerrar,
    ventas,       // array de filas (1 o varias)
    sucursal,
    vendedor,
    cliente,
    tipoRecibo = 'individual',
}) {
    const { reciboRef, descargando, descargarPng } = useReciboVenta();

    const items = useMemo(() => ventas || [], [ventas]);
    const totales = useMemo(() => {
        const totalUnidades = items.reduce((a, x) => a + Number(x.cantidad || 0), 0);
        const montoBruto = items.reduce((a, x) => a + Number(x.monto_bruto || 0), 0);
        const descuento = items.reduce((a, x) => a + Number(x.descuento_venta || 0), 0);
        const montoTotal = items.reduce((a, x) => a + Number(x.monto_total || 0), 0);
        return {
            totalUnidades,
            montoBruto: +montoBruto.toFixed(2),
            descuento: +descuento.toFixed(2),
            montoTotal: +montoTotal.toFixed(2),
        };
    }, [items]);

    const recibo = items[0];

    if (!abierto || !recibo) return null;

    const nombreArchivo = `recibo-${recibo.id}-${new Date(recibo.fecha_venta).toISOString().split('T')[0]}.png`;

    const handleImprimir = () => {
        window.print();
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
                onClick={onCerrar}
            >
                <motion.div
                    initial={{ scale: 0.97, y: 8 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.97, y: 8 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-emerald-200"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 bg-emerald-900 text-emerald-50">
                        <div>
                            <h2 className="text-sm font-bold">
                                Recibo de venta · {tipoRecibo === 'grupo' ? 'Consolidado' : `#${recibo.id}`}
                            </h2>
                            <p className="text-xs text-amber-400">
                                {cliente?.nombre_cliente || recibo.nombre_cliente} · {items.length} producto(s)
                            </p>
                        </div>
                        <button
                            onClick={onCerrar}
                            className="p-1.5 rounded-full hover:bg-emerald-800 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Recibo */}
                    <div className="flex-1 overflow-y-auto bg-gray-100 p-4">
                        <ReciboVenta
                            ref={reciboRef}
                            recibo={recibo}
                            sucursal={sucursal}
                            vendedor={vendedor}
                            cliente={cliente}
                            items={items}
                            totales={totales}
                            tipoRecibo={tipoRecibo}
                        />
                    </div>

                    {/* Footer acciones */}
                    <div className="px-4 py-3 bg-emerald-50 border-t border-emerald-200 flex items-center justify-end gap-2">
                        {/* <button
                            onClick={onCerrar}
                            className="px-3 py-2 text-sm rounded-full border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-colors"
                        >
                            Cerrar
                        </button> */}
                        <button
                            onClick={handleImprimir}
                            className="px-3 py-2 text-sm rounded-full border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5"
                        >
                            <Printer className="w-4 h-4" />
                            Imprimir
                        </button>
                        <button
                            onClick={() => descargarPng(nombreArchivo)}
                            disabled={descargando}
                            className="px-3 py-2 text-sm rounded-full bg-amber-400 hover:bg-amber-300 text-emerald-950 font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                            {descargando ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Generando...</>
                            ) : (
                                <><Download className="w-4 h-4" /> Descargar Imagen</>
                            )}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}