// src/app/dashboard/cartera-productos/hooks/useProductos.js
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { usePermisos } from '@/hooks/usePermisos';

const supabase = createClient();

export const useProductos = (sucursalId) => {
    const [productos, setProductos] = useState([]);
    const sucursal_id = sucursalId;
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
    }, [sucursalId]);

    const cargarProductos = async () => {
        if (!sucursal_id) {
            setProductos([]);
            return;
        }

        setLoading(true);
        try {
            const { data: catalogo, error: errCat } = await supabase
                .from('productos')
                .select(`
                id, codigo, nombre, descripcion, precio, precio_mayorista,
                fecha_vencimiento, costo, activo, created_at, updated_at,
                categoria_id,
                categorias ( id, nombre )
            `)
                .order('codigo', { ascending: true });

            if (errCat) throw errCat;

            const { data: stocks, error: errStock } = await supabase
                .from('productos_stock')
                .select(`
                id, producto_id, sucursal_id,
                stock_actual, stock_inicial, stock_minimo, activo,
                created_at, updated_at
            `)
                .eq('sucursal_id', sucursal_id);

            if (errStock) throw errStock;

            const { data: sucursalData } = await supabase
                .from('sucursales')
                .select('id, nombre')
                .eq('id', sucursal_id)
                .maybeSingle();

            const stockPorProducto = new Map(
                (stocks || []).map(s => [s.producto_id, s])
            );

            const productosFormateados = (catalogo || []).map(item => {
                const stock = stockPorProducto.get(item.id) || null;

                return {
                    id: item.id,
                    codigo: item.codigo,
                    nombre: item.nombre,
                    descripcion: item.descripcion,
                    precio: item.precio,
                    precio_mayorista: item.precio_mayorista,
                    fecha_vencimiento: item.fecha_vencimiento,
                    costo: item.costo,
                    stock_actual: stock?.stock_actual ?? 0,
                    stock_inicial: stock?.stock_inicial ?? 0,
                    stock_minimo: stock?.stock_minimo ?? 0,

                    activo: (item.activo === true) && (stock?.activo ?? true),
                    activo_global: item.activo,
                    activo_sucursal: stock?.activo ?? true,

                    created_at: item.created_at,
                    updated_at: item.updated_at,
                    categoria_id: item.categoria_id,
                    sucursal_id: sucursal_id,
                    categorias: item.categorias,
                    sucursales: sucursalData || { id: sucursal_id, nombre: 'Cargando...' },
                    stock_id: stock?.id ?? null,
                    stock_created_at: stock?.created_at ?? null,
                    stock_updated_at: stock?.updated_at ?? null
                };
            });

            setProductos(productosFormateados);
        } catch (error) {
            console.error('ERROR REAL:', error);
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

        if (!productoData.codigo?.trim()) {
            errors.codigo = 'Código es requerido';
        }
        if (!productoData.nombre?.trim()) {
            errors.nombre = 'Nombre es requerido';
        }
        if (!productoData.categoria_id) {
            errors.categoria_id = 'Categoría es requerida';
        }
        if (!productoData.precio || productoData.precio < 0) {
            errors.precio = 'Precio debe ser mayor o igual a 0';
        }

        if (productoData.fecha_vencimiento) {
            if (!puede('productos.precios')) {
                const hoy = new Date();
                hoy.setHours(0, 0, 0, 0);
                const fechaVenc = new Date(productoData.fecha_vencimiento + 'T00:00:00');

                if (!isNaN(fechaVenc.getTime()) && fechaVenc < hoy) {
                    errors.fecha_vencimiento = 'Solo usuarios con permiso de precios pueden registrar fechas pasadas. Debes usar una fecha futura.';
                }
            }
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    };

    const crearProducto = async (productoData) => {
        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada. Selecciona una sucursal antes de crear un producto.';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg, errors: { general: msg } };
        }

        const validacion = validarProducto(productoData);
        if (!validacion.isValid) {
            const errorMsg = 'Errores de validación: ' + JSON.stringify(validacion.errors);
            setError(errorMsg);
            setLoading(false);
            return { success: false, errors: validacion.errors, error: errorMsg };
        }

        try {
            const stockInicial = parseInt(productoData.stock_inicial) || 0;
            const stockMinimo = parseInt(productoData.stock_minimo) || 0;
            const codigoNormalizado = productoData.codigo.trim();

            const { data: catalogoExistente, error: errorBusquedaCatalogo } = await supabase
                .from('productos')
                .select('id, codigo, nombre')
                .eq('codigo', codigoNormalizado)
                .maybeSingle();

            if (errorBusquedaCatalogo && errorBusquedaCatalogo.code !== 'PGRST116') {
                throw errorBusquedaCatalogo;
            }

            if (catalogoExistente) {
                const msg = `El código "${codigoNormalizado}" ya existe en el catálogo (producto: "${catalogoExistente.nombre}"). Los códigos son únicos globalmente para todas las sucursales.`;
                setError(msg);
                setLoading(false);
                return { success: false, error: msg, errors: { codigo: msg } };
            }

            const { data: nuevoCatalogo, error: errorCatalogo } = await supabase
                .from('productos')
                .insert({
                    codigo: codigoNormalizado,
                    nombre: productoData.nombre.trim(),
                    descripcion: productoData.descripcion?.trim() || null,
                    categoria_id: parseInt(productoData.categoria_id),
                    precio: parseFloat(productoData.precio),
                    precio_mayorista: productoData.precio_mayorista !== null &&
                        productoData.precio_mayorista !== undefined &&
                        productoData.precio_mayorista !== ''
                        ? parseFloat(productoData.precio_mayorista)
                        : null,
                    fecha_vencimiento: productoData.fecha_vencimiento || null,
                    costo: productoData.costo ? parseFloat(productoData.costo) : null,
                    activo: true
                })
                .select()
                .single();

            if (errorCatalogo) throw errorCatalogo;
            const productoId = nuevoCatalogo.id;

            const { data: sucursalesActivas, error: errorSucursales } = await supabase
                .from('sucursales')
                .select('id, nombre')
                .eq('activo', true);

            if (errorSucursales) throw errorSucursales;
            if (!sucursalesActivas || sucursalesActivas.length === 0) {
                await supabase.from('productos').delete().eq('id', productoId);
                throw new Error('No hay sucursales activas para asignar stock');
            }

            const stocksAInsertar = sucursalesActivas.map(s => ({
                producto_id: productoId,
                sucursal_id: s.id,
                stock_actual: s.id === sucursal_id ? stockInicial : 0,
                stock_inicial: s.id === sucursal_id ? stockInicial : 0,
                stock_minimo: s.id === sucursal_id ? stockMinimo : 0,
                activo: true
            }));

            const { data: stocksCreados, error: errorStock } = await supabase
                .from('productos_stock')
                .insert(stocksAInsertar)
                .select(`
                    *,
                    producto:producto_id (
                        *,
                        categorias (*)
                    )
                `);

            if (errorStock) {
                await supabase.from('productos').delete().eq('id', productoId);
                throw errorStock;
            }

            const stockActual = stocksCreados.find(s => s.sucursal_id === sucursal_id);
            const sucursalInfo = sucursalesActivas.find(s => s.id === sucursal_id);

            const productoCompleto = {
                id: nuevoCatalogo.id,
                codigo: nuevoCatalogo.codigo,
                nombre: nuevoCatalogo.nombre,
                descripcion: nuevoCatalogo.descripcion,
                precio: nuevoCatalogo.precio,
                precio_mayorista: nuevoCatalogo.precio_mayorista,
                fecha_vencimiento: nuevoCatalogo.fecha_vencimiento,
                costo: nuevoCatalogo.costo,
                stock_actual: stockActual?.stock_actual ?? 0,
                stock_inicial: stockActual?.stock_inicial ?? 0,
                stock_minimo: stockActual?.stock_minimo ?? 0,
                activo: nuevoCatalogo.activo,
                activo_global: nuevoCatalogo.activo,
                activo_sucursal: stockActual?.activo ?? true,
                created_at: nuevoCatalogo.created_at,
                updated_at: nuevoCatalogo.updated_at,
                categoria_id: nuevoCatalogo.categoria_id,
                sucursal_id: sucursal_id,
                categorias: stockActual?.producto?.categorias ?? null,
                sucursales: sucursalInfo ? { id: sucursalInfo.id, nombre: sucursalInfo.nombre } : null,
                stock_id: stockActual?.id,
                stock_created_at: stockActual?.created_at,
                stock_updated_at: stockActual?.updated_at
            };

            setProductos(prev => [productoCompleto, ...prev]);

            setCatalogoGlobal(prev => [
                ...prev,
                {
                    id: nuevoCatalogo.id,
                    codigo: nuevoCatalogo.codigo,
                    nombre: nuevoCatalogo.nombre,
                    activo: nuevoCatalogo.activo
                }
            ]);

            return { success: true, data: productoCompleto };
        } catch (error) {
            const errorMessage = error.message || error.details || JSON.stringify(error);
            setError(errorMessage);
            console.error('Error creando producto:', error);
            return {
                success: false,
                error: errorMessage,
                errors: { general: errorMessage }
            };
        } finally {
            setLoading(false);
        }
    };

    const actualizarProducto = async (id, productoData) => {
        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada. Selecciona una sucursal antes de editar.';
            setError(msg);
            setLoading(false);
            return { success: false, error: msg, errors: { general: msg } };
        }

        const validacion = validarProducto(productoData);
        if (!validacion.isValid) {
            const errorMsg = 'Errores de validación: ' + JSON.stringify(validacion.errors);
            setError(errorMsg);
            setLoading(false);
            return { success: false, errors: validacion.errors, error: errorMsg };
        }

        try {
            const codigoNormalizado = productoData.codigo.trim();

            const { data: codigoExistente, error: errorCodigo } = await supabase
                .from('productos')
                .select('id, codigo, nombre')
                .eq('codigo', codigoNormalizado)
                .neq('id', id)
                .maybeSingle();

            if (errorCodigo && errorCodigo.code !== 'PGRST116') throw errorCodigo;

            if (codigoExistente) {
                const msg = `El código "${codigoNormalizado}" ya existe en el catálogo (producto: "${codigoExistente.nombre}"). Los códigos son únicos globalmente.`;
                setError(msg);
                setLoading(false);
                return { success: false, error: msg, errors: { codigo: msg } };
            }

            const { data: catalogoActualizado, error: errorCatalogo } = await supabase
                .from('productos')
                .update({
                    codigo: codigoNormalizado,
                    nombre: productoData.nombre.trim(),
                    descripcion: productoData.descripcion?.trim() || null,
                    categoria_id: parseInt(productoData.categoria_id),
                    precio: parseFloat(productoData.precio),
                    precio_mayorista: productoData.precio_mayorista !== null &&
                        productoData.precio_mayorista !== undefined &&
                        productoData.precio_mayorista !== ''
                        ? parseFloat(productoData.precio_mayorista)
                        : null,
                    fecha_vencimiento: productoData.fecha_vencimiento || null,
                    costo: productoData.costo ? parseFloat(productoData.costo) : null,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id)
                .select(`*, categorias (*)`)
                .single();

            if (errorCatalogo) throw errorCatalogo;

            const puedeDesactivar = puede('productos.desactivar') || puede('productos.admin');

            console.log('🔑 puedeDesactivar →', puedeDesactivar);
            console.log('🔑 sucursal_id →', sucursal_id);
            console.log('🔑 productoData.activo →', productoData.activo);
            console.log('🔑 id →', id);

            const stockPayload = {
                producto_id: id,
                sucursal_id: sucursal_id,
                stock_minimo: parseInt(productoData.stock_minimo) || 0,
                updated_at: new Date().toISOString()
            };

            if (puedeDesactivar && productoData.activo !== undefined) {
                stockPayload.activo = productoData.activo;
            }

            console.log('🔍 stockPayload →', stockPayload);

            const { data: stockUpsert, error: errorStock } = await supabase
                .from('productos_stock')
                .upsert(stockPayload, { onConflict: 'producto_id,sucursal_id' })
                .select()
                .single();

            console.log('🔍 stockUpsert →', stockUpsert);
            console.log('🔍 errorStock →', errorStock);

            if (errorStock) throw errorStock;

            const { data: sucursalInfo } = await supabase
                .from('sucursales')
                .select('id, nombre')
                .eq('id', sucursal_id)
                .single();

            const productoCompleto = {
                ...catalogoActualizado,
                sucursal_id,
                stock_actual: stockUpsert?.stock_actual ?? 0,
                stock_inicial: stockUpsert?.stock_inicial ?? 0,
                stock_minimo: stockUpsert?.stock_minimo ?? 0,

                activo: (catalogoActualizado.activo === true) && (stockUpsert?.activo ?? true),
                activo_global: catalogoActualizado.activo,
                activo_sucursal: stockUpsert?.activo ?? true,

                stock_id: stockUpsert?.id,
                stock_created_at: stockUpsert?.created_at,
                stock_updated_at: stockUpsert?.updated_at,
                sucursales: sucursalInfo
            };

            setProductos(prev => prev.map(prod => prod.id === id ? productoCompleto : prod));

            setCatalogoGlobal(prev => prev.map(cat =>
                cat.id === id
                    ? { ...cat, codigo: catalogoActualizado.codigo, nombre: catalogoActualizado.nombre }
                    : cat
            ));

            return { success: true, data: productoCompleto };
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
        console.log('🔍 eliminarProducto →', { id, sucursal_id });

        setLoading(true);
        setError(null);

        if (!sucursal_id) {
            const msg = 'No hay sucursal seleccionada. Selecciona una sucursal antes de desactivar.';
            console.error('❌ eliminarProducto sin sucursal_id');
            setError(msg);
            setLoading(false);
            return { success: false, error: msg };
        }

        try {
            const { error } = await supabase
                .from('productos_stock')
                .upsert(
                    {
                        producto_id: id,
                        sucursal_id: sucursal_id,
                        activo: false,
                        stock_actual: 0,
                        stock_inicial: 0,
                        stock_minimo: 0,
                        updated_at: new Date().toISOString()
                    },
                    { onConflict: 'producto_id,sucursal_id' }
                );

            if (error) throw error;

            setProductos(prev =>
                prev.map(prod =>
                    prod.id === id
                        ? { ...prod, activo: false, activo_sucursal: false }
                        : prod
                )
            );

            console.log('✅ eliminarProducto OK (solo sucursal', sucursal_id, ')');
            return { success: true };
        } catch (error) {
            console.error('ERROR eliminarProducto:', error);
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