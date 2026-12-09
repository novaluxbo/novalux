// src/app/dashboard/traspasos-aumentos/hooks/useTraspasos.js
import { useState, useCallback } from 'react';
import { useStockLotes } from './useStockLotes';
import { useLotes } from './useLotes';
import { useMovimientos } from './useMovimientos';
import { useAnulaciones } from './useAnulaciones';

export const useTraspasos = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const { getStockActual, getStockLote, obtenerLotesProducto, actualizarStockLote } = useStockLotes();
    const { generarCodigoLote, buscarOCrearLote } = useLotes();
    const {
        registrarMovimiento, registrarAuditoria, obtenerMovimientoPorId,
        obtenerMovimientoParTraspaso, obtenerMovimientosActivos, TIPO_MOVIMIENTO
    } = useMovimientos();
    const { revertirAumentoStock, revertirTraspasoStock, anularMovimiento } = useAnulaciones({
        getStockLote, actualizarStockLote, registrarMovimiento, registrarAuditoria,
        obtenerMovimientoPorId, obtenerMovimientoParTraspaso, TIPO_MOVIMIENTO
    });

    // ── Aumento ──
    const aumentarStock = useCallback(async ({ usuarioId, sucursalId, producto, cantidad, lote, observaciones = '', motivo = 'aumento_manual' }) => {
        setLoading(true);
        setError(null);
        try {
            if (cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0');
            if (!lote?.fecha_vencimiento) throw new Error('La fecha de vencimiento es obligatoria');

            const codigoLote = await generarCodigoLote(producto.id, producto.codigo, lote.fecha_vencimiento);
            const loteResult = await buscarOCrearLote({
                productoId: producto.id, codigoLote, fechaVencimiento: lote.fecha_vencimiento, costo: producto.costo ?? null
            });
            const stockLoteActual = await getStockLote(loteResult.id, sucursalId);
            const nuevoStock = stockLoteActual + cantidad;

            await actualizarStockLote({ loteId: loteResult.id, sucursalId, productoId: producto.id, nuevoStock });
            await registrarMovimiento({
                usuarioId, sucursalId, tipoMovimiento: TIPO_MOVIMIENTO.ENTRADA_STOCK,
                producto, lote: { id: loteResult.id, codigo_lote: codigoLote, fecha_vencimiento: lote.fecha_vencimiento },
                cantidad, observaciones, stockNuevo: nuevoStock,
                datosAdicionales: { motivo, lote_creado: loteResult.creado }
            });

            return { success: true, loteId: loteResult.id, loteCodigo: codigoLote, stockAnterior: stockLoteActual, stockNuevo: nuevoStock, cantidadAumentada: cantidad };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [generarCodigoLote, buscarOCrearLote, getStockLote, actualizarStockLote, registrarMovimiento, TIPO_MOVIMIENTO]);

    // ── Disminuir ──
    const disminuirStock = useCallback(async ({ usuarioId, sucursalId, producto, lote, cantidad, observaciones = '', motivo = 'salida_manual' }) => {
        setLoading(true);
        setError(null);
        try {
            if (cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0');
            if (!lote?.id) throw new Error('Debe seleccionar un lote');
            const stockActual = await getStockLote(lote.id, sucursalId);
            if (stockActual < cantidad) throw new Error(`Stock insuficiente. Disponible: ${stockActual}, solicitado: ${cantidad}`);
            const nuevoStock = stockActual - cantidad;
            await actualizarStockLote({ loteId: lote.id, sucursalId, productoId: producto.id, nuevoStock });
            await registrarMovimiento({
                usuarioId, sucursalId, tipoMovimiento: TIPO_MOVIMIENTO.SALIDA_STOCK,
                producto, lote, cantidad, observaciones, stockNuevo: nuevoStock, datosAdicionales: { motivo }
            });
            return { success: true, stockAnterior: stockActual, stockNuevo: nuevoStock, cantidadDisminuida: cantidad };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, TIPO_MOVIMIENTO]);

    // ── Ajustar ──
    const ajustarStock = useCallback(async ({ usuarioId, sucursalId, producto, lote, nuevoStock, observaciones = '', motivo = 'ajuste_manual' }) => {
        setLoading(true);
        setError(null);
        try {
            if (nuevoStock < 0) throw new Error('El stock no puede ser negativo');
            if (!lote?.id) throw new Error('Debe seleccionar un lote');
            const stockActual = await getStockLote(lote.id, sucursalId);
            const diferencia = nuevoStock - stockActual;
            await actualizarStockLote({ loteId: lote.id, sucursalId, productoId: producto.id, nuevoStock });
            const tipoMovimiento = diferencia > 0 ? TIPO_MOVIMIENTO.ENTRADA_STOCK : TIPO_MOVIMIENTO.SALIDA_STOCK;
            await registrarMovimiento({
                usuarioId, sucursalId, tipoMovimiento, producto, lote,
                cantidad: Math.abs(diferencia), observaciones, stockNuevo: nuevoStock,
                datosAdicionales: { motivo, ajuste: true, stockAnterior: stockActual }
            });
            return { success: true, stockAnterior: stockActual, stockNuevo: nuevoStock, diferencia, tipo: diferencia > 0 ? 'aumento' : 'disminucion' };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, TIPO_MOVIMIENTO]);

    // ── Traspaso ──
    const traspasarStock = useCallback(async ({ usuarioId, sucursalOrigenId, sucursalDestinoId, producto, lote, cantidad, observaciones = '', motivo = 'traslado_sucursal' }) => {
        setLoading(true);
        setError(null);
        try {
            if (cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0');
            if (sucursalOrigenId === sucursalDestinoId) throw new Error('Origen y destino deben ser diferentes');
            if (!lote?.id) throw new Error('Debe seleccionar un lote');

            const stockOrigen = await getStockLote(lote.id, sucursalOrigenId);
            if (stockOrigen < cantidad) throw new Error(`Stock insuficiente. Disponible: ${stockOrigen}, solicitado: ${cantidad}`);
            const stockDestino = await getStockLote(lote.id, sucursalDestinoId);
            const nuevoStockOrigen = stockOrigen - cantidad;
            const nuevoStockDestino = stockDestino + cantidad;

            await actualizarStockLote({ loteId: lote.id, sucursalId: sucursalOrigenId, productoId: producto.id, nuevoStock: nuevoStockOrigen });
            await actualizarStockLote({ loteId: lote.id, sucursalId: sucursalDestinoId, productoId: producto.id, nuevoStock: nuevoStockDestino });

            await registrarMovimiento({
                usuarioId, sucursalId: sucursalOrigenId, tipoMovimiento: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL,
                producto, lote, cantidad, observaciones: `${observaciones} - Traspaso a ${sucursalDestinoId}`,
                stockNuevo: nuevoStockOrigen,
                datosAdicionales: { motivo, tipo: 'salida_traspaso', sucursal_destino_id: sucursalDestinoId }
            });
            await registrarMovimiento({
                usuarioId, sucursalId: sucursalDestinoId, tipoMovimiento: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL,
                producto, lote, cantidad, observaciones: `${observaciones} - Traspaso desde ${sucursalOrigenId}`,
                stockNuevo: nuevoStockDestino,
                datosAdicionales: { motivo, tipo: 'entrada_traspaso', sucursal_origen_id: sucursalOrigenId }
            });

            return {
                success: true, traspaso: {
                    cantidad, loteId: lote.id,
                    sucursalOrigen: { id: sucursalOrigenId, stockAnterior: stockOrigen, stockNuevo: nuevoStockOrigen },
                    sucursalDestino: { id: sucursalDestinoId, stockAnterior: stockDestino, stockNuevo: nuevoStockDestino }
                }
            };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, TIPO_MOVIMIENTO]);

    // ── Traspaso múltiple ──
    const traspasarMultiplesStocks = useCallback(async ({ usuarioId, sucursalOrigenId, items }) => {
        setLoading(true);
        setError(null);
        try {
            if (!items?.length) throw new Error('No hay items');
            const sucursalesDestino = [...new Set(items.map(i => i.sucursalDestinoId))];
            if (sucursalesDestino.length > 1) throw new Error('Todos deben ir a la misma sucursal destino');

            const resultados = [];
            for (const item of items) {
                if (item.cantidad <= 0) throw new Error(`Cantidad inválida para ${item.producto.nombre}`);
                const sucursalDestinoId = item.sucursalDestinoId;
                if (sucursalOrigenId === sucursalDestinoId) throw new Error(`Origen y destino iguales para ${item.producto.nombre}`);
                if (!item.lote?.id) throw new Error(`Falta lote para ${item.producto.nombre}`);

                const stockOrigen = await getStockLote(item.lote.id, sucursalOrigenId);
                if (stockOrigen < item.cantidad) throw new Error(`Stock insuficiente para ${item.producto.nombre}. Disponible: ${stockOrigen}`);
                const stockDestino = await getStockLote(item.lote.id, sucursalDestinoId);
                const nuevoStockOrigen = stockOrigen - item.cantidad;
                const nuevoStockDestino = stockDestino + item.cantidad;

                await actualizarStockLote({ loteId: item.lote.id, sucursalId: sucursalOrigenId, productoId: item.producto.id, nuevoStock: nuevoStockOrigen });
                await actualizarStockLote({ loteId: item.lote.id, sucursalId: sucursalDestinoId, productoId: item.producto.id, nuevoStock: nuevoStockDestino });

                await registrarMovimiento({
                    usuarioId, sucursalId: sucursalOrigenId, tipoMovimiento: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL,
                    producto: item.producto, lote: item.lote, cantidad: item.cantidad,
                    observaciones: item.observaciones || 'Traspaso múltiple', stockNuevo: nuevoStockOrigen,
                    datosAdicionales: { motivo: 'traslado_sucursal', tipo: 'salida_traspaso', sucursal_destino_id: sucursalDestinoId, es_multiple: true }
                });
                await registrarMovimiento({
                    usuarioId, sucursalId: sucursalDestinoId, tipoMovimiento: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL,
                    producto: item.producto, lote: item.lote, cantidad: item.cantidad,
                    observaciones: item.observaciones || 'Traspaso múltiple', stockNuevo: nuevoStockDestino,
                    datosAdicionales: { motivo: 'traslado_sucursal', tipo: 'entrada_traspaso', sucursal_origen_id: sucursalOrigenId, es_multiple: true }
                });

                resultados.push({
                    success: true, producto: item.producto, lote: item.lote, cantidad: item.cantidad,
                    sucursalOrigen: { id: sucursalOrigenId, stockAnterior: stockOrigen, stockNuevo: nuevoStockOrigen },
                    sucursalDestino: { id: sucursalDestinoId, stockAnterior: stockDestino, stockNuevo: nuevoStockDestino }
                });
            }
            return { success: true, resultados, totalTraspasos: resultados.length };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, TIPO_MOVIMIENTO]);

    const obtenerStocksSucursal = useCallback(async (sucursalId, productoIds = null) => {
        try {
            const { createClient } = await import('@/lib/supabase/client');
            const supabase = createClient();
            let query = supabase
                .from('productos_stock')
                .select(`*, productos:producto_id (id, codigo, nombre, precio, categoria_id), lotes:lote_id (id, codigo_lote, fecha_vencimiento)`)
                .eq('sucursal_id', sucursalId)
                .eq('activo', true);
            if (productoIds?.length) query = query.in('producto_id', productoIds);
            const { data, error } = await query;
            if (error) throw error;
            return { success: true, stocks: data };
        } catch (err) {
            return { success: false, error: err.message, stocks: [] };
        }
    }, []);

    return {
        loading, error,
        aumentarStock, disminuirStock, ajustarStock,
        traspasarStock, traspasarMultiplesStocks,
        anularMovimiento,
        obtenerMovimientosActivos,
        obtenerStocksSucursal,
        getStockActual, getStockLote, obtenerLotesProducto, buscarOCrearLote,
        TIPO_MOVIMIENTO
    };
};