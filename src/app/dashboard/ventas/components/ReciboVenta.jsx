// src/app/dashboard/ventas/components/ReciboVenta.jsx
import { forwardRef } from 'react';
import { numeroALetras } from '@/utils/numeroALetras';

const NOVALUX_INFO = {
    nombre: 'NOVALUX BOLIVIA',
    direccion: 'Bolivia',
    telefono: '64080360 / 73002582',
    slogan: 'Prevención • Autocuidado • Bienestar | #PrevieneConNOVALUX',
};

const ReciboVenta = forwardRef(function ReciboVenta(
    { recibo, sucursal, vendedor, cliente, items, totales, tipoRecibo = 'individual', anulado = false },
    ref
) {
    const fecha = new Date(recibo.fecha_venta);
    const fechaStr = fecha.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const horaStr = fecha.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const numeroRecibo = `NV-${String(recibo.numero_recibo ?? recibo.id).padStart(4, '0')}`;

    return (
        <div
            ref={ref}
            className="bg-white text-gray-900 p-8 mx-auto relative overflow-hidden"
            style={{ width: '800px', fontFamily: 'Arial, sans-serif' }}
        >
            {/* Marca de agua para venta anulada (dentro del nodo capturado) */}
            {anulado && (
                <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{ zIndex: 10 }}
                >
                    <div
                        style={{
                            transform: 'rotate(-35deg)',
                            border: '6px solid rgba(220, 38, 38, 0.35)',
                            color: 'rgba(220, 38, 38, 0.45)',
                            padding: '24px 60px',
                            borderRadius: '12px',
                            fontSize: '72px',
                            fontWeight: 900,
                            letterSpacing: '8px',
                            textAlign: 'center',
                            lineHeight: 1,
                        }}
                    >
                        VENTA ANULADA
                    </div>
                </div>
            )}

            {/* Contenido */}
            <div className="relative" style={{ zIndex: 1 }}>
                {/* Encabezado */}
                <div className="flex justify-between items-start border-b-2 border-emerald-700 pb-4 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-16 h-16 bg-emerald-700 rounded-lg flex items-center justify-center text-white font-bold text-2xl">
                            N
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-emerald-900">{NOVALUX_INFO.nombre}</h1>
                            <p className="text-xs text-gray-600">{NOVALUX_INFO.direccion}</p>
                            <p className="text-xs text-gray-600">Pedidos: {NOVALUX_INFO.telefono}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <h2 className={`text-lg font-bold ${anulado ? 'text-red-600' : 'text-emerald-900'}`}>
                            {anulado ? 'NOTA DE VENTA — ANULADA' : 'NOTA DE VENTA'}
                        </h2>
                        <p className="text-sm font-semibold text-gray-700">N.º {numeroRecibo}</p>
                        <p className="text-xs text-gray-600">Fecha: {fechaStr} {horaStr}</p>
                        {sucursal && <p className="text-xs text-gray-600">Sucursal: {sucursal.nombre}</p>}
                    </div>
                </div>

                {/* Cliente */}
                <div className="mb-4 bg-emerald-50 rounded-lg p-3 border border-emerald-200">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                            <span className="text-gray-500 text-xs">CLIENTE</span>
                            <p className="font-semibold text-gray-900">{cliente?.nombre_cliente || recibo.nombre_cliente}</p>
                        </div>
                        <div>
                            <span className="text-gray-500 text-xs">CÓDIGO CLIENTE</span>
                            <p className="font-semibold text-gray-900">{cliente?.codigo_cliente || recibo.codigo_cliente || '—'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500 text-xs">TIPO CLIENTE</span>
                            <p className="font-semibold text-gray-900">{recibo.tipo_cliente}</p>
                        </div>
                        <div>
                            <span className="text-gray-500 text-xs">MÉTODO DE PAGO</span>
                            <p className="font-semibold text-gray-900 capitalize">{recibo.metodo_pago}</p>
                        </div>
                    </div>
                </div>

                {/* Tabla productos */}
                <table className="w-full text-sm mb-4">
                    <thead>
                        <tr className={`text-white ${anulado ? 'bg-red-700' : 'bg-emerald-700'}`}>
                            <th className="px-2 py-1.5 text-left">N.º</th>
                            <th className="px-2 py-1.5 text-left">CÓDIGO</th>
                            <th className="px-2 py-1.5 text-left">DESCRIPCIÓN</th>
                            <th className="px-2 py-1.5 text-center">CANT.</th>
                            <th className="px-2 py-1.5 text-right">PRECIO UNIT.</th>
                            <th className="px-2 py-1.5 text-right">SUBTOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((it, idx) => (
                            <tr key={it.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-emerald-50/40'}>
                                <td className="px-2 py-1.5">{idx + 1}</td>
                                <td className="px-2 py-1.5">{it.codigo_producto}</td>
                                <td className="px-2 py-1.5">{it.nombre_producto}</td>
                                <td className="px-2 py-1.5 text-center">{it.cantidad}</td>
                                <td className="px-2 py-1.5 text-right">Bs. {Number(it.precio_unitario).toFixed(2)}</td>
                                <td className="px-2 py-1.5 text-right font-semibold">Bs. {Number(it.monto_total).toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Totales */}
                <div className="flex justify-end mb-4">
                    <div className={`w-64 space-y-1 text-sm ${anulado ? 'opacity-70' : ''}`}>
                        <div className="flex justify-between">
                            <span className="text-gray-600">TOTAL UNIDADES</span>
                            <span className={`font-semibold ${anulado ? 'line-through' : ''}`}>{totales.totalUnidades}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">MONTO BRUTO</span>
                            <span className={`font-semibold ${anulado ? 'line-through' : ''}`}>Bs. {totales.montoBruto.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">DESCUENTO</span>
                            <span className={`font-semibold text-amber-600 ${anulado ? 'line-through' : ''}`}>- Bs. {totales.descuento.toFixed(2)}</span>
                        </div>
                        <div className={`flex justify-between text-base font-bold pt-1 border-t-2 ${anulado ? 'border-red-700' : 'border-emerald-700'}`}>
                            <span>TOTAL A PAGAR</span>
                            <span className={`${anulado ? 'text-red-600 line-through' : 'text-emerald-700'}`}>
                                Bs. {totales.montoTotal.toFixed(2)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Letras */}
                <div className={`mb-6 text-sm italic text-gray-700 border-l-4 pl-3 ${anulado ? 'border-red-500 line-through' : 'border-emerald-500'}`}>
                    Son: {numeroALetras(totales.montoTotal)}
                </div>

                {/* Firmas */}
                <div className="grid grid-cols-2 gap-8 mt-12">
                    <div className="text-center">
                        <div className="border-t border-gray-400 pt-1">
                            <p className="text-xs font-semibold text-gray-700">VENDEDOR</p>
                            <p className="text-xs text-gray-500">{vendedor?.nombre || '—'}</p>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="border-t border-gray-400 pt-1">
                            <p className="text-xs font-semibold text-gray-700">CLIENTE</p>
                            <p className="text-xs text-gray-500">{cliente?.nombre_cliente || recibo.nombre_cliente}</p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-8 pt-3 border-t border-gray-300 text-center text-[10px] text-gray-500">
                    <p>{NOVALUX_INFO.slogan}</p>
                    <p>Envíos a toda Bolivia · Pedidos: {NOVALUX_INFO.telefono}</p>
                </div>
            </div>
        </div>
    );
});

export default ReciboVenta;