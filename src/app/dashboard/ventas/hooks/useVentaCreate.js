// src/app/dashboard/ventas/hooks/useVentaCreate.js
import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient()

export function useVentaCreate({ currentUser } = {}) {
    const [creando, setCreando] = useState(false);
    const [error, setError] = useState(null);

    const crearVentasMultiples = useCallback(async ({
        cliente,
        items,
        tipoCliente,
        metodoPago,
        comprobanteUrl,
        notaCabecera,
        sucursalId,
    }) => {
        if (!currentUser?.id) throw new Error('No hay usuario autenticado');

        const sucursalEfectiva = sucursalId || currentUser?.sucursal_id;
        if (!sucursalEfectiva) {
            setCreando(false);
            return {
                success: false,
                error: 'No hay sucursal seleccionada. Elegí una sucursal en el sidebar.',
            };
        }

        if (!cliente?.id) throw new Error('Debés seleccionar un cliente');
        if (!items?.length) throw new Error('El carrito está vacío');
        if (!tipoCliente) throw new Error('Debés indicar el tipo de cliente');

        setCreando(true);
        setError(null);

        // 1) Agrupar cantidades por producto
        const cantidadesPorProducto = new Map();
        for (const item of items) {
            const pid = item.producto_id;
            const cant = Number(item.cantidad) || 0;
            cantidadesPorProducto.set(pid, (cantidadesPorProducto.get(pid) || 0) + cant);
        }

        // 2) Validar stock antes de insertar
        const productoIds = [...cantidadesPorProducto.keys()];
        const { data: stocks, error: stockErr } = await supabase
            .from('productos_stock')
            .select('producto_id, stock_actual')
            .eq('sucursal_id', sucursalEfectiva)
            .eq('activo', true)
            .in('producto_id', productoIds);

        if (stockErr) {
            setCreando(false);
            return { success: false, error: 'Error consultando stock' };
        }

        const stockMap = new Map();
        for (const s of stocks || []) {
            stockMap.set(s.producto_id, (stockMap.get(s.producto_id) || 0) + (s.stock_actual || 0));
        }

        for (const [pid, cantNecesaria] of cantidadesPorProducto.entries()) {
            const stockDisponible = stockMap.get(pid) ?? 0;
            if (cantNecesaria > stockDisponible) {
                const prodNombre = items.find(i => i.producto_id === pid)?.nombre_producto || `ID ${pid}`;
                setCreando(false);
                return {
                    success: false,
                    error: `Stock insuficiente para "${prodNombre}". Disponible: ${stockDisponible}, solicitado: ${cantNecesaria}`,
                };
            }
        }

        // 3) Insertar ventas
        try {
            const ahora = new Date().toISOString();

            const filas = items.map((item) => {
                const cantidad = Number(item.cantidad) || 0;
                const precioUnit = Number(item.precio_unitario) || 0;
                const descuentoLinea = Number(item.descuento_venta) || 0;
                const montoBruto = +(cantidad * precioUnit).toFixed(2);
                const montoTotal = +(montoBruto - descuentoLinea).toFixed(2);

                if (cantidad <= 0) throw new Error('Cantidad inválida');
                if (precioUnit < 0) throw new Error('Precio inválido');
                if (montoTotal < 0) throw new Error('El descuento supera el monto bruto');

                return {
                    fecha_venta: ahora,
                    created_at: ahora,
                    updated_at: ahora,
                    cliente_id: cliente.id,
                    codigo_cliente: cliente.codigo_cliente || null,
                    nombre_cliente: cliente.nombre_cliente,
                    tipo_cliente: tipoCliente,
                    producto_id: item.producto_id,
                    codigo_producto: item.codigo_producto,
                    nombre_producto: item.nombre_producto,
                    descripcion_producto: item.descripcion_producto || null,
                    categoria_id: item.categoria_id ?? null,
                    categoria_nombre: item.categoria_nombre ?? null,
                    cantidad,
                    precio_unitario: precioUnit,
                    monto_bruto: montoBruto,
                    descuento_venta: descuentoLinea,
                    monto_total: montoTotal,
                    vendedor_id: currentUser.id,
                    sucursal_id: sucursalEfectiva,
                    metodo_pago: metodoPago,
                    comprobante_url: comprobanteUrl || null,
                    depositado: false,
                    nota_individual: notaCabecera || item.nota_individual || null,
                    estado: 'activa',
                };
            });

            const { data, error: err } = await supabase
                .from('ventas')
                .insert(filas)
                .select(`
                    id, numero_recibo, fecha_venta, created_at, updated_at,
                    cliente_id, codigo_cliente, nombre_cliente, tipo_cliente,
                    producto_id, codigo_producto, nombre_producto, descripcion_producto,
                    categoria_id, categoria_nombre,
                    cantidad, precio_unitario, monto_bruto, descuento_venta, monto_total,
                    vendedor_id, sucursal_id,
                    metodo_pago, comprobante_url, depositado,
                    nota_individual, estado,
                    motivo_anulacion, fecha_anulacion, usuario_anulacion
                `);

            if (err) throw err;

            // 4) Descontar stock por lotes (FEFO) + guardar detalle
            const erroresStock = [];
            const detallesStock = {};   // { producto_id: [{lote_id, stock_id, cantidad}, ...] }

            for (const [pid, cant] of cantidadesPorProducto.entries()) {
                const { data: detalle, error: rpcErr } = await supabase.rpc('descontar_stock_fefo', {
                    p_producto_id: pid,
                    p_sucursal_id: sucursalEfectiva,
                    p_cantidad: cant,
                });
                if (rpcErr || !detalle) {
                    erroresStock.push({ producto_id: pid, error: rpcErr?.message || 'Sin stock' });
                } else {
                    detallesStock[pid] = detalle;
                }
            }

            if (erroresStock.length > 0) {
                // Rollback: devolver stock de los que sí se descontaron
                for (const [pid, cant] of cantidadesPorProducto.entries()) {
                    const yaFallo = erroresStock.some(e => e.producto_id === pid);
                    if (!yaFallo) {
                        await supabase.rpc('devolver_stock_fefo', {
                            p_producto_id: pid,
                            p_sucursal_id: sucursalEfectiva,
                            p_cantidad: cant,
                            p_detalle: detallesStock[pid] || null,
                        });
                    }
                }
                const idsInsertados = (data || []).map(v => v.id);
                if (idsInsertados.length > 0) {
                    await supabase.from('ventas').delete().in('id', idsInsertados);
                }
                throw new Error('No se pudo descontar el stock. Venta cancelada.');
            }

            // 5) Guardar el detalle de stock en cada venta
            //    (necesario para anulaciones futuras: saber a qué lotes devolver)
            for (const venta of data || []) {
                const detalle = detallesStock[venta.producto_id];
                if (detalle) {
                    await supabase.from('ventas')
                        .update({ datos_stock: detalle })
                        .eq('id', venta.id);
                }
            }

            return { success: true, ventasCreadas: data || [] };
        } catch (err) {
            setError(err.message || 'Error al crear la venta');
            return { success: false, error: err.message };
        } finally {
            setCreando(false);
        }
    }, [currentUser]);

    return { crearVentasMultiples, creando, error };
}