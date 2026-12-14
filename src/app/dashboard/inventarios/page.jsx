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
import ModalBackup from './components/ModalBackup';
import ModalVerBackup from './components/ModalVerBackup';
import ModalDeshacerBackup from './components/ModalDeshacerBackup';   // 👈 NUEVO
import { useInventarios } from './hooks/useInventarios';

export default function InventariosPage() {
    const currentUser = useCurrentUser();
    const { sucursalSeleccionada, loading: sucursalLoading } = useSucursal();
    const { puede, loading: permisosLoading } = usePermisos();

    const [mesSeleccionado, setMesSeleccionado] = useState(() => {
        const ahora = new Date();
        return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    });
    const [modalBackup, setModalBackup] = useState(false);
    const [modalVerBackup, setModalVerBackup] = useState(false);
    const [modalDeshacerBackup, setModalDeshacerBackup] = useState(false);   // 👈 NUEVO

    const puedeLeer = puede('inventarios.leer');
    const puedeBackup = puede('inventarios.cerrar');

    const anio = mesSeleccionado.getFullYear();
    const mes = mesSeleccionado.getMonth() + 1;

    const {
        productos,
        fechas,
        loading,
        cerrando,
        deshaciendo,        // 👈 NUEVO
        error,
        hacerBackup,
        deshacerBackup,     // 👈 NUEVO
        recargar,
        actualizarObservacion,
    } = useInventarios({
        anio, mes,
        sucursalId: sucursalSeleccionada?.id,
        usuarioId: currentUser?.id,
        puedeCerrar: puedeBackup,
    });

    const handleBackup = async () => {
        const res = await hacerBackup({ anio, mes });
        if (res?.success) {
            setModalBackup(false);
        } else if (res?.error) {
            toast.error(res.error);
        }
    };

    // 👇 NUEVO: handler para deshacer backup
    const handleDeshacerBackup = async () => {
        const res = await deshacerBackup({ anio, mes });
        if (res?.success) {
            setModalDeshacerBackup(false);
        } else if (res?.error) {
            toast.error(res.error);
        }
    };

    if (permisosLoading || sucursalLoading) {
        return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 text-emerald-600 animate-spin" /></div>;
    }
    if (!puedeLeer) return <div className="p-8 text-center text-red-600">No tenés permiso.</div>;
    if (!sucursalSeleccionada) return <div className="p-8 text-center text-amber-700">Seleccioná una sucursal.</div>;

    return (
        <div className="p-4 space-y-3">
            <Header
                mesSeleccionado={mesSeleccionado}
                setMesSeleccionado={setMesSeleccionado}
                sucursal={sucursalSeleccionada}
                onAbrirBackup={() => setModalBackup(true)}
                onVerBackup={() => setModalVerBackup(true)}
                onDeshacerBackup={() => setModalDeshacerBackup(true)}   // 👈 NUEVO
                onRecargar={recargar}
                loading={loading}
                puedeBackup={puedeBackup}
                tieneBackup={productos.some(p => p.tiene_backup)}
            />

            <TablaInventario
                productos={productos}
                fechas={fechas}
                loading={loading}
                error={error}
                onReintentar={recargar}
                puedeCerrar={puedeBackup}
                onObservacionChange={actualizarObservacion}
            />

            <ModalBackup
                abierto={modalBackup}
                onCerrar={() => setModalBackup(false)}
                onConfirmar={handleBackup}
                cerrando={cerrando}
                anio={anio}
                mes={mes}
                sucursal={sucursalSeleccionada}
            />

            <ModalVerBackup
                abierto={modalVerBackup}
                onCerrar={() => setModalVerBackup(false)}
                anio={anio}
                mes={mes}
                sucursalId={sucursalSeleccionada?.id}
                sucursalNombre={sucursalSeleccionada?.nombre}
            />

            {/* 👇 NUEVO: modal de deshacer backup */}
            <ModalDeshacerBackup
                abierto={modalDeshacerBackup}
                onCerrar={() => setModalDeshacerBackup(false)}
                onConfirmar={handleDeshacerBackup}
                deshaciendo={deshaciendo}
                anio={anio}
                mes={mes}
                sucursal={sucursalSeleccionada}
            />
        </div>
    );
}