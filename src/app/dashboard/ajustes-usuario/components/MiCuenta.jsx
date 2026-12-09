// src/app/dashboard/ajustes-usuario/components/MiCuenta.jsx
'use client';

import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useSucursal } from '@/contexts/SucursalContext';
import {
    UserCircleIcon,
    EnvelopeIcon,
    ShieldCheckIcon,
    BuildingOffice2Icon,
    InformationCircleIcon,
} from '@heroicons/react/24/outline';

export default function MiCuenta() {
    const { user, loading: authLoading } = useAuth();
    const { sucursalSeleccionada, loading: sucursalLoading } = useSucursal();

    const loading = authLoading || sucursalLoading;

    if (loading) {
        return (
            <div className="bg-white rounded-2xl shadow-xl border border-emerald-200 p-6 md:p-8">
                <div className="flex items-center gap-2 text-emerald-700">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600"></div>
                    <span>Cargando...</span>
                </div>
            </div>
        );
    }

    if (!user) return null;

    const esAdmin = user?.roles?.nombre?.toLowerCase() === 'admin';

    const filas = [
        {
            icon: UserCircleIcon,
            label: 'Nombre',
            value: user.nombre || '—',
        },
        {
            icon: EnvelopeIcon,
            label: 'Correo de acceso',
            value: user.email || '—',
        },
        {
            icon: ShieldCheckIcon,
            label: 'Rol',
            value: user.roles?.nombre || '—',
        },
        {
            icon: BuildingOffice2Icon,
            label: 'Sucursal',
            value: esAdmin
                ? 'Todas las sucursales'
                : (sucursalSeleccionada?.nombre || '—'),
        },
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl border border-emerald-200 p-6 md:p-8"
        >
            {/* Header */}
            <div className="flex items-center space-x-4 mb-6 pb-6 border-b border-gray-200">
                <motion.div
                    whileHover={{ rotate: 15 }}
                    className="p-3 bg-emerald-500 rounded-xl"
                >
                    <UserCircleIcon className="h-7 w-7 text-white" />
                </motion.div>
                <div>
                    <h2 className="text-xl font-bold text-emerald-900">Mi cuenta</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Datos de tu perfil en el sistema
                    </p>
                </div>
            </div>

            {/* Datos (solo lectura) */}
            <div className="space-y-3">
                {filas.map(({ icon: Icon, label, value }) => (
                    <div
                        key={label}
                        className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
                    >
                        <Icon className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                        <span className="text-sm text-gray-600 min-w-[140px]">{label}</span>
                        <span className="text-sm font-medium text-gray-900 break-all">{value}</span>
                    </div>
                ))}
            </div>

            {/* Nota */}
            <div className="mt-5 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2">
                <InformationCircleIcon className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800">
                    Tu nombre, correo, rol y sucursal los gestiona un administrador.
                    Si necesitas un cambio, contacta con él. La contraseña sí puedes cambiarla aquí abajo.
                </p>
            </div>
        </motion.div>
    );
}