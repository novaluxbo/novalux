// src/app/dashboard/gestion-categorias/hooks/useCategorias.js
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient()

// Enriquece una categoría con sus conteos de productos
const enriquecerCategoria = async (data) => {
    const [{ count: totalProductos }, { count: productosActivos }] = await Promise.all([
        supabase
            .from('productos')
            .select('*', { count: 'exact', head: true })
            .eq('categoria_id', data.id),
        supabase
            .from('productos')
            .select('*', { count: 'exact', head: true })
            .eq('categoria_id', data.id)
            .eq('activo', true),
    ]);

    return {
        ...data,
        total_productos: totalProductos || 0,
        productos_activos: productosActivos || 0,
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
            const { data, error: supabaseError } = await supabase
                .from('categorias')
                .select('*')
                .order('nombre');

            if (supabaseError) throw supabaseError;

            const categoriasEnriquecidas = await Promise.all(
                data.map(enriquecerCategoria)
            );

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

            const enriquecida = await enriquecerCategoria(data);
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

            const enriquecida = await enriquecerCategoria(data);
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