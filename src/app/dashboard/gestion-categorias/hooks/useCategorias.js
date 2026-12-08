// src/app/dashboard/gestion-categorias/hooks/useCategorias.js
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient()

// Trae los conteos de productos por categoría en UNA sola consulta.
// Devuelve un mapa: { [categoria_id]: { total, activos } }
const fetchConteosPorCategoria = async () => {
    const { data, error } = await supabase
        .from('productos')
        .select('categoria_id, activo');

    if (error) throw error;

    const mapa = {};
    for (const p of data || []) {
        const id = p.categoria_id;
        if (id == null) continue;
        if (!mapa[id]) mapa[id] = { total: 0, activos: 0 };
        mapa[id].total++;
        if (p.activo) mapa[id].activos++;
    }
    return mapa;
};

// Aplica el mapa de conteos a una fila de categoría
const aplicarConteos = (categoria, mapa) => {
    const c = mapa[categoria.id] || { total: 0, activos: 0 };
    return {
        ...categoria,
        total_productos: c.total,
        productos_activos: c.activos,
    };
};

export const useCategorias = () => {
    const [categorias, setCategorias] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);

    const obtenerCategorias = async () => {
        setLoading(true);
        setError(null);
        try {
            // Una sola consulta para categorías + una sola para conteos
            const [{ data, error: supabaseError }, conteos] = await Promise.all([
                supabase.from('categorias').select('*').order('nombre'),
                fetchConteosPorCategoria(),
            ]);

            if (supabaseError) throw supabaseError;

            const categoriasEnriquecidas = (data || []).map(cat => aplicarConteos(cat, conteos));

            setCategorias(categoriasEnriquecidas);
            return categoriasEnriquecidas;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const crearCategoria = async (categoriaData) => {
        setLoading(true);
        setError(null);
        try {
            const { data, error: supabaseError } = await supabase
                .from('categorias')
                .insert([{
                    ...categoriaData,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                }])
                .select('*')
                .single();

            if (supabaseError) throw supabaseError;

            // Categoría nueva: todavía no tiene productos
            const nueva = {
                ...data,
                total_productos: 0,
                productos_activos: 0,
            };

            setCategorias(prev => [...prev, nueva]);
            return nueva;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const actualizarCategoria = async (id, categoriaData) => {
        setLoading(true);
        setError(null);
        try {
            const { data, error: supabaseError } = await supabase
                .from('categorias')
                .update({
                    ...categoriaData,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', id)
                .select('*')
                .single();

            if (supabaseError) throw supabaseError;

            // Recalcula solo los conteos de esta categoría (1 consulta)
            const { data: productos, error: prodError } = await supabase
                .from('productos')
                .select('activo')
                .eq('categoria_id', id);

            if (prodError) throw prodError;

            const total = productos?.length || 0;
            const activos = (productos || []).filter(p => p.activo).length;

            const enriquecida = { ...data, total_productos: total, productos_activos: activos };

            setCategorias(prev => prev.map(cat => cat.id === id ? enriquecida : cat));
            return enriquecida;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const eliminarCategoria = async (id, motivo) => {
        setLoading(true);
        setError(null);
        try {
            const { error: supabaseError } = await supabase
                .from('categorias')
                .update({ activo: false, updated_at: new Date().toISOString() })
                .eq('id', id);

            if (supabaseError) throw supabaseError;

            await supabase.from('auditoria').insert([{
                tabla_afectada: 'categorias',
                registro_id: id,
                accion: 'eliminar',
                motivo,
                datos_completos: { motivo },
                fecha_evento: new Date().toISOString(),
                created_at: new Date().toISOString(),
            }]);

            setCategorias(prev => prev.map(cat =>
                cat.id === id ? { ...cat, activo: false } : cat
            ));
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const reactivarCategoria = async (id) => {
        setLoading(true);
        setError(null);
        try {
            const { data, error: supabaseError } = await supabase
                .from('categorias')
                .update({ activo: true, updated_at: new Date().toISOString() })
                .eq('id', id)
                .select('*')
                .single();

            if (supabaseError) throw supabaseError;

            // Recalcula solo los conteos de esta categoría (1 consulta)
            const { data: productos, error: prodError } = await supabase
                .from('productos')
                .select('activo')
                .eq('categoria_id', id);

            if (prodError) throw prodError;

            const total = productos?.length || 0;
            const activos = (productos || []).filter(p => p.activo).length;

            const enriquecida = { ...data, total_productos: total, productos_activos: activos };

            setCategorias(prev => prev.map(cat => cat.id === id ? enriquecida : cat));
            return enriquecida;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const seleccionarCategoria = (categoria) => setCategoriaSeleccionada(categoria);
    const limpiarSeleccion = () => setCategoriaSeleccionada(null);

    return {
        categorias,
        loading,
        error,
        categoriaSeleccionada,
        obtenerCategorias,
        crearCategoria,
        actualizarCategoria,
        eliminarCategoria,
        reactivarCategoria,
        seleccionarCategoria,
        limpiarSeleccion,
    };
};