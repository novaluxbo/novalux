// src/app/dashboard/cartera-productos/hooks/useProductos.js
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { usePermisos } from '@/hooks/usePermisos';

const supabase = createClient();

export const useProductos = (sucursalSeleccionada) => {
    const sucursal_id = sucursalSeleccionada?.id;
    const sucursal_nombre = sucursalSeleccionada?.nombre;

    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [catalogoGlobal, setCatalogoGlobal] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const currentUser = useCurrentUser();
    const { puede } = usePermisos();

    useEffect(() => {
        cargarProductos();
        cargarCategorias();
        cargarCatalogoGlobal();
    }, [sucursal_id]);

    const sucursalInfo = sucursal_id
        ? { id: sucursal_id, nombre: sucursal_nombre || 'Sucursal' }
        : null;

    // ── Carga de productos + lotes + stock ──
    const cargarProductos = async () => {
        if (!sucursal_id) {
            setProductos([]);
            return;
        }

        setLoading(true);
        try {
            const [
                { data: catalogo, error: errCat },
                { data: lotes, error: errLotes },
                { data: stocks, error: errStock },
            ] = await Promise.all([
                supabase
                    .from('productos')
                    .select(`
                        id, codigo, nombre, descripcion, precio, precio_mayorista,
                        costo, activo, created_at, updated_at,
                        categoria_id,
                        categorias ( id, nombre )
                    `)
                    .order('codigo', { ascending: true }),
                supabase
                    .from('productos_lotes')
                    .select('id, producto_id, codigo_lote, fecha_vencimiento, costo, activo, created_at')
                    .order('fecha_vencimiento', { ascending: true }),
                supabase
                    .from('productos_stock')
                    .select(`
                        id, producto_id, lote_id, sucursal_id,
                        stock_actual, stock_inicial, stock_minimo, activo,
                        created_at, updated_at
                    `)
                    .eq('sucursal_id', sucursal_id),
            ]);

            if (errCat) throw errCat;
            if (errLotes) throw errLotes;
            if (errStock) throw errStock;

            const stockPorLote = new Map();
            for (const s of stocks || []) {
                stockPorLote.set(s.lote_id, s);
            }

            const lotesPorProducto = new Map();
            for (const l of lotes || []) {
                if (!lotesPorProducto.has(l.producto_id)) {
                    lotesPorProducto.set(l.producto_id, []);
                }
                lotesPorProducto.get(l.producto_id).push(l);
            }

            const productosFormateados = (catalogo || []).map(item => {
                const lotesProd = (lotesPorProducto.get(item.id) || []).map(l => {
                    const st = stockPorLote.get(l.id) || null;
                    return {
                        id: l.id,
                        codigo_lote: l.codigo_lote,
                        fecha_vencimiento: l.fecha_vencimiento,
                        costo: l.costo,
                        activo: l.activo,
                        stock_actual: st?.stock_actual ?? 0,
                        stock_inicial: st?.stock_inicial ?? 0,
                        stock_minimo: st?.stock_minimo ?? 0,
                        stock_id: st?.id ?? null,
                    };
                });

                // ✅ FIX: solo lotes activos cuentan para el stock total
                // (consistente con la RPC obtener_inventario_mes que filtra por activo = true)
                const stockTotal = lotesProd
                    .filter(l => l.activo)
                    .reduce((a, l) => a + (l.stock_actual || 0), 0);

                const lotesConStock = lotesProd
                    .filter(l => l.activo && (l.stock_actual || 0) > 0 && l.fecha_vencimiento)
                    .sort((a, b) => new Date(a.fecha_vencimiento) - new Date(b.fecha_vencimiento));
                const lotePrincipal = lotesConStock[0] || null;

                const loteInicial = lotesProd.find(l => l.codigo_lote === 'INICIAL') || lotesProd[0] || null;
                const stockMinimo = loteInicial?.stock_minimo ?? 0;

                return {
                    id: item.id,
                    codigo: item.codigo,
                    nombre: item.nombre,
                    descripcion: item.descripcion,
                    precio: item.precio,
                    precio_mayorista: item.precio_mayorista,
                    costo: item.costo,

                    fecha_vencimiento: lotePrincipal?.fecha_vencimiento ?? null,
                    proximo_vencimiento: lotePrincipal?.fecha_vencimiento ?? null,
                    lote_principal: lotePrincipal,
                    lotes: lotesProd,

                    stock_actual: stockTotal,
                    stock_inicial: loteInicial?.stock_inicial ?? 0,
                    stock_minimo: stockMinimo,

                    activo: (item.activo === true) && (loteInicial?.activo ?? true),
                    activo_global: item.activo,
                    activo_sucursal: loteInicial?.activo ?? true,

                    created_at: item.created_at,
                    updated_at: item.updated_at,
                    categoria_id: item.categoria_id,
                    sucursal_id: sucursal_id,
                    categorias: item.categorias,
                    sucursales: sucursalInfo,
                };
            });

            setProductos(productosFormateados);
        } catch (error) {
            console.error('ERROR cargando productos:', error);
            const errorMessage =
                error?.message || error?.details || error?.hint || JSON.stringify(error);
            setError(errorMessage || 'Error desconocido cargando productos');
        } finally {
            setLoading(false);
        }
    };

    const cargarCatalogoGlobal = async () => {
        try {
            const { data, error } = await supabase
                .from('productos')
                .select('id, codigo, nombre, activo')
                .order('codigo', { ascending: true });
            if (error) throw error;
            setCatalogoGlobal(data || []);
        } catch (error) {
            console.error('Error cargando catálogo global:', error);
        }
    };

    const cargarCategorias = async () => {
        try {
            const { data, error } = await supabase
                .from('categorias')
                .select('id, nombre')
                .eq('activo', true)
                .order('nombre');
            if (error) throw error;
            setCategorias(data || []);
        } catch (error) {
            console.error('Error cargando categorías:', error?.message || error, error);
        }
    };

    const validarProducto = (productoData) => {
        const errors = {};
        if (!productoData.codigo?.trim()) errors.codigo = 'Código es requerido';
        if (!productoData.nombre?.trim()) errors.nombre = 'Nombre es requerido';
        if (!productoData.categoria_id) errors.categoria_id = 'Categoría es requerida';
        if (!productoData.precio || productoData.precio < 0) errors.precio = 'Precio debe ser mayor o igual a 0';

        if (productoData.fecha_vencimiento && !puede('productos.precios')) {
            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);
            const fechaVenc = new Date(productoData.fecha_vencimiento + 'T00:00:00');
            if (!isNaN(fechaVenc.getTime()) && fechaVenc < hoy) {
                errors.fecha_vencimiento = 'Solo usuarios con permiso de precios pueden registrar fechas pasadas. Debes usar una fecha futura.';
            }
        }
        return { isValid: Object.keys(errors).length === 0, errors };
    };

    // ── Crear producto: catálogo + lote INICIAL + stock 0 ──
    const crearProducto = async (productoData) => {
        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada.';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg, errors: { general: msg } };
        }

        const validacion = validarProducto(productoData);
        if (!validacion.isValid) {
            const errorMsg = 'Errores de validación';
            setError(errorMsg);
            setLoading(false);
            return { success: false, errors: validacion.errors, error: errorMsg };
        }

        try {
            const stockMinimo = parseInt(productoData.stock_minimo) || 0;
            const codigoNormalizado = productoData.codigo.trim();

            // 1) Verificar código único
            const { data: catalogoExistente, error: errorBusquedaCatalogo } = await supabase
                .from('productos').select('id, codigo, nombre')
                .eq('codigo', codigoNormalizado).maybeSingle();
            if (errorBusquedaCatalogo && errorBusquedaCatalogo.code !== 'PGRST116') throw errorBusquedaCatalogo;
            if (catalogoExistente) {
                const msg = `El código "${codigoNormalizado}" ya existe (producto: "${catalogoExistente.nombre}").`;
                setError(msg);
                setLoading(false);
                return { success: false, error: msg, errors: { codigo: msg } };
            }

            // 2) Insertar catálogo
            const { data: nuevoCatalogo, error: errorCatalogo } = await supabase
                .from('productos')
                .insert({
                    codigo: codigoNormalizado,
                    nombre: productoData.nombre.trim(),
                    descripcion: productoData.descripcion?.trim() || null,
                    categoria_id: parseInt(productoData.categoria_id),
                    precio: parseFloat(productoData.precio),
                    precio_mayorista: productoData.precio_mayorista !== null && productoData.precio_mayorista !== undefined && productoData.precio_mayorista !== ''
                        ? parseFloat(productoData.precio_mayorista) : null,
                    costo: productoData.costo ? parseFloat(productoData.costo) : null,
                    activo: true,
                })
                .select().single();
            if (errorCatalogo) throw errorCatalogo;
            const productoId = nuevoCatalogo.id;

            // 3) Insertar lote INICIAL (stock 0, fecha opcional o +1 año)
            const fechaVenc = productoData.fecha_vencimiento
                ? productoData.fecha_vencimiento
                : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

            const { data: nuevoLote, error: errorLote } = await supabase
                .from('productos_lotes')
                .insert({
                    producto_id: productoId,
                    codigo_lote: 'INICIAL',
                    fecha_vencimiento: fechaVenc,
                    costo: productoData.costo ? parseFloat(productoData.costo) : null,
                    activo: true,
                })
                .select().single();
            if (errorLote) {
                await supabase.from('productos').delete().eq('id', productoId);
                throw errorLote;
            }

            // 4) Insertar stock 0 por sucursal (con lote_id)
            const { data: sucursalesActivas, error: errorSucursales } = await supabase
                .from('sucursales').select('id, nombre').eq('activo', true);
            if (errorSucursales) throw errorSucursales;
            if (!sucursalesActivas?.length) {
                await supabase.from('productos').delete().eq('id', productoId);
                throw new Error('No hay sucursales activas');
            }

            const stocksAInsertar = sucursalesActivas.map(s => ({
                producto_id: productoId,
                lote_id: nuevoLote.id,
                sucursal_id: s.id,
                stock_actual: 0,
                stock_inicial: 0,
                stock_minimo: s.id === sucursal_id ? stockMinimo : 0,
                activo: true,
            }));

            const { error: errorStock } = await supabase.from('productos_stock').insert(stocksAInsertar);
            if (errorStock) {
                await supabase.from('productos').delete().eq('id', productoId);
                throw errorStock;
            }

            await cargarProductos();
            await cargarCatalogoGlobal();

            return { success: true, data: { id: productoId } };
        } catch (error) {
            const errorMessage = error.message || error.details || JSON.stringify(error);
            setError(errorMessage);
            console.error('Error creando producto:', error);
            return { success: false, error: errorMessage, errors: { general: errorMessage } };
        } finally {
            setLoading(false);
        }
    };

    // ── Actualizar producto: catálogo + stock_minimo del lote INICIAL ──
    const actualizarProducto = async (id, productoData) => {
        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada.';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg, errors: { general: msg } };
        }

        const validacion = validarProducto(productoData);
        if (!validacion.isValid) {
            const errorMsg = 'Errores de validación';
            setError(errorMsg);
            setLoading(false);
            return { success: false, errors: validacion.errors, error: errorMsg };
        }

        try {
            const codigoNormalizado = productoData.codigo.trim();

            const { data: codigoExistente, error: errorCodigo } = await supabase
                .from('productos').select('id, codigo, nombre')
                .eq('codigo', codigoNormalizado).neq('id', id).maybeSingle();
            if (errorCodigo && errorCodigo.code !== 'PGRST116') throw errorCodigo;
            if (codigoExistente) {
                const msg = `El código "${codigoNormalizado}" ya existe (producto: "${codigoExistente.nombre}").`;
                setError(msg);
                setLoading(false);
                return { success: false, error: msg, errors: { codigo: msg } };
            }

            const { error: errorCatalogo } = await supabase
                .from('productos')
                .update({
                    codigo: codigoNormalizado,
                    nombre: productoData.nombre.trim(),
                    descripcion: productoData.descripcion?.trim() || null,
                    categoria_id: parseInt(productoData.categoria_id),
                    precio: parseFloat(productoData.precio),
                    precio_mayorista: productoData.precio_mayorista !== null && productoData.precio_mayorista !== undefined && productoData.precio_mayorista !== ''
                        ? parseFloat(productoData.precio_mayorista) : null,
                    costo: productoData.costo ? parseFloat(productoData.costo) : null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', id);
            if (errorCatalogo) throw errorCatalogo;

            const { data: loteInicial } = await supabase
                .from('productos_lotes').select('id')
                .eq('producto_id', id).eq('codigo_lote', 'INICIAL').maybeSingle();

            if (loteInicial) {
                const stockPayload = {
                    stock_minimo: parseInt(productoData.stock_minimo) || 0,
                    updated_at: new Date().toISOString(),
                };
                const puedeDesactivar = puede('productos.desactivar') || puede('productos.admin');
                if (puedeDesactivar && productoData.activo !== undefined) {
                    stockPayload.activo = productoData.activo;
                }
                await supabase.from('productos_stock')
                    .update(stockPayload)
                    .eq('lote_id', loteInicial.id)
                    .eq('sucursal_id', sucursal_id);
            }

            if (productoData.activo === false) {
                const { data: lotesProd } = await supabase
                    .from('productos_lotes').select('id').eq('producto_id', id);
                if (lotesProd?.length) {
                    const ids = lotesProd.map(l => l.id);
                    await supabase.from('productos_stock')
                        .update({ activo: false })
                        .in('lote_id', ids)
                        .eq('sucursal_id', sucursal_id);
                }
            }

            await cargarProductos();
            await cargarCatalogoGlobal();

            return { success: true };
        } catch (error) {
            const errorMessage = error.message || error.details || JSON.stringify(error);
            setError(errorMessage);
            console.error('Error actualizando producto:', error);
            return { success: false, error: errorMessage, errors: { general: errorMessage } };
        } finally {
            setLoading(false);
        }
    };

    const eliminarProducto = async (id) => {
        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada.';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg };
        }

        try {
            const { data: lotesProd } = await supabase
                .from('productos_lotes').select('id').eq('producto_id', id);

            if (lotesProd?.length) {
                const ids = lotesProd.map(l => l.id);
                await supabase.from('productos_stock')
                    .update({ activo: false, stock_actual: 0, stock_inicial: 0, stock_minimo: 0 })
                    .in('lote_id', ids)
                    .eq('sucursal_id', sucursal_id);

                await supabase.from('productos_lotes')
                    .update({ activo: false })
                    .in('id', ids);
            }

            await cargarProductos();
            return { success: true };
        } catch (error) {
            const msg = error?.message || error?.details || JSON.stringify(error);
            setError(msg);
            return { success: false, error: msg };
        } finally {
            setLoading(false);
        }
    };

    const obtenerStock = (productoId) => {
        const producto = productos.find(p => p.id === productoId);
        return producto?.stock_actual || 0;
    };

    const tieneStockSuficiente = (productoId, cantidad) => {
        const stock = obtenerStock(productoId);
        return stock >= cantidad;
    };

    return {
        productos,
        catalogoGlobal,
        categorias,
        loading,
        error,
        currentUser: currentUser?.roles?.nombre || null,
        crearProducto,
        actualizarProducto,
        eliminarProducto,
        validarProducto,
        obtenerStock,
        tieneStockSuficiente,
        recargarProductos: () => {
            cargarProductos();
            cargarCatalogoGlobal();
            cargarCategorias();
        }
    };
};