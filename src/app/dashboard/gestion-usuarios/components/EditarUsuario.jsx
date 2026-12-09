// src/app/dashboard/gestion-usuarios/components/EditarUsuario.jsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRoles } from '@/hooks/data/useRoles';
import { useSucursal } from '@/contexts/SucursalContext';
import { CLAVE_MIN } from '@/lib/usuariosApi';
import { motion, AnimatePresence } from 'framer-motion';
import {
    XMarkIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    UserCircleIcon,
    KeyIcon,
    ShieldCheckIcon,
    BuildingOfficeIcon,
    PowerIcon
} from '@heroicons/react/24/outline';

export default function EditarUsuario({
    usuario,
    onCancelar,
    onUsuarioActualizado,
    actualizarUsuario
}) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const { roles, error: rolesError } = useRoles();
    const { sucursales: todasSucursales } = useSucursal();

    const [formData, setFormData] = useState({
        nombre: '',
        email: '',
        clave: '',
        confirmarClave: '',
        rol_id: '',
        sucursal_id: '',
        activo: true
    });

    // Cargar el formulario con los datos del usuario (sin consultas: roles y sucursales ya están en memoria)
    useEffect(() => {
        if (!usuario) return;
        setFormData({
            nombre: usuario.nombre || '',
            email: usuario.email || '',
            clave: '',
            confirmarClave: '',
            rol_id: usuario.rol_id?.toString() || '',
            sucursal_id: usuario.sucursal_id?.toString() || '',
            activo: usuario.activo !== undefined ? usuario.activo : true,
        });
    }, [usuario]);

    // Sucursales activas (más la actual del usuario, aunque esté inactiva)
    const sucursales = useMemo(
        () => todasSucursales.filter((s) => s.activo || s.id === usuario?.sucursal_id),
        [todasSucursales, usuario?.sucursal_id]
    );

    // ✅ Helper: nombre del rol seleccionado (normalizado a minúsculas)
    const nombreRolSeleccionado = useMemo(() => {
        const rol = roles.find(r => r.id === parseInt(formData.rol_id));
        return rol?.nombre?.toLowerCase() || '';
    }, [roles, formData.rol_id]);

    const esAdmin = nombreRolSeleccionado === 'admin';

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        if (formData.clave && formData.clave !== formData.confirmarClave) {
            setError('Las contraseñas no coinciden');
            setLoading(false);
            return;
        }
        if (formData.clave && formData.clave.length < CLAVE_MIN) {
            setError(`La contraseña debe tener al menos ${CLAVE_MIN} caracteres`);
            setLoading(false);
            return;
        }
        if (!formData.rol_id) {
            setError('Debe seleccionar un rol');
            setLoading(false);
            return;
        }
        if (!esAdmin && !formData.sucursal_id) {
            setError('Debe seleccionar una sucursal');
            setLoading(false);
            return;
        }

        try {
            const updates = {
                nombre: formData.nombre.trim(),
                email: formData.email.trim(),   // ← NUEVO
                rol_id: parseInt(formData.rol_id),
                activo: formData.activo,
                sucursal_id: esAdmin ? null : parseInt(formData.sucursal_id),
            };

            if (formData.clave) {
                updates.clave = formData.clave;
            }

            const result = await actualizarUsuario(usuario.id, updates);

            if (result.success) {
                setSuccess('Usuario actualizado correctamente');
                setTimeout(() => onUsuarioActualizado(), 1500);
            } else {
                throw new Error(result.error || 'Error al actualizar usuario');
            }
        } catch (err) {
            console.error('Error actualizando usuario:', err);
            setError(err.message || 'Error al actualizar usuario');
        } finally {
            setLoading(false);
        }
    };

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
        exit: { opacity: 0, y: -20, transition: { duration: 0.2 } }
    };

    const cardVariants = {
        hidden: { opacity: 0, scale: 0.95 },
        visible: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: "easeOut" } }
    };

    const inputFocusVariants = {
        focus: { scale: 1.02, transition: { duration: 0.2 } }
    };

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key="editar-usuario"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="min-h-screen bg-gradient-to-br from-emerald-50 to-gray-100 p-4 md:p-6"
            >
                <div className="max-w-4xl mx-auto">
                    {/* Header */}
                    <motion.div
                        variants={cardVariants}
                        className="bg-emerald-900 rounded-2xl shadow-xl border border-emerald-800 border-l-4 border-l-amber-400 p-6 mb-6"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <motion.div
                                    whileHover={{ rotate: 360 }}
                                    transition={{ duration: 0.5 }}
                                    className="p-3 bg-amber-400 rounded-xl"
                                >
                                    <UserCircleIcon className="h-8 w-8 text-emerald-950" />
                                </motion.div>
                                <div>
                                    <motion.h1
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="text-2xl font-bold text-emerald-50"
                                    >
                                        Editar Usuario
                                    </motion.h1>
                                    <p className="text-emerald-200 mt-1">
                                        Modifique los datos del usuario
                                    </p>
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.1, rotate: 90 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={onCancelar}
                                className="p-2 hover:bg-emerald-800 rounded-full transition-colors"
                            >
                                <XMarkIcon className="h-6 w-6 text-emerald-200" />
                            </motion.button>
                        </div>
                    </motion.div>

                    {/* Alertas */}
                    <AnimatePresence>
                        {(error || rolesError) && (
                            <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="mb-6"
                            >
                                <div className="p-4 bg-gradient-to-r from-red-50 to-red-100 border border-red-200 rounded-xl shadow-sm">
                                    <div className="flex items-center">
                                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
                                        <p className="text-red-700 text-sm font-medium">{error || rolesError}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                        {success && (
                            <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="mb-6"
                            >
                                <div className="p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl shadow-sm">
                                    <div className="flex items-center">
                                        <CheckCircleIcon className="h-5 w-5 text-emerald-500 mr-2" />
                                        <p className="text-emerald-700 text-sm font-medium">{success}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Formulario */}
                    <motion.div
                        variants={cardVariants}
                        className="bg-white rounded-2xl shadow-xl border border-emerald-200 p-6"
                    >
                        <form onSubmit={handleSubmit} className="space-y-8">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Credenciales */}
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                            <UserCircleIcon className="h-4 w-4 mr-2 text-emerald-500" />
                                            Nombre de Usuario *
                                        </label>
                                        <motion.input
                                            whileFocus="focus"
                                            variants={inputFocusVariants}
                                            type="text"
                                            name="nombre"
                                            value={formData.nombre}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 placeholder:text-gray-500"
                                            placeholder="Ingrese el nombre de usuario"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                            <UserCircleIcon className="h-4 w-4 mr-2 text-emerald-500" />
                                            Correo de acceso *
                                        </label>
                                        <motion.input
                                            whileFocus="focus"
                                            variants={inputFocusVariants}
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 placeholder:text-gray-500"
                                            placeholder="usuario@novalux.com"
                                        />
                                        {!usuario?.auth_id && (
                                            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                                                Este usuario aún no tiene acceso al sistema. Asígnele una contraseña para activarlo.
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-4 bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                                        <div className="flex items-center mb-3">
                                            <KeyIcon className="h-4 w-4 mr-2 text-emerald-500" />
                                            <span className="text-sm font-semibold text-gray-700">
                                                Cambiar Contraseña (Opcional)
                                            </span>
                                        </div>
                                        <div>
                                            <label className="block text-sm text-gray-600 mb-2">
                                                Nueva Contraseña
                                            </label>
                                            <motion.input
                                                whileFocus="focus"
                                                variants={inputFocusVariants}
                                                type="password"
                                                name="clave"
                                                value={formData.clave}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 placeholder:text-gray-500"
                                                placeholder="Dejar en blanco para no cambiar"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm text-gray-600 mb-2">
                                                Confirmar Contraseña
                                            </label>
                                            <motion.input
                                                whileFocus="focus"
                                                variants={inputFocusVariants}
                                                type="password"
                                                name="confirmarClave"
                                                value={formData.confirmarClave}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 placeholder:text-gray-500"
                                                placeholder="Repita la contraseña"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Permisos */}
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                            <ShieldCheckIcon className="h-4 w-4 mr-2 text-emerald-500" />
                                            Rol *
                                        </label>
                                        <select
                                            name="rol_id"
                                            value={formData.rol_id}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 appearance-none"
                                        >
                                            <option value="" className="text-gray-500">Seleccione un rol</option>
                                            {roles.map((rol) => (
                                                <option key={rol.id} value={rol.id} className="text-gray-900">
                                                    {rol.nombre}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* ✅ Sucursal solo si NO es admin */}
                                    {formData.rol_id && !esAdmin && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                                <BuildingOfficeIcon className="h-4 w-4 mr-2 text-emerald-500" />
                                                Sucursal *
                                            </label>
                                            <select
                                                name="sucursal_id"
                                                value={formData.sucursal_id}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-900 transition-all duration-200 appearance-none"
                                            >
                                                <option value="" className="text-gray-500">Seleccione una sucursal</option>
                                                {sucursales.map((sucursal) => (
                                                    <option key={sucursal.id} value={sucursal.id} className="text-gray-900">
                                                        {sucursal.nombre}
                                                    </option>
                                                ))}
                                            </select>
                                        </motion.div>
                                    )}
                                </div>
                            </div>

                            {/* Estado */}
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-xl border border-emerald-200"
                            >
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        id="activo"
                                        name="activo"
                                        checked={formData.activo}
                                        onChange={handleChange}
                                        className="sr-only"
                                    />
                                    <label
                                        htmlFor="activo"
                                        className={`flex items-center cursor-pointer ${formData.activo ? 'text-emerald-600' : 'text-gray-400'}`}
                                    >
                                        <div className={`w-12 h-6 rounded-full p-1 mr-3 transition-all duration-200 ${formData.activo ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                                            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${formData.activo ? 'translate-x-6' : 'translate-x-0'}`} />
                                        </div>
                                        <div className="flex items-center">
                                            <PowerIcon className="h-4 w-4 mr-2" />
                                            <span className="text-sm font-medium">Usuario activo</span>
                                        </div>
                                    </label>
                                </div>
                            </motion.div>

                            {/* Botones */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="flex justify-end space-x-4 pt-8 border-t border-gray-200"
                            >
                                <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.05, x: -5 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={onCancelar}
                                    className="px-6 py-3 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium cursor-pointer"
                                >
                                    Cancelar
                                </motion.button>
                                <motion.button
                                    type="submit"
                                    disabled={loading}
                                    whileHover={!loading ? { scale: 1.05 } : {}}
                                    whileTap={!loading ? { scale: 0.95 } : {}}
                                    className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-emerald-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-semibold shadow-md hover:shadow-lg cursor-pointer"
                                >
                                    {loading ? (
                                        <div className="flex items-center justify-center">
                                            <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                className="w-5 h-5 border-2 border-emerald-950 border-t-transparent rounded-full mr-2"
                                            />
                                            Actualizando...
                                        </div>
                                    ) : (
                                        'Actualizar Usuario'
                                    )}
                                </motion.button>
                            </motion.div>
                        </form>
                    </motion.div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}