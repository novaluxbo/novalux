// src/app/dashboard/cartera-productos/hooks/useLotesProducto.js
import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export function useLotesProducto() {
    const [lotes, setLotes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const cargarLotes = useCallback(async ({ productoId, sucursalId }) => {
        if (!productoId || !sucursalId) {
            setLotes([]);
            return { success: false, error: 'Faltan parámetros' };
        }
        setLoading(true);
        setError(null);
        try {
            const { data: lotesData, error: errLotes } = await supabase
                .from('productos_lotes')
                .select('id, codigo_lote, fecha_vencimiento, costo, activo, created_at')
                .eq('producto_id', productoId)
                .order('fecha_vencimiento', { ascending: true });
            if (errLotes) throw errLotes;

            const { data: stockData, error: errStock } = await supabase
                .from('productos_stock')
                .select('lote_id, stock_actual, stock_inicial, stock_minimo, activo')
                .eq('producto_id', productoId)
                .eq('sucursal_id', sucursalId);
            if (errStock) throw errStock;

            const stockPorLote = new Map();
            (stockData || []).forEach(s => stockPorLote.set(s.lote_id, s));

            const lotesFormateados = (lotesData || []).map(l => {
                const st = stockPorLote.get(l.id);
                return {
                    id: l.id,
                    codigo_lote: l.codigo_lote,
                    fecha_vencimiento: l.fecha_vencimiento,
                    costo: l.costo,
                    activo: l.activo,
                    created_at: l.created_at,
                    stock_actual: st?.stock_actual ?? 0,
                    stock_inicial: st?.stock_inicial ?? 0,
                    stock_minimo: st?.stock_minimo ?? 0,
                    stock_activo: st?.activo ?? true,
                };
            });

            setLotes(lotesFormateados);
            return { success: true, lotes: lotesFormateados };
        } catch (err) {
            console.error('Error cargando lotes:', err);
            setError(err.message || 'Error al cargar lotes');
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, []);

    return { lotes, loading, error, cargarLotes };
}