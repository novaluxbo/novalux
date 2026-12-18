// src/app/dashboard/gestion-categorias/page.jsx
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { usePermisos } from '@/hooks/usePermisos';
import { useCategorias } from './hooks/useCategorias';
import Header from './components/Header';
import Tabla from './components/Tabla';
import ModalNuevaCategoria from './components/ModalNuevaCategoria';
import ModalEditarCategoria from './components/ModalEditarCategoria';

const containerVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.25, ease: 'easeOut', staggerChildren: 0.05 },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
};

const GestionCategorias = () => {
    const { puede, loading: permisosLoading } = usePermisos();
    const {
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
    } = useCategorias();

    const [mostrarModalNueva, setMostrarModalNueva] = useState(false);
    const [mostrarModalEditar, setMostrarModalEditar] = useState(false);

    const puedeLeer = puede('categorias.leer');
    const puedeCrear = puede('categorias.crear');
    const puedeEditar = puede('categorias.editar');
    const puedeEliminar = puede('categorias.eliminar');

    useEffect(() => {
        if (permisosLoading) return;
        if (!puedeLeer) return;
        obtenerCategorias();
    }, [permisosLoading, puedeLeer]);

    const handleCrearCategoria = async (categoriaData) => {
        try {
            await crearCategoria(categoriaData);
            setMostrarModalNueva(false);
            return { success: true };
        } catch (error) {
            console.error('Error al crear categoría:', error);
            return {
                success: false,
                errors: { general: error.message || 'Error al crear la categoría' },
            };
        }
    };

    const handleEditarCategoria = async (id, categoriaData) => {
        try {
            await actualizarCategoria(id, categoriaData);
            setMostrarModalEditar(false);
            limpiarSeleccion();
        } catch (error) {
            console.error('Error al editar categoría:', error);
        }
    };

    const handleEliminarCategoria = async (categoria) => {
        if (!puedeEliminar) return;
        const motivo = prompt(`Ingrese el motivo para desactivar "${categoria.nombre}":`);
        if (motivo && motivo.trim().length > 0) {
            try {
                await eliminarCategoria(categoria.id, motivo.trim());
            } catch (error) {
                console.error('Error al eliminar categoría:', error);
            }
        }
    };

    const handleReactivarCategoria = async (categoria) => {
        if (!puedeEliminar) return;
        if (!confirm(`¿Reactivar la categoría "${categoria.nombre}"?`)) return;
        try {
            await reactivarCategoria(categoria.id);
        } catch (error) {
            console.error('Error al reactivar categoría:', error);
        }
    };

    const abrirModalEditar = (categoria) => {
        if (!puedeEditar) return;
        seleccionarCategoria(categoria);
        setMostrarModalEditar(true);
    };

    if (permisosLoading) {
        return (
            <div className="min-h-screen p-4 flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
            </div>
        );
    }

    if (!puedeLeer) {
        return (
            <div className="min-h-screen p-8 flex items-center justify-center">
                <div className="bg-white rounded-xl shadow-md border border-red-200 p-8 max-w-md text-center">
                    <h2 className="text-lg font-bold text-red-800 mb-1">Acceso denegado</h2>
                    <p className="text-sm text-red-600">
                        No tenés permiso para ver las categorías.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="min-h-screen p-1 space-y-1 text-gray-800"
        >
            <motion.div variants={itemVariants}>
                <Header
                    onNuevaCategoria={() => setMostrarModalNueva(true)}
                    totalCategorias={categorias.length}
                    puedeCrear={puedeCrear}
                />
            </motion.div>

            {error && (
                <motion.div
                    variants={itemVariants}
                    className="bg-rose-100 border border-rose-400 text-rose-700 px-3 py-2 rounded text-sm"
                >
                    {error}
                </motion.div>
            )}

            <motion.div variants={itemVariants}>
                <Tabla
                    categorias={categorias}
                    loading={loading}
                    onEditar={abrirModalEditar}
                    onEliminar={handleEliminarCategoria}
                    onReactivar={handleReactivarCategoria}
                    puedeEditar={puedeEditar}
                    puedeEliminar={puedeEliminar}
                />
            </motion.div>

            <ModalNuevaCategoria
                isOpen={mostrarModalNueva}
                onClose={() => setMostrarModalNueva(false)}
                onGuardar={handleCrearCategoria}
                loading={loading}
            />

            <ModalEditarCategoria
                isOpen={mostrarModalEditar}
                onClose={() => {
                    setMostrarModalEditar(false);
                    limpiarSeleccion();
                }}
                categoria={categoriaSeleccionada}
                onGuardar={handleEditarCategoria}
                loading={loading}
            />
        </motion.div>
    );
};

export default GestionCategorias;