// src/app/dashboard/inventarios/components/ModalBackups.jsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import { X, Loader2, Trash2, AlertTriangle, FileSpreadsheet, Save, Package, Star, Eye, ChevronLeft } from 'lucide-react';
import { useBackups } from '../hooks/useBackups';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

const supabase = createClient();

export default function ModalBackups({
    abierto,
    onCerrar,
    anio,
    mes,
    sucursalId,
    sucursalNombre,
    onBackupAhora,
    onBackupChange,
    puedeBackup,
    cerrando,
}) {
    const { backups, loading, cargarBackups } = useBackups();

    const [vista, setVista] = useState('inicial');
    const [origenSel, setOrigenSel] = useState(null);

    const [eliminarTipo, setEliminarTipo] = useState(null);
    const [eliminarVista, setEliminarVista] = useState(false);
    const [elegirVista, setElegirVista] = useState(false);
    const [procesando, setProcesando] = useState(false);

    useEffect(() => {
        if (abierto && sucursalId && anio && mes) {
            cargarBackups({ anio, mes, sucursalId });
            setVista('inicial');
            setOrigenSel(null);
        }
    }, [abierto, anio, mes, sucursalId, cargarBackups]);

    const porOrigen = useMemo(() => {
        const auto = backups.filter(b => b.origen === 'automatico');
        const man = backups.filter(b => b.origen === 'manual');
        return { automatico: auto, manual: man };
    }, [backups]);

    const filasTabla = useMemo(() => {
        if (!origenSel) return [];
        return backups.filter(b => b.origen === origenSel);
    }, [backups, origenSel]);

    if (!abierto) return null;

    const nombreMes = (a, m) => new Date(a, m - 1, 1).toLocaleString('es', { month: 'long', year: 'numeric' });
    const nombreMesCorto = (a, m) => new Date(a, m - 1, 1).toLocaleString('es', { month: 'long' }).toUpperCase();

    const handleEliminarTipo = async () => {
        if (!eliminarTipo || !puedeBackup) return;
        setProcesando(true);
        try {
            const ids = backups.filter(b => b.origen === eliminarTipo).map(b => b.id);
            if (ids.length === 0) { setEliminarTipo(null); setProcesando(false); return; }

            const { data, error } = await supabase
                .from('inventarios_mensuales')
                .delete()
                .in('id', ids)
                .select('id');

            if (error) throw error;
            if (!data || data.length === 0) {
                throw new Error('No se pudo eliminar: verifica permisos (RLS) en la tabla');
            }

            toast.success(`Backups ${eliminarTipo === 'automatico' ? 'automáticos' : 'manuales'} eliminados`);
            setEliminarTipo(null);
            cargarBackups({ anio, mes, sucursalId });
            onBackupChange?.();
        } catch (err) {
            console.error('Error al eliminar:', err?.message || err);
            toast.error(err?.message || 'Error al eliminar');
        } finally {
            setProcesando(false);
        }
    };

    const handleEliminarVista = async () => {
        if (!origenSel || !puedeBackup) return;
        setProcesando(true);
        try {
            const ids = backups.filter(b => b.origen === origenSel).map(b => b.id);
            if (ids.length === 0) { setEliminarVista(false); setProcesando(false); return; }
            const { error } = await supabase
                .from('inventarios_mensuales')
                .delete()
                .in('id', ids);
            if (error) throw error;
            toast.success(`Backups ${origenSel === 'automatico' ? 'automáticos' : 'manuales'} eliminados`);
            setEliminarVista(false);
            setVista('inicial');
            setOrigenSel(null);
            cargarBackups({ anio, mes, sucursalId });
            onBackupChange?.();
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Error al eliminar');
        } finally {
            setProcesando(false);
        }
    };

    const handleElegirVista = async () => {
        if (!origenSel || !puedeBackup) return;
        setProcesando(true);
        try {
            const otroOrigen = origenSel === 'automatico' ? 'manual' : 'automatico';
            const idsOtro = backups.filter(b => b.origen === otroOrigen).map(b => b.id);
            if (idsOtro.length > 0) {
                const { error } = await supabase
                    .from('inventarios_mensuales')
                    .delete()
                    .in('id', idsOtro);
                if (error) throw error;
            }

            const subcopias = backups.filter(b => b.origen === origenSel && b.es_subcopia);
            if (subcopias.length > 0) {
                const idsSub = subcopias.map(b => b.id);
                const { error } = await supabase
                    .from('inventarios_mensuales')
                    .update({ backup_origen_id: null })
                    .in('id', idsSub);
                if (error) throw error;
            }

            toast.success('Backup elegido como original');
            setElegirVista(false);
            cargarBackups({ anio, mes, sucursalId });
            onBackupChange?.();
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Error al elegir');
        } finally {
            setProcesando(false);
        }
    };

    const handleBackupAhora = async () => {
        if (!onBackupAhora || !puedeBackup) return;
        const res = await onBackupAhora();
        if (res?.success) {
            cargarBackups({ anio, mes, sucursalId });
            onBackupChange?.();
        } else if (res?.error) toast.error(res.error);
    };

    const irATabla = (origen) => { setOrigenSel(origen); setVista('tabla'); };
    const volverInicial = () => { setVista('inicial'); setOrigenSel(null); };

    const hayDatos = backups.length > 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl h-[85vh] max-h-[85vh] flex flex-col">
                {/* Header con estilo de tabla */}
                <div className="flex items-center justify-between px-5 py-3 bg-emerald-900 border-b-2 border-amber-400 shrink-0 rounded-t-xl">
                    <div className="flex items-center gap-3">
                        <div className="bg-emerald-800 border border-emerald-700 p-1.5 rounded-lg">
                            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg font-bold text-emerald-50 leading-tight">BACKUPS</h2>
                            <p className="text-xs text-emerald-300 leading-tight">
                                {sucursalNombre} · <span className="capitalize">{nombreMes(anio, mes)}</span>
                            </p>
                        </div>
                    </div>

                    {vista === 'tabla' && origenSel && puedeBackup && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setElegirVista(true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-full transition-colors"
                            >
                                <Star className="w-3.5 h-3.5" />
                                Quedarme con este backup
                            </button>
                            <button
                                onClick={() => setEliminarVista(true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-full transition-colors"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Eliminar
                            </button>
                        </div>
                    )}

                    <button
                        onClick={onCerrar}
                        className="p-1.5 text-emerald-300 hover:text-amber-300 hover:bg-emerald-800 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-auto p-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                        </div>
                    ) : vista === 'inicial' ? (
                        <div className="max-w-2xl mx-auto">
                            {!hayDatos && (
                                <div className="text-center py-8">
                                    <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                    <p className="text-sm text-slate-500">
                                        No hay backups para <strong className="capitalize">{nombreMes(anio, mes)}</strong>.
                                    </p>
                                </div>
                            )}

                            {hayDatos && (
                                <div className="space-y-2">
                                    {porOrigen.automatico.length > 0 && (
                                        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-500 rounded-lg px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-100 text-emerald-700">
                                                    AUTO
                                                </span>
                                                <span className="text-sm font-semibold text-emerald-900">
                                                    Automático BACKUP {nombreMesCorto(anio, mes)}
                                                </span>
                                                <span className="text-xs text-emerald-600">({porOrigen.automatico.length})</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => irATabla('automatico')}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-full transition-colors"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    Ver
                                                </button>
                                                {puedeBackup && (
                                                    <button
                                                        onClick={() => setEliminarTipo('automatico')}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 bg-white border border-red-300 hover:bg-red-50 rounded-full transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Eliminar
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {porOrigen.manual.length > 0 && (
                                        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 border-l-4 border-l-blue-500 rounded-lg px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-blue-100 text-blue-700">
                                                    MAN
                                                </span>
                                                <span className="text-sm font-semibold text-blue-900">
                                                    Manual BACKUP {nombreMesCorto(anio, mes)}
                                                </span>
                                                <span className="text-xs text-blue-600">({porOrigen.manual.length})</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => irATabla('manual')}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-300 hover:bg-blue-100 rounded-full transition-colors"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    Ver
                                                </button>
                                                {puedeBackup && (
                                                    <button
                                                        onClick={() => setEliminarTipo('manual')}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 bg-white border border-red-300 hover:bg-red-50 rounded-full transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Eliminar
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {puedeBackup ? (
                                <div className="mt-6 text-center">
                                    <button
                                        onClick={handleBackupAhora}
                                        disabled={cerrando}
                                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-full transition-colors disabled:opacity-50"
                                    >
                                        {cerrando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                        Crear backup manual
                                    </button>
                                </div>
                            ) : (
                                <div className="mt-6 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div className="text-xs text-amber-800">
                                        <p className="font-semibold">No tenés permiso para crear backups</p>
                                        <p className="mt-0.5">
                                            Tu rol no incluye el permiso <strong>inventarios.cerrar</strong>. Si necesitás crear un backup manual, pedile a un administrador que te asigne ese permiso.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col">
                            <div className="flex items-center justify-between mb-3 shrink-0">
                                <button
                                    onClick={volverInicial}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-full transition-colors"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                    Volver
                                </button>
                                <div className="text-sm font-semibold text-emerald-900 capitalize">
                                    {nombreMes(anio, mes)} · {origenSel === 'automatico' ? 'Automático' : 'Manual'}
                                </div>
                            </div>

                            <div className="bg-white rounded-xl border border-emerald-200 border-l-4 border-l-amber-400 overflow-hidden flex-1 flex flex-col">
                                <div className="overflow-x-auto overflow-y-auto flex-1">
                                    <table className="w-full table-fixed text-xs sm:text-sm divide-y divide-emerald-200">
                                        <thead className="sticky top-0 z-20 text-emerald-50">
                                            <tr className="bg-emerald-900">
                                                <th className="px-2 sm:px-3 py-2 text-left font-medium">
                                                    Producto
                                                </th>
                                                <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-emerald-800 border-l border-emerald-700">
                                                    Inicial
                                                </th>
                                                <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium">
                                                    Aumentos
                                                </th>
                                                <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-red-800 border-l border-red-700">
                                                    Ventas
                                                </th>
                                                <th className="w-14 sm:w-16 px-1 sm:px-2 py-2 text-center font-medium bg-amber-700 border-l border-amber-600">
                                                    Final
                                                </th>
                                                <th className="px-2 sm:px-3 py-2 text-left font-medium border-l border-emerald-700">
                                                    Observaciones
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-emerald-100">
                                            {filasTabla.map((b) => (
                                                <tr key={b.id} className="hover:bg-amber-50/40 even:bg-emerald-50/20 transition-colors">
                                                    <td className="px-2 sm:px-3 py-1.5 sm:py-2">
                                                        <div className="font-semibold text-emerald-950 text-sm sm:text-base leading-tight truncate">
                                                            {b.nombre}
                                                        </div>
                                                        <div className="text-[10px] sm:text-xs text-emerald-600 mt-0.5 truncate">
                                                            {b.codigo} · {b.categoria}
                                                            {b.es_subcopia && (
                                                                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">
                                                                    SUB-COPIA
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-emerald-50/60 border-l border-emerald-100">
                                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs sm:text-sm">
                                                            {b.stock_inicial}
                                                        </span>
                                                    </td>
                                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center">
                                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-xs sm:text-sm">
                                                            +{b.total_aumentos}
                                                        </span>
                                                    </td>
                                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-red-50/60 border-l border-red-100">
                                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-red-100 text-red-700 font-bold text-xs sm:text-sm">
                                                            -{b.total_ventas}
                                                        </span>
                                                    </td>
                                                    <td className="px-1 sm:px-2 py-1.5 sm:py-2 text-center bg-amber-50/60 border-l border-amber-100">
                                                        <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 font-bold text-xs sm:text-sm">
                                                            {b.stock_final}
                                                        </span>
                                                    </td>
                                                    <td className="px-2 sm:px-3 py-1.5 sm:py-2 border-l border-emerald-100">
                                                        <input
                                                            type="text"
                                                            defaultValue={b.observaciones || ''}
                                                            placeholder="—"
                                                            className="w-full text-xs sm:text-sm text-emerald-950 placeholder-emerald-400 bg-emerald-50/40 ring-1 ring-emerald-200 rounded-md px-1.5 sm:px-2 py-1"
                                                            disabled
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Confirmación: Eliminar tipo (vista inicial) */}
            {eliminarTipo && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-5">
                        <div className="flex items-start gap-3">
                            <div className="bg-red-100 p-2 rounded-lg shrink-0">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-slate-800">¿Eliminar backups {eliminarTipo === 'automatico' ? 'automáticos' : 'manuales'}?</h3>
                                <p className="text-sm text-slate-600 mt-1">
                                    Se eliminarán todos los backups {eliminarTipo === 'automatico' ? 'automáticos' : 'manuales'} de {nombreMes(anio, mes)}.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 mt-4">
                            <button
                                onClick={() => setEliminarTipo(null)}
                                disabled={procesando}
                                className="px-4 py-1.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleEliminarTipo}
                                disabled={procesando}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {procesando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmación: Eliminar vista tabla */}
            {eliminarVista && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-5">
                        <div className="flex items-start gap-3">
                            <div className="bg-red-100 p-2 rounded-lg shrink-0">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-slate-800">¿Eliminar este backup?</h3>
                                <p className="text-sm text-slate-600 mt-1">
                                    Se eliminarán todos los registros del backup {origenSel === 'automatico' ? 'automático' : 'manual'} de {nombreMes(anio, mes)}.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 mt-4">
                            <button
                                onClick={() => setEliminarVista(false)}
                                disabled={procesando}
                                className="px-4 py-1.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleEliminarVista}
                                disabled={procesando}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {procesando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmación: Quedarme con este backup */}
            {elegirVista && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-5">
                        <div className="flex items-start gap-3">
                            <div className="bg-amber-100 p-2 rounded-lg shrink-0">
                                <Star className="w-5 h-5 text-amber-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-slate-800">¿Quedarte con este backup?</h3>
                                <p className="text-sm text-slate-600 mt-1">
                                    Se borrarán los backups del <strong>otro origen</strong> ({origenSel === 'automatico' ? 'manual' : 'automático'}) de {nombreMes(anio, mes)}. Este backup ({origenSel === 'automatico' ? 'automático' : 'manual'}) quedará como el único original del mes.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 mt-4">
                            <button
                                onClick={() => setElegirVista(false)}
                                disabled={procesando}
                                className="px-4 py-1.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleElegirVista}
                                disabled={procesando}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {procesando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
                                Quedarme con este
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}