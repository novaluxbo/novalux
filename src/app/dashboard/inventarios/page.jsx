// src/app/dashboard/inventarios/page.jsx
'use client';

import { useState } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSucursal } from '@/contexts/SucursalContext';
import { usePermisos } from '@/hooks/usePermisos';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Header from './components/Header';
import TablaInventario from './components/TablaInventario';
import ModalBackups from './components/ModalBackups';
import { useInventarios } from './hooks/useInventarios';

export default function InventariosPage() {
    const currentUser = useCurrentUser();
    const { sucursalSeleccionada, loading: sucursalLoading } = useSucursal();
    const { puede, loading: permisosLoading } = usePermisos();

    const [mesSeleccionado, setMesSeleccionado] = useState(() => {
        const ahora = new Date();
        return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    });
    const [modalBackups, setModalBackups] = useState(false);

    const puedeLeer = puede('inventarios.leer');
    const puedeBackup = puede('inventarios.cerrar');

    const anio = mesSeleccionado.getFullYear();
    const mes = mesSeleccionado.getMonth() + 1;

    const {
        productos,
        fechas,
        loading,
        cerrando,
        error,
        hacerBackup,
        recargar,
        actualizarObservacion,
    } = useInventarios({
        anio, mes,
        sucursalId: sucursalSeleccionada?.id,
        usuarioId: currentUser?.id,
        puedeCerrar: puedeBackup,
    });

    const handleBackupAhora = async () => {
        const res = await hacerBackup({ anio, mes });
        if (res?.success) {
            toast.success('Backup creado');
            return res;
        } else if (res?.error) {
            toast.error(res.error);
            return res;
        }
    };

    const handleBackupChange = () => {
        recargar();
    };

    if (permisosLoading || sucursalLoading) {
        return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 text-emerald-600 animate-spin" /></div>;
    }
    if (!puedeLeer) return <div className="p-8 text-center text-red-600">No tenés permiso.</div>;
    if (!sucursalSeleccionada) return <div className="p-8 text-center text-amber-700">Seleccioná una sucursal.</div>;

    return (
        <div className="w-full h-screen px-2 sm:px-3 lg:px-4 py-2 sm:py-3 flex flex-col gap-2">
            <Header
                mesSeleccionado={mesSeleccionado}
                setMesSeleccionado={setMesSeleccionado}
                sucursal={sucursalSeleccionada}
                onVerBackups={() => setModalBackups(true)}
                onRecargar={recargar}
                loading={loading}
                puedeBackup={puedeBackup}
                tieneBackup={productos.some(p => p.tiene_backup)}
            />

            <div className="flex-1 min-h-0">
                <TablaInventario
                    productos={productos}
                    fechas={fechas}
                    loading={loading}
                    error={error}
                    onReintentar={recargar}
                    puedeCerrar={puedeBackup}
                    onObservacionChange={actualizarObservacion}
                />
            </div>

            <ModalBackups
                abierto={modalBackups}
                onCerrar={() => setModalBackups(false)}
                anio={anio}
                mes={mes}
                sucursalId={sucursalSeleccionada?.id}
                sucursalNombre={sucursalSeleccionada?.nombre}
                onBackupAhora={handleBackupAhora}
                onBackupChange={handleBackupChange}
                puedeBackup={puedeBackup}
                cerrando={cerrando}
            />
        </div>
    );
}