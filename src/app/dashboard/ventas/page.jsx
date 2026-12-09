// src/app/dashboard/ventas/page.jsx
'use client';

import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSucursal } from '@/contexts/SucursalContext';
import { useVentasList } from './hooks/useVentasList';
import { useVentaCreate } from './hooks/useVentaCreate';
import { useVentaAnular } from './hooks/useVentaAnular';
import { useVentaDeposito } from './hooks/useVentaDeposito';
import Header from './components/Header';
import FiltrosVentas from './components/FiltrosVentas';
import TablaVentas from './components/TablaVentas';
import ModalNuevaVenta from './components/ModalNuevaVenta';

export default function VentasPage() {
    const user = useCurrentUser();
    const { sucursalSeleccionada } = useSucursal();

    const currentSucursal = useMemo(() => {
        if (sucursalSeleccionada) {
            return {
                id: sucursalSeleccionada.id,
                nombre: sucursalSeleccionada.nombre,
            };
        }
        if (!user?.sucursal_id) return null;
        return {
            id: user.sucursal_id,
            nombre: user?.sucursales?.nombre || `Sucursal ${user.sucursal_id}`,
        };
    }, [sucursalSeleccionada, user]);

    const rolNombre = useMemo(() => {
        return user?.roles?.nombre || user?.rol_nombre || null;
    }, [user]);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [exportando, setExportando] = useState(false);

    const {
        ventas,
        loading,
        loadingMore,
        hasMore,
        filtros,
        setFiltros,
        resetFiltros,
        cargarMas,
        exportarVentas,
        totales,
        actualizarEnMemoria,
        agregarVentasEnMemoria,
    } = useVentasList({ currentUser: user, currentSucursal });

    const { crearVentasMultiples } = useVentaCreate({ currentUser: user });
    const { anularVenta, anulando } = useVentaAnular({ currentUser: user });
    const { marcarDepositado, actualizando: actualizandoDeposito } = useVentaDeposito();

    const handleCrear = useCallback(async (payload) => {
        const payloadConSucursal = {
            ...payload,
            sucursalId: currentSucursal?.id,
        };
        const res = await crearVentasMultiples(payloadConSucursal);
        if (res.success && res.ventasCreadas?.length) {
            agregarVentasEnMemoria(res.ventasCreadas);
        }
        return res;
    }, [crearVentasMultiples, agregarVentasEnMemoria, currentSucursal]);

    const handleAnular = useCallback(async (id, motivo) => {
        const res = await anularVenta(id, motivo);
        if (res?.success === false) return res;

        actualizarEnMemoria(id, {
            estado: 'anulada',
            motivo_anulacion: motivo,
            fecha_anulacion: new Date().toISOString(),
        });
        return res;
    }, [anularVenta, actualizarEnMemoria]);

    const handleExportar = useCallback(async () => {
        try {
            setExportando(true);
            const data = await exportarVentas();
            if (!data?.length) {
                toast.error('No hay ventas para exportar con los filtros actuales');
                return;
            }
            const filas = data.map((v, i) => ({
                'N°': i + 1,
                'Fecha': new Date(v.fecha_venta).toLocaleString('es-BO'),
                'Código prod.': v.codigo_producto,
                'Producto': v.nombre_producto,
                'Categoría': v.categoria_nombre || '',
                'Cantidad': v.cantidad,
                'Precio unit.': Number(v.precio_unitario).toFixed(2),
                'Bruto': Number(v.monto_bruto).toFixed(2),
                'Descuento': Number(v.descuento_venta).toFixed(2),
                'Total': Number(v.monto_total).toFixed(2),
                'Cliente': v.nombre_cliente,
                'Código cliente': v.codigo_cliente || '',
                'Tipo': v.tipo_cliente,
                'Método': v.metodo_pago,
                'Depositado': v.depositado ? 'Sí' : 'No',
                'Estado': v.estado,
                'Motivo anulación': v.motivo_anulacion || '',
                'Nota': v.nota_individual || '',
                'Comprobante': v.comprobante_url || '',
            }));
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.json_to_sheet(filas);
            ws['!cols'] = [
                { wch: 5 }, { wch: 18 }, { wch: 12 }, { wch: 30 }, { wch: 15 },
                { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
                { wch: 25 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 10 },
                { wch: 10 }, { wch: 25 }, { wch: 30 }, { wch: 40 },
            ];
            XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
            const hoy = new Date().toISOString().slice(0, 10);
            XLSX.writeFile(wb, `Ventas_${hoy}.xlsx`);
            toast.success('Excel descargado');
        } catch (err) {
            console.error(err);
            toast.error('Error al exportar: ' + err.message);
        } finally {
            setExportando(false);
        }
    }, [exportarVentas]);

    const handleNuevaVenta = useCallback(() => setModalAbierto(true), []);
    const handleCerrarModal = useCallback(() => setModalAbierto(false), []);

    return (
        <div className="p-4 space-y-3">
            <Header
                currentUser={user}
                currentSucursal={currentSucursal}
                rolNombre={rolNombre}
                onNuevaVenta={handleNuevaVenta}
                onExportar={handleExportar}
                exportando={exportando}
            />

            <FiltrosVentas
                filtros={filtros}
                setFiltros={setFiltros}
                resetFiltros={resetFiltros}
                totales={totales}
            />

            <TablaVentas
                ventas={ventas}
                loading={loading}
                loadingMore={loadingMore}
                hasMore={hasMore}
                onCargarMas={cargarMas}
                rolNombre={rolNombre}
                onAnular={handleAnular}
                onMarcarDepositado={marcarDepositado}
                anulando={anulando}
                actualizandoDeposito={actualizandoDeposito}
                actualizarEnMemoria={actualizarEnMemoria}
            />

            <ModalNuevaVenta
                abierto={modalAbierto}
                onCerrar={handleCerrarModal}
                onCrear={handleCrear}
                currentUser={user}
                currentSucursal={currentSucursal}
            />
        </div>
    );
}