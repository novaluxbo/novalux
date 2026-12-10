// src/app/dashboard/inventarios/hooks/useInventarios.js
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

const supabase = createClient();

// Extrae un mensaje legible de un error de Supabase o de red
const extraerMensajeError = (err) => {
    if (!err) return 'Error desconocido';
    if (typeof err === 'string') return err;
    if (err instanceof Error) return err.message;
    // Error de Supabase: { message, details, hint, code }
    const partes = [err.message, err.details, err.hint].filter(Boolean);
    if (partes.length > 0) return partes.join(' · ');
    if (err.code) return `Error ${err.code}`;
    try {
        const s = JSON.stringify(err);
        if (s && s !== '{}') return s;
    } catch { /* ignore */ }
    return 'Error desconocido';
};

export function useInventarios({ anio, mes, sucursalId, usuarioId, puedeCerrar }) {
    const [productos, setProductos] = useState([]);
    const [fechas, setFechas] = useState([]);
    const [loading, setLoading] = useState(!!sucursalId);
    const [cerrando, setCerrando] = useState(false);
    const [error, setError] = useState(null);

    const cargar = useCallback(async () => {
        if (!sucursalId) {
            setProductos([]);
            setFechas([]);
            setLoading(false);
            setError(null);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const { data, error: rpcErr } = await supabase.rpc('obtener_inventario_mes', {
                p_anio: anio,
                p_mes: mes,
                p_sucursal_id: sucursalId,
            });

            if (rpcErr) {
                // Log completo para diagnóstico
                console.error('[useInventarios] RPC error:', {
                    message: rpcErr.message,
                    details: rpcErr.details,
                    hint: rpcErr.hint,
                    code: rpcErr.code,
                    raw: rpcErr,
                });
                throw new Error(extraerMensajeError(rpcErr));
            }

            let parsed = data;
            if (typeof data === 'string') {
                try { parsed = JSON.parse(data); } catch (e) {
                    throw new Error('La respuesta de la RPC no es JSON válido');
                }
            }

            setProductos(parsed?.productos || []);
            setFechas(parsed?.fechas || []);
        } catch (err) {
            const mensaje = extraerMensajeError(err);
            console.error('[useInventarios] Error:', mensaje, err);
            setError(mensaje);
            toast.error('Error al cargar inventario');
        } finally {
            setLoading(false);
        }
    }, [anio, mes, sucursalId]);

    useEffect(() => { cargar(); }, [cargar]);

    const hacerBackup = useCallback(async ({ anio: a, mes: m }) => {
        if (!puedeCerrar) return { success: false, error: 'Sin permiso' };
        setCerrando(true);
        try {
            const { data, error: rpcErr } = await supabase.rpc('cerrar_mes_inventario', {
                p_anio: a,
                p_mes: m,
                p_sucursal_id: sucursalId,
                p_usuario_id: usuarioId,
            });
            if (rpcErr) throw new Error(extraerMensajeError(rpcErr));

            const filas = Array.isArray(data) ? data : (data || []);
            const errores = filas.filter(r => r.mensaje && String(r.mensaje).startsWith('ERROR'));

            if (errores.length > 0) {
                console.error('[backup] Errores:', errores);
                toast.error(`${errores.length} producto(s) fallaron. Revisá consola.`);
            } else {
                toast.success(`Backup del mes ${m}/${a} guardado`);
            }

            if (a === anio && m === mes) await cargar();
            return { success: errores.length === 0, errores };
        } catch (err) {
            console.error('[useInventarios] Error backup:', err);
            toast.error('Error al guardar backup');
            return { success: false, error: extraerMensajeError(err) };
        } finally {
            setCerrando(false);
        }
    }, [puedeCerrar, sucursalId, usuarioId, anio, mes, cargar]);

    const actualizarObservacion = useCallback(async (productoId, texto) => {
        setProductos(prev => prev.map(p =>
            p.producto_id === productoId ? { ...p, observaciones: texto } : p
        ));

        const { error: upErr } = await supabase
            .from('inventarios_mensuales')
            .upsert({
                producto_id: productoId,
                sucursal_id: sucursalId,
                anio, mes,
                observaciones: texto,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'producto_id,sucursal_id,anio,mes' });

        if (upErr) {
            console.error('Error guardando observación:', upErr);
            toast.error('No se pudo guardar la observación');
        }
    }, [sucursalId, anio, mes]);

    return {
        productos,
        fechas,
        loading,
        cerrando,
        error,
        hacerBackup,
        recargar: cargar,
        actualizarObservacion,
    };
}