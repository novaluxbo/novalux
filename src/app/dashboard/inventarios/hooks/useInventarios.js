// src/app/dashboard/inventarios/hooks/useInventarios.js
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

const supabase = createClient();

const extraerMensajeError = (err) => {
    if (!err) return 'Error desconocido';
    if (typeof err === 'string') return err;
    if (err instanceof Error) return err.message;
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
    const [deshaciendo, setDeshaciendo] = useState(false);   // 👈 NUEVO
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
                console.error('[useInventarios] RPC error:', {
                    message: rpcErr.message, details: rpcErr.details,
                    hint: rpcErr.hint, code: rpcErr.code, raw: rpcErr,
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
                p_anio: a, p_mes: m,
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

    // 👇 NUEVO: deshacer backup (borra snapshots + inventarios_mensuales)
    const deshacerBackup = useCallback(async ({ anio: a, mes: m }) => {
        if (!puedeCerrar) return { success: false, error: 'Sin permiso' };
        setDeshaciendo(true);
        try {
            // 1) Borrar snapshots primero (por la FK)
            const { error: errSnap } = await supabase
                .from('inventarios_snapshots')
                .delete()
                .eq('anio', a)
                .eq('mes', m)
                .eq('sucursal_id', sucursalId);
            if (errSnap) throw errSnap;

            // 2) Borrar inventarios_mensuales
            const { error: errInv } = await supabase
                .from('inventarios_mensuales')
                .delete()
                .eq('anio', a)
                .eq('mes', m)
                .eq('sucursal_id', sucursalId);
            if (errInv) throw errInv;

            toast.success(`Backup del mes ${m}/${a} eliminado. Mes reabierto.`);

            if (a === anio && m === mes) await cargar();
            return { success: true };
        } catch (err) {
            console.error('[useInventarios] Error deshacer backup:', err);
            toast.error('Error al deshacer backup');
            return { success: false, error: extraerMensajeError(err) };
        } finally {
            setDeshaciendo(false);
        }
    }, [puedeCerrar, sucursalId, anio, mes, cargar]);

    const actualizarObservacion = useCallback(async (productoId, texto) => {
        setProductos(prev => prev.map(p =>
            p.producto_id === productoId ? { ...p, observaciones: texto } : p
        ));

        try {
            // 1. Intentar UPDATE del original (backup_origen_id IS NULL)
            const { data: updated, error: upErr } = await supabase
                .from('inventarios_mensuales')
                .update({ observaciones: texto, updated_at: new Date().toISOString() })
                .eq('producto_id', productoId)
                .eq('sucursal_id', sucursalId)
                .eq('anio', anio)
                .eq('mes', mes)
                .is('backup_origen_id', null)
                .select('id');

            if (upErr) {
                console.error('Error guardando observación (update):', upErr?.message || upErr);
                toast.error(upErr?.message || 'No se pudo guardar la observación');
                return;
            }

            // 2. Si no se actualizó nada, INSERT
            if (!updated || updated.length === 0) {
                const { error: insErr } = await supabase
                    .from('inventarios_mensuales')
                    .insert({
                        producto_id: productoId,
                        sucursal_id: sucursalId,
                        anio, mes,
                        observaciones: texto,
                        updated_at: new Date().toISOString(),
                    });

                if (insErr) {
                    console.error('Error guardando observación (insert):', insErr?.message || insErr);
                    toast.error(insErr?.message || 'No se pudo guardar la observación');
                    return;
                }
            }
        } catch (err) {
            console.error('Error guardando observación (catch):', err?.message || err);
            toast.error('No se pudo guardar la observación');
        }
    }, [sucursalId, anio, mes]);

    return {
        productos,
        fechas,
        loading,
        cerrando,
        deshaciendo,        // 👈 NUEVO
        error,
        hacerBackup,
        deshacerBackup,     // 👈 NUEVO
        recargar: cargar,
        actualizarObservacion,
    };
}