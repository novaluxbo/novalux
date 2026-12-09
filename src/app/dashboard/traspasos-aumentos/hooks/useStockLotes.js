// src/app/dashboard/traspasos-aumentos/hooks/useStockLotes.js
import { useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export const useStockLotes = () => {
    // Stock total de un producto en una sucursal (suma de lotes activos)
    const getStockActual = useCallback(async (productoId, sucursalId) => {
        try {
            const { data, error } = await supabase
                .from('productos_stock')
                .select('stock_actual')
                .eq('producto_id', productoId)
                .eq('sucursal_id', sucursalId)
                .eq('activo', true);
            if (error) throw error;
            return (data || []).reduce((sum, r) => sum + (r.stock_actual || 0), 0);
        } catch (err) {
            console.error('Error al obtener stock actual:', err);
            return 0;
        }
    }, []);

    // Stock de un lote en una sucursal
    const getStockLote = useCallback(async (loteId, sucursalId) => {
        try {
            const { data, error } = await supabase
                .from('productos_stock')
                .select('stock_actual')
                .eq('lote_id', loteId)
                .eq('sucursal_id', sucursalId)
                .maybeSingle();
            if (error && error.code !== 'PGRST116') throw error;
            return data?.stock_actual || 0;
        } catch (err) {
            console.error('Error al obtener stock del lote:', err);
            return 0;
        }
    }, []);

    // Lotes de un producto con stock > 0 en una sucursal
    const obtenerLotesProducto = useCallback(async (productoId, sucursalId) => {
        try {
            const { data, error } = await supabase
                .from('productos_lotes')
                .select(`
                    id, codigo_lote, fecha_vencimiento, activo,
                    stock:productos_stock!inner (stock_actual, sucursal_id)
                `)
                .eq('producto_id', productoId)
                .eq('activo', true)
                .eq('stock.sucursal_id', sucursalId)
                .gt('stock.stock_actual', 0)
                .order('fecha_vencimiento', { ascending: true });
            if (error) throw error;
            return (data || []).map(l => ({
                id: l.id,
                codigo_lote: l.codigo_lote,
                fecha_vencimiento: l.fecha_vencimiento,
                stock_actual: l.stock?.[0]?.stock_actual ?? 0,
            }));
        } catch (err) {
            console.error('Error al obtener lotes del producto:', err);
            return [];
        }
    }, []);

    // Upsert de stock por lote + sucursal
    const actualizarStockLote = useCallback(async ({ loteId, sucursalId, productoId, nuevoStock }) => {
        const { data: existente, error: errBusqueda } = await supabase
            .from('productos_stock')
            .select('id')
            .eq('lote_id', loteId)
            .eq('sucursal_id', sucursalId)
            .maybeSingle();
        if (errBusqueda && errBusqueda.code !== 'PGRST116') throw errBusqueda;

        if (existente) {
            const { error: errUpdate } = await supabase
                .from('productos_stock')
                .update({ stock_actual: nuevoStock, updated_at: new Date().toISOString() })
                .eq('id', existente.id);
            if (errUpdate) throw errUpdate;
        } else {
            const { error: errInsert } = await supabase
                .from('productos_stock')
                .insert({
                    producto_id: productoId,
                    lote_id: loteId,
                    sucursal_id: sucursalId,
                    stock_actual: nuevoStock,
                    stock_inicial: nuevoStock,
                    stock_minimo: 0,
                    activo: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });
            if (errInsert) throw errInsert;
        }
        return true;
    }, []);

    return { getStockActual, getStockLote, obtenerLotesProducto, actualizarStockLote };
};