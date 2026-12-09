// src/app/dashboard/ventas/components/TablaVentas.jsx
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, AlertCircle, X, FileText, Upload, ChevronDown, ChevronRight, Receipt, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermisos } from '@/hooks/usePermisos';
import { useVentaVoucher } from '../hooks/useVentaVoucher';
import VoucherModal from './VoucherModal';
import NotaInput from './NotaInput';
import ModalReciboVenta from './ModalReciboVenta';

const MOTIVOS_RAPIDOS = [
    'Error en el monto',
    'Pedido duplicado',
    'Solicitud del cliente',
    'Producto no disponible',
];

const FilaVenta = memo(function FilaVenta({
    v,
    i,
    puedeDepositar,
    puedeAnular,
    onVerVoucher,
    onMarcarDepositado,
    onAbrirAnulacion,
    onAbrirRecibo,
    anulando,
    actualizandoDeposito,
}) {
    const esAnulada = v.estado === 'anulada';
    const descuento = Number(v.descuento_venta) || 0;
    const precioUnit = Number(v.precio_unitario) || 0;
    const subtotal = Number(v.monto_total) || 0;
    const cantidad = Number(v.cantidad) || 0;

    // 👇 Número de recibo
    const numeroRecibo = v.numero_recibo
        ? `NV-${String(v.numero_recibo).padStart(4, '0')}`
        : `#${v.id}`;

    return (
        <div
            onDoubleClick={() => onAbrirRecibo?.([v], 'individual')}
            className={`group relative border-b border-emerald-100 last:border-b-0 hover:bg-emerald-50/40 transition-colors cursor-pointer ${esAnulada ? 'bg-red-50/40' : ''
                }`}
            title="Doble click para ver recibo individual"
        >
            <div className="flex items-stretch">
                {/* ── Columna izquierda: N.º recibo ── */}
                <div className="w-24 shrink-0 flex flex-col items-center justify-center bg-emerald-50 border-r border-emerald-100 px-1 py-2">
                    <span className="text-[10px] uppercase tracking-wide text-emerald-600 font-medium leading-tight">
                        N.º recibo
                    </span>
                    <span className="text-xs font-bold text-emerald-800 font-mono leading-tight mt-0.5">
                        {numeroRecibo}
                    </span>
                </div>

                {/* ── Contenido ── */}
                <div className="flex-1 min-w-0 px-3 py-2.5">
                    {/* Línea 1: producto + precio */}
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-base text-gray-900 truncate">
                                    {v.nombre_producto}
                                </span>
                                {esAnulada && (
                                    <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-medium">
                                        ANULADA
                                    </span>
                                )}
                            </div>
                            <div className="text-sm text-emerald-700">
                                {v.codigo_producto}
                                {v.categoria_nombre && ` · ${v.categoria_nombre}`}
                            </div>
                        </div>
                        <div className="text-right shrink-0">
                            <div className={`text-base font-bold ${esAnulada ? 'text-gray-400 line-through' : 'text-emerald-700'}`}>
                                Bs. {subtotal.toFixed(2)}
                            </div>
                            <div className="text-xs text-gray-500">
                                {cantidad} × Bs. {precioUnit.toFixed(2)}
                            </div>
                            {descuento > 0 && (
                                <div className="text-xs text-amber-600 font-medium">
                                    - Bs. {descuento.toFixed(2)}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Línea 2: acciones */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {v.comprobante_url ? (
                            <button
                                onClick={(e) => { e.stopPropagation(); onVerVoucher(v); }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full hover:bg-emerald-200 transition-colors"
                            >
                                <FileText className="w-3.5 h-3.5" /> Ver comprobante
                            </button>
                        ) : (
                            <button
                                onClick={(e) => { e.stopPropagation(); onVerVoucher(v); }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200 rounded-full hover:bg-amber-200 transition-colors"
                            >
                                <Upload className="w-3.5 h-3.5" /> Subir comprobante
                            </button>
                        )}

                        {puedeDepositar && (
                            <label
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-white border border-emerald-200 rounded-full hover:bg-emerald-50 transition-colors cursor-pointer"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <input
                                    type="checkbox"
                                    checked={!!v.depositado}
                                    disabled={esAnulada || actualizandoDeposito === v.id}
                                    onChange={(e) => onMarcarDepositado(v.id, e.target.checked)}
                                    className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                                />
                                <span className={v.depositado ? 'text-emerald-700' : 'text-gray-500'}>
                                    {v.depositado ? 'Depositado' : 'Sin depositar'}
                                </span>
                            </label>
                        )}

                        <div className="flex-1 min-w-[160px] max-w-[300px]" onClick={(e) => e.stopPropagation()}>
                            <NotaInput
                                ventaId={v.id}
                                initialValue={v.nota_individual || ''}
                                disabled={esAnulada}
                            />
                        </div>

                        {esAnulada ? (
                            <span className="text-xs text-red-600 italic truncate max-w-[220px]" title={v.motivo_anulacion}>
                                Motivo: {v.motivo_anulacion || '—'}
                            </span>
                        ) : puedeAnular ? (
                            <button
                                onClick={(e) => { e.stopPropagation(); onAbrirAnulacion(v); }}
                                disabled={anulando === v.id}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-red-300 text-red-600 rounded-full hover:bg-red-500 hover:text-white hover:border-red-500 disabled:opacity-40 transition-colors"
                            >
                                {anulando === v.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                                Anular
                            </button>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
});

function GrupoVenta({ grupo, puedeDepositar, puedeAnular, ...handlers }) {
    const [expandido, setExpandido] = useState(false);

    const totalUnidades = grupo.ventas.reduce((a, v) => a + Number(v.cantidad || 0), 0);
    const montoBruto = grupo.ventas.reduce((a, v) => a + Number(v.monto_bruto || 0), 0);
    const descuento = grupo.ventas.reduce((a, v) => a + Number(v.descuento_venta || 0), 0);
    const total = grupo.ventas.reduce((a, v) => a + Number(v.monto_total || 0), 0);
    const anuladas = grupo.ventas.filter(v => v.estado === 'anulada').length;
    const activas = grupo.ventas.length - anuladas;

    const primera = grupo.ventas[0];

    const fecha = new Date(grupo.fecha);
    const fechaStr = fecha.toLocaleDateString('es-BO', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
    });

    const metodoColor = grupo.metodo_pago === 'efectivo'
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : 'bg-amber-100 text-amber-800 border-amber-200';

    const tipoColor = primera.tipo_cliente === 'Mayorista'
        ? 'bg-purple-100 text-purple-800 border-purple-200'
        : 'bg-blue-100 text-blue-800 border-blue-200';

    return (
        <div className="border-b border-emerald-200 last:border-b-0">
            {/* Header tarjeta */}
            <div
                className={`cursor-pointer transition-colors ${expandido ? 'bg-teal-900' : 'bg-teal-900/95 hover:bg-teal-800'
                    }`}
                onClick={() => setExpandido(!expandido)}
            >
                <div className="flex items-stretch">
                    {/* Columna N.º venta */}
                    <div className="w-24 shrink-0 flex flex-col items-center justify-center bg-teal-950 border-r border-teal-800 px-1 py-2">
                        <span className="text-[10px] uppercase tracking-wide text-teal-400 font-medium leading-tight">
                            N.º venta
                        </span>
                        <span className="text-sm font-bold text-amber-300 font-mono leading-tight mt-0.5">
                            {String(grupo.orden).padStart(3, '0')}
                        </span>
                    </div>

                    <div className="flex-1 min-w-0 px-3 py-3">
                        <div className="flex items-center justify-between gap-3">
                            {/* Izquierda */}
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="text-teal-300 shrink-0">
                                    {expandido ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm sm:text-base font-bold text-teal-50 capitalize">
                                            📅 {fechaStr}
                                        </span>
                                        <span className="text-xs text-teal-400">·</span>
                                        <span className="text-sm sm:text-base font-semibold text-amber-300 truncate">
                                            {grupo.cliente}
                                        </span>
                                        {primera.codigo_cliente && (
                                            <span className="text-xs text-teal-400 font-mono">
                                                {primera.codigo_cliente}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs sm:text-sm text-teal-300 mt-0.5">
                                        Vendedor: {grupo.vendedor || '—'}
                                        {grupo.sucursal_nombre && ` · ${grupo.sucursal_nombre}`}
                                    </div>
                                </div>
                            </div>

                            {/* Derecha */}
                            <div className="flex items-center gap-2 shrink-0">
                                <div className="hidden md:flex items-center gap-1">
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-800 text-teal-100 border border-teal-700">
                                        {grupo.ventas.length} prod.
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-800 text-teal-100 border border-teal-700">
                                        {totalUnidades} u.
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${tipoColor}`}>
                                        {primera.tipo_cliente}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${metodoColor}`}>
                                        {grupo.metodo_pago}
                                    </span>
                                    {anuladas > 0 && (
                                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/30 text-red-100 border border-red-400/40">
                                            {anuladas} anul.
                                        </span>
                                    )}
                                </div>

                                <div className="text-right">
                                    <div className="text-xs text-teal-400">
                                        {grupo.ventas.length} recibo{grupo.ventas.length !== 1 ? 's' : ''}
                                    </div>
                                    <div className="text-base sm:text-lg font-bold text-amber-300">
                                        Bs. {total.toFixed(2)}
                                    </div>
                                    {descuento > 0 && (
                                        <div className="text-xs text-amber-400">
                                            - Bs. {descuento.toFixed(2)}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={(e) => { e.stopPropagation(); handlers.onAbrirRecibo(grupo.ventas, 'grupo'); }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-amber-300 hover:bg-amber-200 text-teal-950 rounded-full font-semibold transition-colors"
                                    title="Ver recibo consolidado del grupo"
                                >
                                    <Receipt className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Recibo</span>
                                </button>
                            </div>
                        </div>

                        {/* Segunda línea móvil */}
                        <div className="md:hidden flex items-center gap-1 mt-2 ml-7 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-800 text-teal-100 border border-teal-700">
                                {grupo.ventas.length} prod. · {totalUnidades} u.
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${tipoColor}`}>
                                {primera.tipo_cliente}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${metodoColor}`}>
                                {grupo.metodo_pago}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filas expandidas como cards */}
            <AnimatePresence initial={false}>
                {expandido && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden bg-white"
                    >
                        {grupo.ventas.map((v, i) => (
                            <FilaVenta
                                key={v.id}
                                v={v}
                                i={i}
                                puedeDepositar={puedeDepositar}
                                puedeAnular={puedeAnular}
                                anulando={handlers.anulando}
                                actualizandoDeposito={handlers.actualizandoDeposito}
                                onVerVoucher={handlers.onVerVoucher}
                                onMarcarDepositado={handlers.onMarcarDepositado}
                                onAbrirAnulacion={handlers.onAbrirAnulacion}
                                onAbrirRecibo={handlers.onAbrirRecibo}
                            />
                        ))}

                        {/* Footer del grupo: subtotales */}
                        <div className="bg-emerald-50/60 border-t border-emerald-200 px-3 py-2.5 flex items-center justify-between text-sm">
                            <div className="text-emerald-700">
                                {activas} activa{activas !== 1 ? 's' : ''}
                                {anuladas > 0 && ` · ${anuladas} anulada${anuladas > 1 ? 's' : ''}`}
                            </div>
                            <div className="flex items-center gap-3 text-emerald-800">
                                <span>
                                    Bruto: <b className="text-gray-900">Bs. {montoBruto.toFixed(2)}</b>
                                </span>
                                {descuento > 0 && (
                                    <span>
                                        Desc.: <b className="text-amber-600">- Bs. {descuento.toFixed(2)}</b>
                                    </span>
                                )}
                                <span className="text-base">
                                    Total: <b className="text-emerald-700">Bs. {total.toFixed(2)}</b>
                                </span>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function agruparVentas(ventas) {
    const grupos = new Map();
    for (const v of ventas) {
        const fecha = new Date(v.fecha_venta);
        const dia = fecha.toISOString().split('T')[0];
        const key = `${dia}|${v.cliente_id}|${v.vendedor_id}|${v.sucursal_id}|${v.metodo_pago}|${v.comprobante_url || ''}`;
        if (!grupos.has(key)) {
            // En agruparVentas, dentro del if (!grupos.has(key)):
            grupos.set(key, {
                key,
                fecha: dia,
                cliente: v.nombre_cliente,
                cliente_id: v.cliente_id,
                vendedor: v.vendedor_nombre || v.vendedor || null,
                vendedor_id: v.vendedor_id,
                sucursal_id: v.sucursal_id,
                sucursal_nombre: v.sucursal_nombre || null,   // 👈 nuevo
                metodo_pago: v.metodo_pago,
                ventas: [],
            });
        }
        grupos.get(key).ventas.push(v);
    }
    return [...grupos.values()].sort((a, b) => {
        if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
        return b.ventas[0].id - a.ventas[0].id;
    });
}

export default function TablaVentas({
    ventas,
    loading,
    loadingMore,
    hasMore,
    onCargarMas,
    onAnular,
    onMarcarDepositado,
    anulando,
    actualizandoDeposito,
    actualizarEnMemoria,
    currentSucursal,
    currentUser,
}) {
    const { puede, loading: permisosLoading } = usePermisos();
    const puedeDepositar = puede('ventas.depositar');
    const puedeAnular = puede('ventas.anular');

    const { actualizarVoucher } = useVentaVoucher();
    const [voucherAbierto, setVoucherAbierto] = useState(null);
    const loadMoreRef = useRef(null);

    const [ventaAAnular, setVentaAAnular] = useState(null);
    const [motivoRapido, setMotivoRapido] = useState(null);
    const [motivoDetalle, setMotivoDetalle] = useState('');
    const [procesandoAnulacion, setProcesandoAnulacion] = useState(false);

    // Recibo
    const [reciboAbierto, setReciboAbierto] = useState(null);
    // { ventas: [], tipo: 'individual' | 'grupo' }

    const grupos = useMemo(() => agruparVentas(ventas || []), [ventas]);

    useEffect(() => {
        if (!loadMoreRef.current || !hasMore || loadingMore) return;
        const obs = new IntersectionObserver(
            (entries) => { if (entries[0].isIntersecting) onCargarMas?.(); },
            { threshold: 0.1, rootMargin: '200px' }
        );
        obs.observe(loadMoreRef.current);
        return () => obs.disconnect();
    }, [hasMore, loadingMore, onCargarMas]);

    const handleMarcarDepositado = useCallback(async (ventaId, checked) => {
        const res = await onMarcarDepositado(ventaId, checked);
        if (res?.success === false) {
            toast.error(res.error || 'Error al actualizar');
            return res;
        }
        actualizarEnMemoria?.(ventaId, { depositado: checked });
        return res;
    }, [onMarcarDepositado, actualizarEnMemoria]);

    const abrirModalAnulacion = useCallback((venta) => {
        setVentaAAnular(venta);
        setMotivoRapido(null);
        setMotivoDetalle('');
    }, []);

    const handleVerVoucher = useCallback((venta) => {
        setVoucherAbierto(venta);
    }, []);

    const handleAbrirRecibo = useCallback((ventasRecibo, tipo) => {
        setReciboAbierto({ ventas: ventasRecibo, tipo });
    }, []);

    const confirmarAnulacion = async () => {
        const motivo = motivoRapido || motivoDetalle.trim();
        if (!motivo) { toast.error('Ingresá un motivo'); return; }
        setProcesandoAnulacion(true);
        try {
            const res = await onAnular(ventaAAnular.id, motivo);
            if (res?.success !== false) {
                toast.success('Venta anulada');
                setVentaAAnular(null);
            }
        } finally {
            setProcesandoAnulacion(false);
        }
    };

    if (permisosLoading) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[60vh] flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                <p className="text-sm text-emerald-800">Cargando permisos...</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[60vh] flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                <p className="text-sm text-emerald-800">Cargando ventas...</p>
            </div>
        );
    }

    if (!ventas?.length) {
        return (
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 min-h-[60vh] flex flex-col items-center justify-center px-4">
                <FileText className="w-10 h-10 text-emerald-300 mb-3" />
                <p className="text-sm text-emerald-800 font-medium">No hay ventas en este mes</p>
                <p className="text-xs text-emerald-600 text-center mt-1">
                    Probá navegar a otro mes o ajustar los filtros.
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 overflow-hidden">
                <div className="max-h-[70vh] overflow-y-auto">
                    {grupos.map((grupo, index) => (
                        <GrupoVenta
                            key={grupo.key}
                            grupo={{ ...grupo, orden: index + 1 }}   // 👈 número de venta consecutivo
                            puedeDepositar={puedeDepositar}
                            puedeAnular={puedeAnular}
                            anulando={anulando}
                            actualizandoDeposito={actualizandoDeposito}
                            onVerVoucher={handleVerVoucher}
                            onMarcarDepositado={handleMarcarDepositado}
                            onAbrirAnulacion={abrirModalAnulacion}
                            onAbrirRecibo={handleAbrirRecibo}
                        />
                    ))}
                </div>

                {hasMore && (
                    <div ref={loadMoreRef} className="py-3 text-center">
                        {loadingMore ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cargando más...
                            </span>
                        ) : (
                            <div className="h-6" />
                        )}
                    </div>
                )}
            </div>

            {/* Modal anulación (igual que antes) */}
            <AnimatePresence>
                {ventaAAnular && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.94, y: 8 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.94, y: 8 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-emerald-200"
                        >
                            <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-200 bg-emerald-900">
                                <h3 className="text-sm font-semibold flex items-center gap-2 text-emerald-50">
                                    <AlertCircle className="w-4 h-4 text-amber-400" />
                                    Anular venta #{ventaAAnular.id}
                                </h3>
                                <button onClick={() => setVentaAAnular(null)} className="p-1 hover:bg-emerald-800 rounded-full text-emerald-200">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-4 space-y-3">
                                <div>
                                    <p className="text-xs font-medium text-emerald-900 mb-1.5">Motivo rápido</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {MOTIVOS_RAPIDOS.map((m) => (
                                            <button
                                                key={m}
                                                onClick={() => {
                                                    const nuevo = motivoRapido === m ? null : m;
                                                    setMotivoRapido(nuevo);
                                                    if (nuevo) setMotivoDetalle('');
                                                }}
                                                className={`text-xs px-2 py-1.5 rounded border transition-colors ${motivoRapido === m ? 'border-red-500 bg-red-50 text-red-700 font-medium' : 'border-emerald-200 text-emerald-800 hover:border-red-300 hover:bg-red-50'}`}
                                            >
                                                {m}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-emerald-900 mb-1">
                                        Detalle adicional {motivoRapido ? '(opcional)' : ''}
                                    </p>
                                    <textarea
                                        value={motivoDetalle}
                                        onChange={(e) => setMotivoDetalle(e.target.value)}
                                        rows={3}
                                        placeholder="Describí el motivo con más detalle..."
                                        className="w-full text-sm text-gray-900 placeholder-emerald-400 ring-1 ring-emerald-300 rounded px-2 py-1.5 resize-none focus:ring-2 focus:ring-emerald-500 bg-emerald-50/40"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2 px-4 pb-4">
                                <button
                                    onClick={() => setVentaAAnular(null)}
                                    className="flex-1 text-sm py-2 border border-emerald-300 rounded text-emerald-800 hover:bg-emerald-50 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={confirmarAnulacion}
                                    disabled={procesandoAnulacion || (!motivoRapido && motivoDetalle.trim().length < 3)}
                                    className="flex-[2] text-sm py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium disabled:opacity-40 inline-flex items-center justify-center gap-1.5 transition-colors"
                                >
                                    {procesandoAnulacion ? <><Loader2 className="w-4 h-4 animate-spin" /> Anulando...</> : 'Anular venta'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <VoucherModal
                abierto={!!voucherAbierto}
                venta={voucherAbierto}
                onCerrar={() => setVoucherAbierto(null)}
                onVoucherChange={(nuevo) => {
                    if (!voucherAbierto) return;
                    const ventaId = voucherAbierto.id;
                    actualizarVoucher(ventaId, nuevo?.url).then((res) => {
                        if (res.success) {
                            toast.success('Comprobante actualizado');
                            actualizarEnMemoria?.(ventaId, { comprobante_url: nuevo?.url });
                            setVoucherAbierto((prev) =>
                                prev ? { ...prev, comprobante_url: nuevo?.url } : prev
                            );
                        } else {
                            toast.error(res.error || 'Error al actualizar');
                        }
                    });
                }}
            />

            {/* Modal recibo */}
            <ModalReciboVenta
                abierto={!!reciboAbierto}
                onCerrar={() => setReciboAbierto(null)}
                ventas={reciboAbierto?.ventas || []}
                tipoRecibo={reciboAbierto?.tipo || 'individual'}
                sucursal={currentSucursal}
                vendedor={currentUser ? { nombre: currentUser.nombre } : null}
                cliente={reciboAbierto?.ventas?.[0] ? {
                    nombre_cliente: reciboAbierto.ventas[0].nombre_cliente,
                    codigo_cliente: reciboAbierto.ventas[0].codigo_cliente,
                } : null}
            />
        </>
    );
}