// src/app/dashboard/traspasos-aumentos/hooks/useMovimientos.js
import { useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

const TIPO_MOVIMIENTO = {
    ENTRADA_STOCK: 'entrada_stock',
    SALIDA_STOCK: 'salida_stock',
    AJUSTE_STOCK: 'ajuste_stock',
    TRASLADO_SUCURSAL: 'traslado_sucursal',
    CREACION_PRODUCTO: 'creacion_producto',
    ACTUALIZACION_PRODUCTO: 'actualizacion_producto',
    ELIMINACION_PRODUCTO: 'eliminacion_producto',
    ANULACION: 'anulacion'
};

export const useMovimientos = () => {
    const registrarMovimiento = useCallback(async ({
        usuarioId, sucursalId, tipoMovimiento, producto, lote = null, cantidad,
        observaciones = '', fecha = new Date(), stockNuevo = null,
        datosAdicionales = {}, movimientoAnuladoId = null
    }) => {
        try {
            const movimientoData = {
                fecha: fecha.toISOString(),
                cantidad,
                producto_id: producto.id,
                producto_codigo: producto.codigo,
                producto_nombre: producto.nombre,
                lote_id: lote?.id ?? null,
                lote_codigo: lote?.codigo_lote ?? null,
                fecha_vencimiento: lote?.fecha_vencimiento ?? null,
                observaciones,
                stock_nuevo: stockNuevo,
                movimiento_anulado_id: movimientoAnuladoId,
                ...datosAdicionales
            };
            const { error } = await supabase
                .from('movimientos')
                .insert({
                    usuario_id: usuarioId,
                    sucursal_id: sucursalId,
                    tipo_movimiento: tipoMovimiento,
                    datos: movimientoData,
                    estado: 'activo',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });
            if (error) throw error;
            return true;
        } catch (err) {
            console.error('Error al registrar movimiento:', err);
            throw err;
        }
    }, []);

    const registrarAuditoria = useCallback(async ({ usuarioId, movimientoId, movimientoOriginal, motivo, datosAnteriores, datosNuevos }) => {
        try {
            const { error } = await supabase
                .from('auditoria')
                .insert({
                    tabla_afectada: 'movimientos',
                    registro_id: movimientoId,
                    accion: 'anular',
                    datos_anteriores: datosAnteriores,
                    datos_nuevos: datosNuevos,
                    datos_completos: movimientoOriginal,
                    motivo,
                    usuario_id: usuarioId,
                    fecha_evento: new Date().toISOString(),
                    created_at: new Date().toISOString()
                });
            if (error) throw error;
            return true;
        } catch (err) {
            console.error('Error al registrar auditoría:', err);
            throw err;
        }
    }, []);

    const obtenerMovimientoPorId = useCallback(async (movimientoId) => {
        try {
            const { data, error } = await supabase.from('movimientos').select('*').eq('id', movimientoId).single();
            if (error) throw error;
            return data;
        } catch (err) {
            console.error('Error al obtener movimiento:', err);
            throw err;
        }
    }, []);

    const obtenerMovimientoParTraspaso = useCallback(async (movimiento) => {
        try {
            const datos = movimiento?.datos || {};
            const tipo = datos.tipo;
            if (movimiento.tipo_movimiento !== TIPO_MOVIMIENTO.TRASLADO_SUCURSAL) return null;

            const sucursalOrigenId = tipo === 'salida_traspaso' ? movimiento.sucursal_id : datos.sucursal_origen_id;
            const sucursalDestinoId = tipo === 'salida_traspaso' ? datos.sucursal_destino_id : movimiento.sucursal_id;
            if (!sucursalOrigenId || !sucursalDestinoId) return null;

            const fechaMovimiento = new Date(movimiento.created_at || movimiento.fecha || Date.now());
            const margen = 2 * 60 * 1000;
            const desde = new Date(fechaMovimiento.getTime() - margen).toISOString();
            const hasta = new Date(fechaMovimiento.getTime() + margen).toISOString();
            const sucursalParId = tipo === 'salida_traspaso' ? sucursalDestinoId : sucursalOrigenId;
            const productoId = datos.producto_id;

            let query = supabase
                .from('movimientos')
                .select('*')
                .eq('tipo_movimiento', TIPO_MOVIMIENTO.TRASLADO_SUCURSAL)
                .eq('sucursal_id', sucursalParId)
                .eq('estado', 'activo')
                .neq('id', movimiento.id)
                .gte('created_at', desde)
                .lte('created_at', hasta);
            if (productoId) query = query.eq('datos->>producto_id', productoId.toString());

            const { data, error } = await query.limit(5);
            if (error) throw error;
            if (!data?.length) return null;

            const tipoParEsperado = tipo === 'salida_traspaso' ? 'entrada_traspaso' : 'salida_traspaso';
            return data.find(m => {
                const d = m.datos || {};
                return d.tipo === tipoParEsperado && Number(d.cantidad) === Number(datos.cantidad);
            }) || null;
        } catch (err) {
            console.error('Error obteniendo movimiento par del traspaso:', err);
            return null;
        }
    }, []);

    const obtenerMovimientosActivos = useCallback(async (filtros = {}) => {
        try {
            let query = supabase
                .from('movimientos')
                .select(`*, usuarios:usuario_id (id, nombre), sucursales:sucursal_id (id, nombre)`)
                .eq('estado', 'activo')
                .order('created_at', { ascending: false });
            if (filtros.tipo_movimiento) query = query.eq('tipo_movimiento', filtros.tipo_movimiento);
            if (filtros.sucursal_id) query = query.eq('sucursal_id', filtros.sucursal_id);
            if (filtros.producto_id) query = query.eq('datos->>producto_id', filtros.producto_id.toString());
            if (filtros.limit) query = query.limit(filtros.limit);
            const { data, error } = await query;
            if (error) throw error;
            return { success: true, movimientos: data };
        } catch (err) {
            return { success: false, error: err.message, movimientos: [] };
        }
    }, []);

    return {
        registrarMovimiento,
        registrarAuditoria,
        obtenerMovimientoPorId,
        obtenerMovimientoParTraspaso,
        obtenerMovimientosActivos,
        TIPO_MOVIMIENTO
    };
};