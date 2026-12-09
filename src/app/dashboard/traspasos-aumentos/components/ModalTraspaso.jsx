// src/app/dashboard/traspasos-aumentos/components/ModalTraspaso.jsx
import { useState, useEffect, useRef, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MagnifyingGlassIcon, CubeIcon, TruckIcon, ExclamationCircleIcon,
    CheckCircleIcon, MapPinIcon, PlusCircleIcon, TrashIcon, ShoppingCartIcon, XMarkIcon
} from '@heroicons/react/24/outline';

const supabase = createClient();

export default function ModalTraspaso({
    abierto, onCerrar, onTraspaso, onTraspasosMultiples,
    sucursalActual, sucursales, loading, currentUser
}) {
    const [carrito, setCarrito] = useState([]);
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);
    const [lotesProducto, setLotesProducto] = useState([]);
    const [cargandoLotes, setCargandoLotes] = useState(false);
    const [loteSeleccionado, setLoteSeleccionado] = useState(null);
    const [busqueda, setBusqueda] = useState('');
    const [productos, setProductos] = useState([]);
    const [productosFiltrados, setProductosFiltrados] = useState([]);
    const [mostrarResultados, setMostrarResultados] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [cargandoProductos, setCargandoProductos] = useState(false);
    const [formTraspaso, setFormTraspaso] = useState({
        cantidad: 1,
        sucursal_destino_id: '',
        observaciones: ''
    });
    const [creando, setCreando] = useState(false);

    const searchRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (abierto && sucursalActual) {
            cargarProductosConStock();
            setCarrito([]);
            setProductoSeleccionado(null);
            setLotesProducto([]);
            setLoteSeleccionado(null);
            setBusqueda('');
            setFormTraspaso({ cantidad: 1, sucursal_destino_id: '', observaciones: '' });
            setError('');
            setSuccessMessage('');
            setMostrarResultados(false);
        }
    }, [abierto, sucursalActual]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target) &&
                inputRef.current && !inputRef.current.contains(event.target)) {
                setMostrarResultados(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (busqueda.trim() === '') { setProductosFiltrados([]); return; }
        const filtrados = productos.filter(p =>
            p.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
            p.nombre.toLowerCase().includes(busqueda.toLowerCase())
        );
        setProductosFiltrados(filtrados);
    }, [busqueda, productos]);

    const cargarProductosConStock = async () => {
        setCargandoProductos(true);
        try {
            const { data, error } = await supabase
                .from('productos_stock')
                .select(`
                    producto_id, stock_actual,
                    productos:producto_id (id, codigo, nombre, precio, costo, categoria_id, categorias(nombre))
                `)
                .eq('sucursal_id', sucursalActual?.id)
                .eq('activo', true)
                .gt('stock_actual', 0);

            if (error) throw error;

            // Agrupar por producto (sumar stock de lotes)
            const map = new Map();
            (data || []).forEach(item => {
                if (!item.productos) return;
                const p = item.productos;
                if (!map.has(p.id)) {
                    map.set(p.id, {
                        id: p.id, codigo: p.codigo, nombre: p.nombre,
                        precio: p.precio, costo: p.costo,
                        categoria: p.categorias?.nombre || 'Sin categoría',
                        stock_actual: 0
                    });
                }
                map.get(p.id).stock_actual += item.stock_actual || 0;
            });

            setProductos([...map.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)));
        } catch (error) {
            console.error('Error cargando productos:', error);
            setError('Error al cargar los productos disponibles');
        } finally {
            setCargandoProductos(false);
        }
    };

    const cargarLotesProducto = async (productoId) => {
        setCargandoLotes(true);
        setLotesProducto([]);
        setLoteSeleccionado(null);
        try {
            const { data, error } = await supabase
                .from('productos_lotes')
                .select(`
                    id, codigo_lote, fecha_vencimiento,
                    stock:productos_stock!inner (stock_actual, sucursal_id)
                `)
                .eq('producto_id', productoId)
                .eq('activo', true)
                .eq('stock.sucursal_id', sucursalActual?.id)
                .gt('stock.stock_actual', 0)
                .order('fecha_vencimiento', { ascending: true });

            if (error) throw error;
            const lotes = (data || []).map(l => ({
                id: l.id,
                codigo_lote: l.codigo_lote,
                fecha_vencimiento: l.fecha_vencimiento,
                stock_actual: l.stock?.[0]?.stock_actual ?? 0
            }));
            setLotesProducto(lotes);
        } catch (err) {
            console.error('Error cargando lotes:', err);
            setError('Error al cargar los lotes del producto');
        } finally {
            setCargandoLotes(false);
        }
    };

    const handleSeleccionarProducto = async (producto) => {
        setProductoSeleccionado(producto);
        setBusqueda(`${producto.codigo} - ${producto.nombre}`);
        setMostrarResultados(false);
        setError('');
        setFormTraspaso(prev => ({ ...prev, cantidad: 1 }));
        await cargarLotesProducto(producto.id);
    };

    const handleAgregarAlCarrito = () => {
        if (!productoSeleccionado || !loteSeleccionado) return;

        const cantidad = parseInt(formTraspaso.cantidad, 10);
        if (!cantidad || cantidad < 1) {
            setError('Debes ingresar una cantidad válida (mínimo 1)');
            return;
        }
        if (loteSeleccionado.stock_actual < cantidad) {
            setError(`Stock insuficiente en el lote. Disponible: ${loteSeleccionado.stock_actual}`);
            return;
        }
        if (!formTraspaso.sucursal_destino_id) {
            setError('Debe seleccionar una sucursal destino');
            return;
        }

        const itemCarrito = {
            id: Date.now(),
            producto_id: productoSeleccionado.id,
            producto: productoSeleccionado,
            lote: loteSeleccionado,
            cantidad,
            costo_unitario: productoSeleccionado.costo || 0,
            total_linea: (productoSeleccionado.costo || 0) * cantidad,
            sucursal_destino_id: parseInt(formTraspaso.sucursal_destino_id),
            observaciones: formTraspaso.observaciones
        };

        setCarrito(prev => [...prev, itemCarrito]);
        setProductoSeleccionado(null);
        setLotesProducto([]);
        setLoteSeleccionado(null);
        setBusqueda('');
        setFormTraspaso(prev => ({ ...prev, cantidad: 1, observaciones: '' }));
        setError('');
    };

    const handleEliminarDelCarrito = (itemId) => {
        setCarrito(prev => prev.filter(item => item.id !== itemId));
    };

    const handleActualizarCantidadCarrito = (itemId, nuevaCantidad) => {
        if (nuevaCantidad < 1) return;
        const item = carrito.find(i => i.id === itemId);
        if (item && nuevaCantidad > item.lote.stock_actual) {
            setError(`Stock insuficiente para ${item.producto.nombre}. Máximo: ${item.lote.stock_actual}`);
            return;
        }
        setCarrito(prev => prev.map(item =>
            item.id === itemId
                ? { ...item, cantidad: nuevaCantidad, total_linea: (item.costo_unitario || 0) * nuevaCantidad }
                : item
        ));
        setError('');
    };

    const handleChangeForm = (e) => {
        const { name, value } = e.target;
        if (name === 'cantidad') {
            if (value === '' || value === 0) { setFormTraspaso(prev => ({ ...prev, cantidad: '' })); setError(''); return; }
            const num = parseInt(value, 10);
            setFormTraspaso(prev => ({ ...prev, cantidad: isNaN(num) ? '' : num }));
            setError('');
            return;
        }
        setFormTraspaso(prev => ({ ...prev, [name]: value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (carrito.length === 0) { setError('Debe agregar al menos un producto al carrito'); return; }
        const sucursalesDestino = [...new Set(carrito.map(i => i.sucursal_destino_id))];
        if (sucursalesDestino.length > 1) { setError('Todos los productos deben ir a la misma sucursal destino'); return; }

        setCreando(true);
        setError('');
        try {
            if (onTraspasosMultiples) {
                const items = carrito.map(item => ({
                    producto: item.producto,
                    lote: item.lote,
                    cantidad: item.cantidad,
                    sucursalDestinoId: item.sucursal_destino_id,
                    observaciones: item.observaciones || `Traspaso - ${item.producto.nombre} lote ${item.lote.codigo_lote}`
                }));
                const resultado = await onTraspasosMultiples(items);
                if (!resultado.success) throw new Error(resultado.error);
            } else {
                for (const item of carrito) {
                    const resultado = await onTraspaso({
                        producto: item.producto,
                        lote: item.lote,
                        cantidad: item.cantidad,
                        sucursalDestinoId: item.sucursal_destino_id,
                        observaciones: item.observaciones || `Traspaso - ${item.producto.nombre}`
                    });
                    if (!resultado.success) throw new Error(`Error en ${item.producto.nombre}: ${resultado.error}`);
                }
            }
            setSuccessMessage(`${carrito.length} traspaso(s) realizado(s) exitosamente!`);
            setTimeout(() => { setCarrito([]); onCerrar(); }, 800);
        } catch (err) {
            setError(err.message);
        } finally {
            setCreando(false);
        }
    };

    const stockDisponible = loteSeleccionado?.stock_actual || 0;
    const cantidadItemSeleccionado = parseInt(formTraspaso.cantidad) || 1;
    const valorTotalItemSeleccionado = (productoSeleccionado?.precio || 0) * cantidadItemSeleccionado;
    const totalTraspasos = carrito.length;
    const totalCantidad = carrito.reduce((sum, item) => sum + item.cantidad, 0);
    const totalValor = carrito.reduce((sum, item) => sum + item.total_linea, 0);
    const sucursalDestinoUnica = carrito.length > 0 ? carrito[0].sucursal_destino_id : null;
    const sucursalDestinoNombre = sucursalDestinoUnica ? sucursales?.find(s => s.id === sucursalDestinoUnica)?.nombre : null;

    const sucursalesDisponibles = useMemo(() => {
        return sucursales?.filter(s => s.id !== sucursalActual?.id) || [];
    }, [sucursales, sucursalActual]);

    if (!abierto) return null;

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key="modal-backdrop"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                onClick={onCerrar}
            >
                <motion.div
                    key="modal-content"
                    initial={{ opacity: 0, scale: 0.98, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: 10 }}
                    transition={{ duration: 0.2 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-xl shadow-2xl max-w-6xl w-full h-[85vh] flex flex-col overflow-hidden border border-emerald-200"
                >
                    <div className="flex flex-1 min-h-0 overflow-hidden">
                        {/* Izquierda */}
                        <div className="w-1/2 bg-emerald-50/60 border-r border-emerald-200 flex flex-col min-h-0">
                            <div className="p-3 border-b border-emerald-200 bg-emerald-900 flex-shrink-0">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="bg-emerald-800 border border-emerald-700 p-1.5 rounded-lg">
                                            <TruckIcon className="h-5 w-5 text-amber-400" />
                                        </div>
                                        <h2 className="text-lg font-bold text-emerald-50">Nuevo Traspaso</h2>
                                    </div>
                                    <button onClick={onCerrar} className="p-1.5 hover:bg-emerald-800 rounded-full transition-colors text-emerald-200 hover:text-red-300 cursor-pointer">
                                        <XMarkIcon className="h-5 w-5" />
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full">
                                        <MapPinIcon className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                        <span className="text-emerald-300 text-xs font-medium">Origen:</span>
                                        <span className="font-semibold text-emerald-50 text-xs truncate">{sucursalActual?.nombre}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-3 pb-2 border-b border-emerald-200 bg-white flex-shrink-0">
                                <div className="relative w-full flex items-center gap-2" ref={searchRef}>
                                    <span className="text-sm font-medium text-emerald-900">Buscar:</span>
                                    <div className="relative flex-1">
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={busqueda}
                                            onChange={(e) => { setBusqueda(e.target.value); setMostrarResultados(true); }}
                                            onFocus={() => setMostrarResultados(true)}
                                            placeholder="Producto por nombre o código..."
                                            className="w-full ring-1 ring-emerald-300 bg-emerald-50/40 text-emerald-950 rounded-lg px-3 py-2 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            disabled={cargandoProductos}
                                        />
                                        <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-4 w-4 text-emerald-500" />
                                        {cargandoProductos && (
                                            <div className="absolute right-3 top-2.5">
                                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-emerald-500 border-t-transparent"></div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {!productoSeleccionado && (
                                <div className="flex-1 overflow-y-auto p-2 pt-2 min-h-0">
                                    {cargandoProductos ? (
                                        <div className="flex justify-center items-center py-10">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                                        </div>
                                    ) : productosFiltrados.length === 0 && busqueda ? (
                                        <div className="flex flex-col items-center justify-center py-10 gap-3">
                                            <CubeIcon className="h-12 w-12 text-emerald-300" />
                                            <p className="text-sm font-medium text-emerald-700">Sin resultados</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {(productosFiltrados.length > 0 ? productosFiltrados : productos.slice(0, 20)).map((producto) => (
                                                <div
                                                    key={producto.id}
                                                    onClick={() => handleSeleccionarProducto(producto)}
                                                    className="p-3 bg-white border border-emerald-200 rounded-lg cursor-pointer hover:border-emerald-400 hover:shadow-sm transition-all"
                                                >
                                                    <div className="flex justify-between items-start gap-5">
                                                        <div className="flex-1 text-left min-w-0">
                                                            <h3 className="font-semibold text-emerald-950 truncate">{producto.nombre}</h3>
                                                            <p className="text-xs text-emerald-700">Código: {producto.codigo}</p>
                                                            <p className="text-xs text-emerald-700">Categoría: {producto.categoria}</p>
                                                            <p className="text-xs font-medium text-emerald-600">Stock total: {producto.stock_actual} unidades</p>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <p className="text-xs text-emerald-500">Precio</p>
                                                            <p className="font-bold text-emerald-950 text-sm">Bs. {producto.precio?.toFixed(2) || 'N/A'}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <AnimatePresence mode="wait">
                                {productoSeleccionado && (
                                    <motion.div
                                        key="producto-form"
                                        initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
                                        transition={{ duration: 0.2 }}
                                        className="border-t border-emerald-200 bg-emerald-50/60 flex-shrink-0 max-h-[70vh] overflow-y-auto"
                                    >
                                        <div className="p-3 border-b border-emerald-200 bg-emerald-100/60">
                                            <div className="flex justify-between items-center">
                                                <h3 className="font-semibold text-emerald-700 text-xs uppercase tracking-wide">Producto Seleccionado</h3>
                                                <button
                                                    onClick={() => { setProductoSeleccionado(null); setLotesProducto([]); setLoteSeleccionado(null); setBusqueda(''); }}
                                                    className="text-red-500 hover:text-red-700 text-xs font-semibold cursor-pointer"
                                                >
                                                    ✕ Cancelar
                                                </button>
                                            </div>
                                        </div>

                                        <div className="p-3 space-y-3">
                                            <div className="bg-white ring-1 ring-emerald-300 rounded-lg p-2">
                                                <h3 className="font-semibold text-emerald-950 truncate">{productoSeleccionado.nombre}</h3>
                                                <p className="text-xs text-emerald-700">Código: {productoSeleccionado.codigo}</p>
                                                <p className="text-xs font-medium text-emerald-600">Stock total: {productoSeleccionado.stock_actual} unidades</p>
                                            </div>

                                            {/* Selector de lote */}
                                            <div>
                                                <label className="block text-xs font-medium text-emerald-900 mb-1">Lote a traspasar *</label>
                                                {cargandoLotes ? (
                                                    <div className="flex justify-center py-3">
                                                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent"></div>
                                                    </div>
                                                ) : lotesProducto.length === 0 ? (
                                                    <p className="text-xs text-red-600 bg-red-50 ring-1 ring-red-200 rounded p-2">Sin lotes con stock en esta sucursal.</p>
                                                ) : (
                                                    <div className="space-y-1">
                                                        {lotesProducto.map(lote => (
                                                            <label
                                                                key={lote.id}
                                                                className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer ring-1 ${loteSeleccionado?.id === lote.id ? 'ring-emerald-500 bg-emerald-50' : 'ring-emerald-200 bg-white hover:bg-emerald-50'}`}
                                                            >
                                                                <input
                                                                    type="radio"
                                                                    name="lote"
                                                                    checked={loteSeleccionado?.id === lote.id}
                                                                    onChange={() => setLoteSeleccionado(lote)}
                                                                    className="accent-emerald-600"
                                                                />
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-semibold text-emerald-950 truncate">Lote: {lote.codigo_lote}</p>
                                                                    <p className="text-xs text-emerald-700">Vence: {lote.fecha_vencimiento}</p>
                                                                </div>
                                                                <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                                                    {lote.stock_actual} u.
                                                                </span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-medium text-emerald-900 mb-1">Cantidad *</label>
                                                    <input
                                                        type="text"
                                                        name="cantidad"
                                                        value={formTraspaso.cantidad}
                                                        onChange={handleChangeForm}
                                                        inputMode="numeric"
                                                        className="w-full ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-center"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-emerald-900 mb-1">Sucursal Destino *</label>
                                                    <select
                                                        name="sucursal_destino_id"
                                                        value={formTraspaso.sucursal_destino_id}
                                                        onChange={handleChangeForm}
                                                        className="w-full ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                                                    >
                                                        <option value="">Seleccionar</option>
                                                        {sucursalesDisponibles.map(s => (
                                                            <option key={s.id} value={s.id}>{s.nombre}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-emerald-900 mb-1">Observaciones (Opcional)</label>
                                                <textarea
                                                    name="observaciones"
                                                    value={formTraspaso.observaciones}
                                                    onChange={handleChangeForm}
                                                    rows={2}
                                                    className="w-full ring-1 ring-emerald-300 bg-white text-emerald-950 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                                                    placeholder="Motivo del traspaso..."
                                                />
                                            </div>

                                            <button
                                                onClick={handleAgregarAlCarrito}
                                                disabled={!formTraspaso.sucursal_destino_id || !loteSeleccionado || !formTraspaso.cantidad || parseInt(formTraspaso.cantidad, 10) < 1 || parseInt(formTraspaso.cantidad, 10) > stockDisponible}
                                                className="w-full py-2.5 bg-amber-400 text-emerald-950 rounded-lg hover:bg-amber-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
                                            >
                                                <PlusCircleIcon className="h-4 w-4" /> Agregar al Carrito
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Derecha - Carrito */}
                        <div className="w-1/2 flex flex-col bg-white min-h-0">
                            <div className="p-3 border-b border-emerald-200 bg-emerald-900 flex-shrink-0">
                                <div className="flex items-center gap-2">
                                    <div className="bg-emerald-800 border border-emerald-700 p-1.5 rounded-lg">
                                        <ShoppingCartIcon className="h-5 w-5 text-amber-400" />
                                    </div>
                                    <h3 className="text-base font-bold text-emerald-50">Carrito de Traspasos</h3>
                                    {totalTraspasos > 0 && (
                                        <span className="ml-auto text-xs bg-amber-400 text-emerald-950 px-2.5 py-1 rounded-full font-semibold">
                                            {totalTraspasos} {totalTraspasos === 1 ? 'producto' : 'productos'} · {totalCantidad} u.
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-3 min-h-0 bg-emerald-50/30">
                                {carrito.length === 0 ? (
                                    <div className="text-center text-emerald-600 mt-8">
                                        <div className="bg-emerald-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <TruckIcon className="h-10 w-10 text-emerald-400" />
                                        </div>
                                        <p className="text-sm font-medium">Carrito vacío</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <AnimatePresence>
                                            {[...carrito].reverse().map((item) => (
                                                <motion.div
                                                    key={item.id}
                                                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="ring-1 ring-emerald-200 rounded-lg px-3 py-2 bg-white"
                                                >
                                                    <div className="flex justify-between items-start mb-2 gap-3">
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="font-semibold text-emerald-950 text-sm truncate">{item.producto.nombre}</h4>
                                                            <p className="text-xs text-emerald-700">Código: {item.producto.codigo}</p>
                                                            <p className="text-xs text-emerald-700">Lote: <b>{item.lote.codigo_lote}</b></p>
                                                            <p className="text-xs text-emerald-700">Vence: {item.lote.fecha_vencimiento}</p>
                                                        </div>
                                                        <button
                                                            onClick={() => handleEliminarDelCarrito(item.id)}
                                                            className="cursor-pointer bg-red-50 hover:bg-red-100 px-2 py-1 rounded-md text-red-600 hover:text-red-700 text-xs font-semibold transition-colors shrink-0 flex items-center gap-1"
                                                        >
                                                            <TrashIcon className="h-3.5 w-3.5" /> Eliminar
                                                        </button>
                                                    </div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs text-emerald-600 font-medium">Cant:</span>
                                                            <div className="flex items-center gap-1">
                                                                <button onClick={() => handleActualizarCantidadCarrito(item.id, item.cantidad - 1)} className="w-6 h-6 bg-white ring-1 ring-emerald-300 rounded hover:bg-emerald-100 text-xs font-bold cursor-pointer">−</button>
                                                                <span className="text-sm font-semibold w-8 text-center text-emerald-950">{item.cantidad}</span>
                                                                <button onClick={() => handleActualizarCantidadCarrito(item.id, item.cantidad + 1)} className="w-6 h-6 bg-white ring-1 ring-emerald-300 rounded hover:bg-emerald-100 text-xs font-bold cursor-pointer">+</button>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className="text-xs text-emerald-500">Total: </span>
                                                            <span className="text-sm font-semibold text-emerald-700">Bs. {item.total_linea.toFixed(2)}</span>
                                                        </div>
                                                    </div>
                                                    <div className="pt-1.5 border-t border-emerald-200 space-y-1">
                                                        <p className="text-xs text-emerald-700 flex items-center gap-1">
                                                            <MapPinIcon className="h-3 w-3" />
                                                            <strong>Destino:</strong>
                                                            <span className="truncate">{sucursales?.find(s => s.id === item.sucursal_destino_id)?.nombre || '—'}</span>
                                                        </p>
                                                        {item.observaciones && <p className="text-xs text-emerald-600 italic">💬 {item.observaciones}</p>}
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-emerald-200 p-3 bg-emerald-50 flex-shrink-0">
                                {carrito.length > 0 && (
                                    <div className="space-y-1.5 mb-3 bg-white rounded-lg p-2.5 ring-1 ring-emerald-200">
                                        <div className="flex justify-between text-xs text-emerald-800">
                                            <span>Productos:</span><span className="font-semibold text-emerald-950">{totalTraspasos}</span>
                                        </div>
                                        <div className="flex justify-between text-xs text-emerald-800">
                                            <span>Unidades:</span><span className="font-semibold text-emerald-950">{totalCantidad}</span>
                                        </div>
                                        <div className="flex justify-between text-xs text-emerald-800">
                                            <span>Destino:</span><span className="font-semibold text-emerald-700 truncate max-w-[150px]">{sucursalDestinoNombre || '—'}</span>
                                        </div>
                                        <div className="flex justify-between text-base font-bold pt-2 border-t border-emerald-200 mt-1">
                                            <span className="text-emerald-900">Total:</span>
                                            <span className="text-emerald-700">Bs. {totalValor.toFixed(2)}</span>
                                        </div>
                                    </div>
                                )}

                                {(error || successMessage) && (
                                    <div className={`mb-2 p-2 rounded-lg text-xs ring-1 ${error ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-green-50 text-green-700 ring-green-200'}`}>
                                        <div className="flex items-center gap-1.5">
                                            {error ? <ExclamationCircleIcon className="h-4 w-4" /> : <CheckCircleIcon className="h-4 w-4" />}
                                            <p className="font-medium">{error || successMessage}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <button type="button" onClick={onCerrar} className="flex-1 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 py-2.5 rounded-lg transition-colors text-sm font-semibold cursor-pointer">
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleSubmit}
                                        disabled={creando || carrito.length === 0}
                                        className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-emerald-50 py-2.5 rounded-lg transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        {creando ? (<><div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-emerald-200 border-t-transparent"></div><span>Procesando...</span></>) : (<><TruckIcon className="h-4 w-4" /><span>Traspasar ({totalTraspasos})</span></>)}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}