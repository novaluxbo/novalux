// src/app/dashboard/traspasos-aumentos/page.jsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSucursal } from '@/contexts/SucursalContext';
import { usePermisos } from '@/hooks/usePermisos';
import Header from './components/Header';
import TablaMovimientos from './components/TablaMovimientos';
import ModalTraspaso from './components/ModalTraspaso';
import ModalAgregarStock from './components/ModalAgregarStock';
import { useTraspasos } from './hooks/useTraspasos';
import { Loader2 } from 'lucide-react';

export default function ControlTraspasos() {
    const currentUser = useCurrentUser();
    const { sucursalSeleccionada, sucursales, loading: sucursalLoading } = useSucursal();
    const { puede, loading: permisosLoading } = usePermisos();

    const [modalTraspasoAbierto, setModalTraspasoAbierto] = useState(false);
    const [modalStockAbierto, setModalStockAbierto] = useState(false);
    const [refreshTable, setRefreshTable] = useState(0);

    const {
        aumentarStock,
        traspasarMultiplesStocks,
        traspasarStock,
        loading,
    } = useTraspasos();

    // Sucursal efectiva: la seleccionada en el contexto, o la del usuario
    const sucursalActual = useMemo(() => {
        if (sucursalSeleccionada) return sucursalSeleccionada;
        if (currentUser?.sucursal_id) {
            return {
                id: currentUser.sucursal_id,
                nombre: currentUser?.sucursales?.nombre || `Sucursal ${currentUser.sucursal_id}`,
            };
        }
        return null;
    }, [sucursalSeleccionada, currentUser]);

    const puedeCrear = puede('traspasos.crear') || currentUser?.roles?.nombre === 'admin';
    const puedeAnular = puede('traspasos.anular') || currentUser?.roles?.nombre === 'admin';

    const handleRecargar = () => setRefreshTable((prev) => prev + 1);

    const handleAgregarStock = async (datosStock) => {
        const resultado = await aumentarStock({
            ...datosStock,
            usuarioId: currentUser?.id,
            sucursalId: sucursalActual?.id,
        });
        if (resultado.success) {
            setModalStockAbierto(false);
            handleRecargar();
        }
        return resultado;
    };

    const handleTraspaso = async ({ producto, cantidad, sucursalDestinoId, observaciones }) => {
        if (!currentUser?.id) return { success: false, error: 'No hay usuario logueado' };
        if (!sucursalActual?.id) return { success: false, error: 'No hay sucursal seleccionada' };

        const result = await traspasarStock({
            usuarioId: currentUser.id,
            sucursalOrigenId: sucursalActual.id,
            sucursalDestinoId,
            producto,
            cantidad,
            observaciones,
        });

        if (result.success) handleRecargar();
        return result;
    };

    const handleTraspasosMultiples = async (items) => {
        if (!currentUser?.id) return { success: false, error: 'No hay usuario logueado' };
        if (!sucursalActual?.id) return { success: false, error: 'No hay sucursal seleccionada' };

        const result = await traspasarMultiplesStocks({
            usuarioId: currentUser.id,
            sucursalOrigenId: sucursalActual.id,
            items,
        });

        if (result.success) handleRecargar();
        return result;
    };

    // Loader mientras carga auth/sucursal/permisos
    if (permisosLoading || sucursalLoading || !currentUser) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                <p className="text-sm text-emerald-800">Cargando...</p>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col p-3 space-y-3 text-gray-800 overflow-hidden">
            <div className="flex-shrink-0">
                <Header
                    onRealizarTraspaso={() => setModalTraspasoAbierto(true)}
                    onAgregarStock={() => setModalStockAbierto(true)}
                    onRecargar={handleRecargar}
                    loading={loading}
                    sucursalSeleccionada={sucursalActual}
                    currentUser={currentUser}
                    puedeCrear={puedeCrear}
                    puedeAnular={puedeAnular}
                />
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
                <TablaMovimientos
                    sucursalSeleccionada={sucursalActual}
                    refreshTrigger={refreshTable}
                    currentUser={currentUser}
                    puedeAnular={puedeAnular}
                />
            </div>

            {modalStockAbierto && (
                <ModalAgregarStock
                    abierto={modalStockAbierto}
                    onCerrar={() => setModalStockAbierto(false)}
                    onAgregarStock={handleAgregarStock}
                    sucursalActual={sucursalActual}
                    loading={loading}
                />
            )}

            {modalTraspasoAbierto && (
                <ModalTraspaso
                    abierto={modalTraspasoAbierto}
                    onCerrar={() => setModalTraspasoAbierto(false)}
                    onTraspaso={handleTraspaso}
                    onTraspasosMultiples={handleTraspasosMultiples}
                    sucursalActual={sucursalActual}
                    sucursales={sucursales}
                    loading={loading}
                    currentUser={currentUser}
                />
            )}
        </div>
    );
}