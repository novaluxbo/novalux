// src/app/dashboard/traspasos-aumentos/components/ModalAgregarStock.jsx
'use client';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

const supabase = createClient();

export default function ModalAgregarStock({
    abierto,
    onCerrar,
    onAgregarStock,
    sucursalActual,
    loading
}) {
    const [busqueda, setBusqueda] = useState("");
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);
    const [carrito, setCarrito] = useState([]);
    const [formProducto, setFormProducto] = useState({
        cantidad: 1,
        fecha_vencimiento: "",
        observaciones: ""
    });
    const [creando, setCreando] = useState(false);

    const [productosVisibles, setProductosVisibles] = useState([]);
    const [displayCount, setDisplayCount] = useState(10);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const loadMoreTriggerRef = useRef(null);

    const [productos, setProductos] = useState([]);
    const [cargandoProductos, setCargandoProductos] = useState(false);

    useEffect(() => {
        if (abierto && sucursalActual) {
            cargarProductos();
        }
    }, [abierto, sucursalActual]);

    const cargarProductos = async () => {
        setCargandoProductos(true);
        try {
            const { data: productosData, error } = await supabase
                .from('productos')
                .select('id, codigo, nombre, precio, costo, categoria_id, categorias(nombre)')
                .eq('activo', true)
                .order('nombre');
            if (error) throw error;
            setProductos(productosData || []);
        } catch (error) {
            console.error('Error cargando productos:', error);
            toast.error('Error al cargar los productos');
        } finally {
            setCargandoProductos(false);
        }
    };

    const productosFiltrados = useMemo(() => {
        return productos.filter(p =>
            p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
            p.codigo.toLowerCase().includes(busqueda.toLowerCase())
        );
    }, [productos, busqueda]);

    const loadMoreProducts = useCallback(async () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        await new Promise(resolve => setTimeout(resolve, 100));
        setDisplayCount(prev => Math.min(prev + 10, productosFiltrados.length));
        setIsLoadingMore(false);
    }, [isLoadingMore, hasMore, productosFiltrados.length]);

    useEffect(() => {
        setDisplayCount(10);
        setHasMore(true);
    }, [productosFiltrados]);

    useEffect(() => {
        const nuevosVisibles = productosFiltrados.slice(0, displayCount);
        setProductosVisibles(nuevosVisibles);
        setHasMore(displayCount < productosFiltrados.length);
    }, [productosFiltrados, displayCount]);

    useEffect(() => {
        if (!loadMoreTriggerRef.current) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore && !productoSeleccionado) {
                    loadMoreProducts();
                }
            },
            { threshold: 0.1, rootMargin: "100px" }
        );
        observer.observe(loadMoreTriggerRef.current);
        return () => {
            if (loadMoreTriggerRef.current) observer.unobserve(loadMoreTriggerRef.current);
        };
    }, [hasMore, isLoadingMore, loadMoreProducts, productoSeleccionado]);

    useEffect(() => {
        if (abierto) {
            setBusqueda("");
            setProductoSeleccionado(null);
            setCarrito([]);
            setFormProducto({ cantidad: 1, fecha_vencimiento: "", observaciones: "" });
        }
    }, [abierto]);

    const handleSeleccionarProducto = (producto) => {
        setProductoSeleccionado(producto);
        setFormProducto({ cantidad: 1, fecha_vencimiento: "", observaciones: "" });
    };

    const handleAgregarAlCarrito = () => {
        if (!productoSeleccionado) return;

        const cantidad = parseInt(formProducto.cantidad) || 1;
        const fechaVenc = formProducto.fecha_vencimiento;

        if (!fechaVenc) {
            toast.error('La fecha de vencimiento es obligatoria');
            return;
        }

        const itemCarrito = {
            id: Date.now(),
            producto_id: productoSeleccionado.id,
            producto: productoSeleccionado,
            cantidad,
            lote: {
                fecha_vencimiento: fechaVenc,
            },
            observaciones: formProducto.observaciones
        };

        setCarrito(prev => [...prev, itemCarrito]);
        setProductoSeleccionado(null);
        setFormProducto({ cantidad: 1, fecha_vencimiento: "", observaciones: "" });
        setBusqueda("");
        toast.success(`${productoSeleccionado.nombre} agregado al carrito`);
    };

    const handleEliminarDelCarrito = (itemId) => {
        setCarrito(prev => prev.filter(item => item.id !== itemId));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (carrito.length === 0) {
            toast.error("Debe agregar al menos un producto al carrito");
            return;
        }
        setCreando(true);
        let exitosos = 0;
        let errores = 0;

        try {
            for (const item of carrito) {
                const result = await onAgregarStock({
                    producto: item.producto,
                    cantidad: item.cantidad,
                    lote: item.lote,
                    observaciones: item.observaciones || `Aumento de stock lote ${item.lote.codigo_lote}`
                });
                if (result.success) exitosos++;
                else {
                    errores++;
                    console.error(`Error al agregar stock para ${item.producto.nombre}:`, result.error);
                }
            }
            if (exitosos > 0) toast.success(`${exitosos} producto(s) actualizado(s) correctamente`);
            if (errores > 0) toast.error(`${errores} producto(s) fallaron al actualizar`);
            if (exitosos > 0) onCerrar();
        } catch (err) {
            toast.error("Error al procesar los aumentos de stock");
        } finally {
            setCreando(false);
        }
    };

    const handleChangeForm = (e) => {
        const { name, value } = e.target;
        setFormProducto(prev => ({ ...prev, [name]: value }));
    };

    const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
    const totalProductos = carrito.length;

    if (!abierto) return null;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.08 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        >
            <div className="bg-white rounded-xl max-w-6xl w-full min-h-[90vh] max-h-[90vh] overflow-hidden flex shadow-2xl border border-emerald-200">
                {/* Izquierda */}
                <div className="w-1/2 bg-emerald-50/60 border-r border-emerald-200 flex flex-col">
                    <div className="p-3 pb-2 border-b border-emerald-200 bg-emerald-900">
                        <div className="flex justify-between items-center mb-2">
                            <h2 className="text-lg font-bold text-emerald-50">Aumento de Stock por Lote</h2>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                                <span className="text-emerald-300 text-xs font-medium">Sucursal:</span>
                                <span className="font-semibold text-emerald-50 text-xs truncate">{sucursalActual?.nombre}</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-3 pb-2 border-b border-emerald-200 bg-white">
                        <div className="relative w-full flex items-center gap-2">
                            <span className="text-sm font-medium text-emerald-900">Buscar:</span>
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Buscar producto por nombre o código..."
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    className="w-full ring-1 ring-emerald-300 bg-emerald-50/40 text-emerald-950 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                                {busqueda && (
                                    <button onClick={() => setBusqueda("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-600 text-lg cursor-pointer hover:text-emerald-800">✕</button>
                                )}
                            </div>
                        </div>
                    </div>

                    {!productoSeleccionado && (
                        <div className="flex-1 overflow-y-auto p-2 pt-2">
                            {cargandoProductos ? (
                                <div className="flex justify-center items-center py-10">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                                </div>
                            ) : productosFiltrados.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 gap-3">
                                    <p className="text-sm font-medium text-emerald-700">Sin resultados</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {productosVisibles.map((producto) => (
                                        <div
                                            key={producto.id}
                                            onClick={() => handleSeleccionarProducto(producto)}
                                            className="p-3 border border-emerald-200 rounded-lg cursor-pointer hover:bg-emerald-100/60 transition-colors bg-white"
                                        >
                                            <div className="flex justify-between items-start gap-5">
                                                <div className="flex-1 text-left">
                                                    <h3 className="font-semibold text-emerald-950 truncate">{producto.nombre}</h3>
                                                    <p className="text-sm text-emerald-700">Código: {producto.codigo}</p>
                                                    <p className="text-sm text-emerald-700">Categoría: {producto.categorias?.nombre}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-emerald-950">Bs. {producto.precio?.toFixed(2)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {hasMore && (
                                        <div ref={loadMoreTriggerRef} className="py-4 flex justify-center">
                                            {isLoadingMore ? (
                                                <div className="flex items-center gap-2 text-emerald-600">
                                                    <div className="w-4 h-4 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin" />
                                                    <span className="text-sm">Cargando más...</span>
                                                </div>
                                            ) : <div className="h-8" />}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <AnimatePresence>
                        {productoSeleccionado && (
                            <motion.div
                                key={productoSeleccionado.id}
                                initial={{ opacity: 0, y: 50 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 50 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                                className="border-t border-emerald-200 flex-1 overflow-y-auto p-3 bg-emerald-50/60"
                            >
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="font-semibold text-emerald-700 text-sm">PRODUCTO SELECCIONADO:</h3>
                                    <button className="w-8 h-8 cursor-pointer text-lg text-center text-red-500 font-bold hover:text-red-700 bg-red-50 rounded-full" onClick={() => setProductoSeleccionado(null)}>✕</button>
                                </div>

                                <div className="flex bg-white mb-2 ring-1 ring-emerald-300 rounded-lg p-2 items-start gap-5">
                                    <div className="flex-1 text-left">
                                        <h3 className="font-semibold text-emerald-950 truncate">{productoSeleccionado.nombre}</h3>
                                        <p className="text-sm text-emerald-700">Código: {productoSeleccionado.codigo}</p>
                                        <p className="text-sm text-emerald-700">Categoría: {productoSeleccionado.categorias?.nombre}</p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div>
                                        <label className="text-sm font-medium text-emerald-900 mb-1 block">Cantidad a aumentar *</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                name="cantidad"
                                                value={formProducto.cantidad}
                                                onChange={handleChangeForm}
                                                inputMode="numeric"
                                                className="flex-1 ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleChangeForm({ target: { name: "cantidad", value: Math.max(1, parseInt(formProducto.cantidad) - 1) } })}
                                                className="px-4 py-2 cursor-pointer bg-emerald-200 text-emerald-900 rounded-lg text-lg font-bold hover:bg-emerald-300"
                                            >−</button>
                                            <button
                                                type="button"
                                                onClick={() => handleChangeForm({ target: { name: "cantidad", value: parseInt(formProducto.cantidad) + 1 } })}
                                                className="px-4 py-2 cursor-pointer bg-emerald-200 text-emerald-900 rounded-lg text-lg font-bold hover:bg-emerald-300"
                                            >+</button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="text-sm font-medium text-emerald-900 mb-1 block">Fecha de vencimiento *</label>
                                            <input
                                                type="date"
                                                name="fecha_vencimiento"
                                                value={formProducto.fecha_vencimiento}
                                                onChange={handleChangeForm}
                                                className="w-full ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-emerald-900 mb-1">Observaciones (Opcional)</label>
                                        <textarea
                                            name="observaciones"
                                            value={formProducto.observaciones}
                                            onChange={handleChangeForm}
                                            rows={2}
                                            className="w-full ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            placeholder="Motivo del aumento de stock..."
                                        />
                                    </div>

                                    <button
                                        onClick={handleAgregarAlCarrito}
                                        className="w-full py-2 px-4 rounded-lg font-semibold transition-colors bg-amber-400 hover:bg-amber-300 cursor-pointer text-emerald-950"
                                    >
                                        Agregar al Carrito
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Derecha - Carrito */}
                <div className="w-1/2 flex flex-col bg-white">
                    <div className="p-3 border-b border-emerald-200 bg-emerald-900">
                        <h3 className="text-lg font-bold text-emerald-50">Carrito de Aumentos</h3>
                        <p className="text-sm text-amber-400 font-medium">{totalProductos} producto(s) | {totalItems} unidad(es)</p>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3 }}
                        className="flex-1 overflow-y-auto p-2 bg-emerald-50/30"
                    >
                        {carrito.length === 0 ? (
                            <div className="text-center text-emerald-600 mt-8">
                                <p>No hay productos en el carrito</p>
                                <p className="text-sm">Selecciona productos del lado izquierdo</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <AnimatePresence>
                                    {[...carrito].reverse().map((item) => (
                                        <motion.div
                                            key={item.id}
                                            initial={{ opacity: 0, x: -40 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -20 }}
                                            transition={{ duration: 0.3 }}
                                            className="ring ring-emerald-200 rounded-lg px-3 py-2 bg-white"
                                        >
                                            <div className="flex justify-between items-start mb-2 gap-5">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-emerald-950 truncate">{item.producto.nombre}</h3>
                                                    <p className="text-sm text-emerald-700">Código: {item.producto.codigo}</p>
                                                    <p className="text-sm text-emerald-700">Vence: {item.lote.fecha_vencimiento}</p>
                                                </div>
                                                <button
                                                    onClick={() => handleEliminarDelCarrito(item.id)}
                                                    className="cursor-pointer bg-red-50 px-2 py-1 rounded-full text-red-600 hover:text-red-800 hover:bg-red-100 text-xs font-semibold transition-colors"
                                                >
                                                    Eliminar
                                                </button>
                                            </div>
                                            <div className="text-sm text-emerald-900">
                                                <strong>Cantidad:</strong> {item.cantidad} unidades
                                            </div>
                                            {item.observaciones && (
                                                <div className="mt-1 pt-1 border-t border-emerald-200">
                                                    <p className="text-sm text-emerald-700"><strong>Obs:</strong> {item.observaciones}</p>
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </motion.div>

                    <div className="p-3 bg-emerald-50 border-t border-emerald-200">
                        <div className="space-y-2 mb-3">
                            <div className="flex justify-between text-sm text-emerald-900">
                                <span>Total productos:</span>
                                <span className="font-semibold">{totalProductos}</span>
                            </div>
                            <div className="flex justify-between text-sm text-emerald-900">
                                <span>Total unidades:</span>
                                <span className="font-semibold">{totalItems}</span>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onCerrar}
                                className="flex-1 bg-white border border-emerald-300 hover:bg-emerald-100 cursor-pointer text-emerald-800 py-2.5 px-4 rounded-lg transition-colors font-semibold"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={creando || carrito.length === 0}
                                className="flex-1 bg-emerald-700 hover:bg-emerald-600 cursor-pointer text-emerald-50 py-2.5 px-4 rounded-lg transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {creando ? (
                                    <><span className="w-4 h-4 border-2 border-emerald-200 border-t-transparent rounded-full animate-spin" />Procesando...</>
                                ) : `Realizar Aumentos (${totalProductos})`}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}