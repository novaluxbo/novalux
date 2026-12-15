// src/app/dashboard/ventas/hooks/useVentaAnular.js
import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { usePermisos } from '@/hooks/usePermisos';

const supabase = createClient()

export function useVentaAnular({ currentUser } = {}) {
    const [anulando, setAnulando] = useState(null);
    const [error, setError] = useState(null);
    const { puede } = usePermisos()

    const anularVenta = useCallback(async (ventaId, motivo) => {
        if (!ventaId) throw new Error('ID de venta requerido');
        if (!motivo?.trim()) throw new Error('Debés indicar un motivo de anulación');

        if (!puede('ventas.anular')) {
            setError('No tenés permiso para anular ventas');
            return { success: false, error: 'Sin permiso para anular ventas' };
        }

        setAnulando(ventaId);
        setError(null);

        try {
            // 1) Traer la venta con su detalle de stock
            const { data: venta, error: fetchErr } = await supabase
                .from('ventas')
                .select('id, producto_id, cantidad, sucursal_id, estado, datos_stock')
                .eq('id', ventaId)
                .single();

            if (fetchErr) throw fetchErr;
            if (!venta) throw new Error('Venta no encontrada');
            if (venta.estado === 'anulada') {
                return { success: false, error: 'La venta ya está anulada' };
            }

            // 2) Anular la venta
            const { error: err } = await supabase
                .from('ventas')
                .update({
                    estado: 'anulada',
                    motivo_anulacion: motivo.trim(),
                    fecha_anulacion: new Date().toISOString(),
                    usuario_anulacion: currentUser?.id ?? null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', ventaId);

            if (err) throw err;

            // 3) Devolver stock con detalle (FEFO correcto)
            const { error: rpcErr } = await supabase.rpc('devolver_stock_fefo', {
                p_producto_id: venta.producto_id,
                p_sucursal_id: venta.sucursal_id,
                p_cantidad: venta.cantidad,
                p_detalle: venta.datos_stock,   // 👈 clave: si existe, devuelve a los lotes correctos
            });

            if (rpcErr) {
                // La venta ya se anuló pero el stock no se devolvió.
                console.error('Error devolviendo stock:', rpcErr);
                return {
                    success: true,
                    warning: 'Venta anulada, pero hubo un error al devolver stock. Revisá manualmente.',
                };
            }

            return { success: true };
        } catch (err) {
            setError(err.message || 'Error al anular la venta');
            return { success: false, error: err.message };
        } finally {
            setAnulando(null);
        }
    }, [currentUser?.id, puede]);

    return { anularVenta, anulando, error };
}