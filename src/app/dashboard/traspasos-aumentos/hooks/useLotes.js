// src/app/dashboard/traspasos-aumentos/hooks/useLotes.js
import { useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export const useLotes = () => {
    // Genera código {codigoProducto}-{YYYYMMDD}-{secuencial}
    const generarCodigoLote = useCallback(async (productoId, codigoProducto, fechaVencimiento) => {
        const fechaCompacta = fechaVencimiento.replace(/-/g, '');
        const base = `${codigoProducto}-${fechaCompacta}`;
        const { data, error } = await supabase
            .from('productos_lotes')
            .select('codigo_lote')
            .eq('producto_id', productoId)
            .ilike('codigo_lote', `${base}-%`);
        if (error) throw error;
        const existentes = (data || []).length;
        const secuencial = String(existentes + 1).padStart(2, '0');
        return `${base}-${secuencial}`;
    }, []);

    // Busca o crea lote por (producto_id, codigo_lote)
    const buscarOCrearLote = useCallback(async ({ productoId, codigoLote, fechaVencimiento, costo = null }) => {
        const codigo = String(codigoLote || '').trim().toUpperCase();
        if (!codigo) throw new Error('El código de lote es obligatorio');
        if (!fechaVencimiento) throw new Error('La fecha de vencimiento es obligatoria');

        const { data: existente, error: errBusqueda } = await supabase
            .from('productos_lotes')
            .select('id, codigo_lote, fecha_vencimiento')
            .eq('producto_id', productoId)
            .eq('codigo_lote', codigo)
            .maybeSingle();
        if (errBusqueda && errBusqueda.code !== 'PGRST116') throw errBusqueda;

        if (existente) {
            if (existente.fecha_vencimiento !== fechaVencimiento) {
                const { error: errUpdate } = await supabase
                    .from('productos_lotes')
                    .update({ fecha_vencimiento: fechaVencimiento, updated_at: new Date().toISOString() })
                    .eq('id', existente.id);
                if (errUpdate) throw errUpdate;
            }
            return { id: existente.id, codigo_lote: codigo, creado: false };
        }

        const { data: nuevo, error: errInsert } = await supabase
            .from('productos_lotes')
            .insert({ producto_id: productoId, codigo_lote: codigo, fecha_vencimiento: fechaVencimiento, costo, activo: true })
            .select('id')
            .single();
        if (errInsert) throw errInsert;
        return { id: nuevo.id, codigo_lote: codigo, creado: true };
    }, []);

    return { generarCodigoLote, buscarOCrearLote };
};