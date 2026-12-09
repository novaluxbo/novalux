// src/app/dashboard/traspasos-aumentos/hooks/useAnulaciones.js
import { useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export const useAnulaciones = ({ getStockLote, actualizarStockLote, registrarMovimiento, registrarAuditoria, obtenerMovimientoPorId, obtenerMovimientoParTraspaso, TIPO_MOVIMIENTO }) => {
    const revertirAumentoStock = useCallback(async ({ movimientoId, usuarioId, motivo = 'Anulación de aumento de stock' }) => {
        try {
            const movimiento = await obtenerMovimientoPorId(movimientoId);
            if (!movimiento) throw new Error('Movimiento no encontrado');
            if (movimiento.estado === 'anulado') throw new Error('Este movimiento ya fue anulado');
            if (movimiento.tipo_movimiento !== TIPO_MOVIMIENTO.ENTRADA_STOCK) throw new Error('Solo se pueden anular movimientos de entrada de stock');

            const d = movimiento.datos || {};
            if (!d.lote_id) throw new Error('Este movimiento no tiene lote asociado (legacy).');

            const producto = { id: d.producto_id, codigo: d.producto_codigo, nombre: d.producto_nombre };
            const lote = { id: d.lote_id, codigo_lote: d.lote_codigo, fecha_vencimiento: d.fecha_vencimiento };
            const cantidad = Number(d.cantidad) || 0;
            const sucursalId = movimiento.sucursal_id;

            const stockActual = await getStockLote(lote.id, sucursalId);
            const nuevoStock = stockActual - cantidad;
            if (nuevoStock < 0) throw new Error(`No se puede anular. Stock del lote (${stockActual}) menor a ${cantidad}.`);

            await actualizarStockLote({ loteId: lote.id, sucursalId, productoId: producto.id, nuevoStock });

            await registrarMovimiento({
                usuarioId, sucursalId, tipoMovimiento: TIPO_MOVIMIENTO.ANULACION,
                producto, lote, cantidad, observaciones: motivo, stockNuevo: nuevoStock,
                datosAdicionales: { motivo_anulacion: motivo, movimiento_anulado_id: movimientoId, tipo_original: movimiento.tipo_movimiento },
                movimientoAnuladoId: movimientoId
            });

            await supabase.from('movimientos').update({ estado: 'anulado', updated_at: new Date().toISOString() }).eq('id', movimientoId);

            await registrarAuditoria({
                usuarioId, movimientoId, movimientoOriginal: movimiento, motivo,
                datosAnteriores: { stock_antes: stockActual, estado: 'activo' },
                datosNuevos: { stock_despues: nuevoStock, estado: 'anulado' }
            });

            return { success: true, message: 'Aumento anulado correctamente' };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, registrarAuditoria, obtenerMovimientoPorId, TIPO_MOVIMIENTO]);

    const revertirTraspasoStock = useCallback(async ({ movimientoId, usuarioId, motivo = 'Anulación de traspaso' }) => {
        try {
            const movimiento = await obtenerMovimientoPorId(movimientoId);
            if (!movimiento) throw new Error('Movimiento no encontrado');
            if (movimiento.estado === 'anulado') throw new Error('Este movimiento ya fue anulado');
            if (movimiento.tipo_movimiento !== TIPO_MOVIMIENTO.TRASLADO_SUCURSAL) throw new Error('No es un traspaso');

            const d = movimiento.datos || {};
            const tipo = d.tipo;
            const sucursalOrigenId = tipo === 'salida_traspaso' ? movimiento.sucursal_id : d.sucursal_origen_id;
            const sucursalDestinoId = tipo === 'salida_traspaso' ? d.sucursal_destino_id : movimiento.sucursal_id;
            if (!sucursalOrigenId || !sucursalDestinoId) throw new Error('Origen/destino no determinados');
            if (!d.lote_id) throw new Error('Sin lote asociado (legacy).');

            const producto = { id: d.producto_id, codigo: d.producto_codigo, nombre: d.producto_nombre };
            const lote = { id: d.lote_id, codigo_lote: d.lote_codigo, fecha_vencimiento: d.fecha_vencimiento };
            const cantidad = Number(d.cantidad) || 0;
            if (cantidad <= 0) throw new Error('Cantidad inválida');

            const stockDestino = await getStockLote(lote.id, sucursalDestinoId);
            if (stockDestino < cantidad) throw new Error(`Destino tiene ${stockDestino}, se necesitan ${cantidad}.`);

            const movimientoPar = await obtenerMovimientoParTraspaso(movimiento);
            const stockOrigen = await getStockLote(lote.id, sucursalOrigenId);
            const nuevoStockOrigen = stockOrigen + cantidad;
            const nuevoStockDestino = stockDestino - cantidad;

            await actualizarStockLote({ loteId: lote.id, sucursalId: sucursalOrigenId, productoId: producto.id, nuevoStock: nuevoStockOrigen });
            await actualizarStockLote({ loteId: lote.id, sucursalId: sucursalDestinoId, productoId: producto.id, nuevoStock: nuevoStockDestino });

            await registrarMovimiento({
                usuarioId, sucursalId: sucursalOrigenId, tipoMovimiento: TIPO_MOVIMIENTO.ANULACION,
                producto, lote, cantidad, observaciones: `${motivo} - Devolución a origen`, stockNuevo: nuevoStockOrigen,
                datosAdicionales: {
                    motivo_anulacion: motivo, movimiento_anulado_id: movimiento.id,
                    movimiento_par_anulado_id: movimientoPar?.id || null,
                    tipo_original: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL, subtipo_original: tipo,
                    sucursal_destino_id: sucursalDestinoId, es_reversion_traspaso: true
                },
                movimientoAnuladoId: movimiento.id
            });

            await registrarMovimiento({
                usuarioId, sucursalId: sucursalDestinoId, tipoMovimiento: TIPO_MOVIMIENTO.ANULACION,
                producto, lote, cantidad, observaciones: `${motivo} - Retiro de destino`, stockNuevo: nuevoStockDestino,
                datosAdicionales: {
                    motivo_anulacion: motivo, movimiento_anulado_id: movimientoPar?.id || movimiento.id,
                    movimiento_par_anulado_id: movimiento.id,
                    tipo_original: TIPO_MOVIMIENTO.TRASLADO_SUCURSAL,
                    subtipo_original: tipo === 'salida_traspaso' ? 'entrada_traspaso' : 'salida_traspaso',
                    sucursal_origen_id: sucursalOrigenId, es_reversion_traspaso: true
                },
                movimientoAnuladoId: movimientoPar?.id || null
            });

            await supabase.from('movimientos').update({ estado: 'anulado', updated_at: new Date().toISOString() }).eq('id', movimiento.id);
            if (movimientoPar?.id) {
                await supabase.from('movimientos').update({ estado: 'anulado', updated_at: new Date().toISOString() }).eq('id', movimientoPar.id);
            }

            await registrarAuditoria({
                usuarioId, movimientoId: movimiento.id, movimientoOriginal: movimiento, motivo,
                datosAnteriores: { stock_origen_antes: stockOrigen, stock_destino_antes: stockDestino, estado: 'activo' },
                datosNuevos: { stock_origen_despues: nuevoStockOrigen, stock_destino_despues: nuevoStockDestino, estado: 'anulado', movimiento_par_id: movimientoPar?.id || null }
            });

            return { success: true, message: 'Traspaso anulado correctamente' };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, registrarAuditoria, obtenerMovimientoPorId, obtenerMovimientoParTraspaso, TIPO_MOVIMIENTO]);

    const anularMovimiento = useCallback(async ({ movimientoId, usuarioId, motivo = 'Anulación manual' }) => {
        try {
            const movimiento = await obtenerMovimientoPorId(movimientoId);
            if (!movimiento) throw new Error('Movimiento no encontrado');
            if (movimiento.estado === 'anulado') throw new Error('Este movimiento ya fue anulado');

            switch (movimiento.tipo_movimiento) {
                case TIPO_MOVIMIENTO.ENTRADA_STOCK:
                    return await revertirAumentoStock({ movimientoId, usuarioId, motivo });
                case TIPO_MOVIMIENTO.TRASLADO_SUCURSAL:
                    return await revertirTraspasoStock({ movimientoId, usuarioId, motivo });
                case TIPO_MOVIMIENTO.SALIDA_STOCK: {
                    const d = movimiento.datos || {};
                    if (!d.lote_id) throw new Error('Sin lote asociado (legacy).');
                    const producto = { id: d.producto_id, codigo: d.producto_codigo, nombre: d.producto_nombre };
                    const lote = { id: d.lote_id, codigo_lote: d.lote_codigo, fecha_vencimiento: d.fecha_vencimiento };
                    const cantidad = Number(d.cantidad) || 0;
                    const sucursalId = movimiento.sucursal_id;

                    const stockActual = await getStockLote(lote.id, sucursalId);
                    const nuevoStock = stockActual + cantidad;
                    await actualizarStockLote({ loteId: lote.id, sucursalId, productoId: producto.id, nuevoStock });

                    await registrarMovimiento({
                        usuarioId, sucursalId, tipoMovimiento: TIPO_MOVIMIENTO.ANULACION,
                        producto, lote, cantidad, observaciones: motivo, stockNuevo: nuevoStock,
                        datosAdicionales: { motivo_anulacion: motivo, movimiento_anulado_id: movimientoId, tipo_original: movimiento.tipo_movimiento }
                    });
                    await supabase.from('movimientos').update({ estado: 'anulado' }).eq('id', movimientoId);
                    return { success: true, message: 'Salida anulada correctamente' };
                }
                default:
                    throw new Error(`No se puede anular tipo: ${movimiento.tipo_movimiento}`);
            }
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [getStockLote, actualizarStockLote, registrarMovimiento, obtenerMovimientoPorId, revertirAumentoStock, revertirTraspasoStock, TIPO_MOVIMIENTO]);

    return { revertirAumentoStock, revertirTraspasoStock, anularMovimiento };
};