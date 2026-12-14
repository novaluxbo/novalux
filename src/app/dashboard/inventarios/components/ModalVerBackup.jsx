// src/app/dashboard/inventarios/components/ModalVerBackup.jsx
'use client'

import { useEffect } from 'react'
import { X, Download, Loader2, FileSpreadsheet, Package, AlertTriangle } from 'lucide-react'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'
import { useBackupInventario } from '../hooks/useBackupInventario'

const nombreMes = (anio, mes) =>
    new Date(anio, mes - 1, 1).toLocaleString('es', { month: 'long', year: 'numeric' })

const fmtFecha = (iso) => {
    if (!iso) return ''
    try {
        return new Date(iso).toLocaleString('es-BO', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit',
        })
    } catch {
        return ''
    }
}

export default function ModalVerBackup({
    abierto,
    onCerrar,
    anio,
    mes,
    sucursalId,
    sucursalNombre,
}) {
    const { backup, loading, error, cargarBackup } = useBackupInventario()

    useEffect(() => {
        if (abierto && sucursalId) {
            cargarBackup({ anio, mes, sucursalId })
        }
    }, [abierto, anio, mes, sucursalId, cargarBackup])

    const handleDescargar = () => {
        if (!backup.length) {
            toast.error('No hay datos para descargar')
            return
        }

        try {
            const wb = XLSX.utils.book_new()

            // ─────────────────────────────────────────────
            // HOJA 1: "Snapshot" — mismas columnas que la tabla del modal
            // ─────────────────────────────────────────────
            const filasSnapshot = backup.map((row, i) => ({
                'N°': i + 1,
                'Producto': row.nombre,
                'Inicial': row.stock_inicial,
                'Aumentos': row.total_aumentos,
                'Ventas': row.total_ventas,
                'Trasp. sal.': row.total_traspasos_salientes,
                'Trasp. ent.': row.total_traspasos_entrantes,
                'Ajustes': row.total_ajustes,
                'Final': row.stock_final,
                'Sistema': row.stock_sistema,
                'Diferencia': row.diferencia,
                'Observaciones': row.observaciones || '',
            }))

            const wsSnapshot = XLSX.utils.json_to_sheet(filasSnapshot)
            wsSnapshot['!cols'] = [
                { wch: 5 },   // N°
                { wch: 40 },  // Producto
                { wch: 10 },  // Inicial
                { wch: 10 },  // Aumentos
                { wch: 10 },  // Ventas
                { wch: 12 },  // Trasp. sal.
                { wch: 12 },  // Trasp. ent.
                { wch: 10 },  // Ajustes
                { wch: 10 },  // Final
                { wch: 10 },  // Sistema
                { wch: 10 },  // Diferencia
                { wch: 45 },  // Observaciones
            ]

            XLSX.utils.book_append_sheet(wb, wsSnapshot, 'Snapshot')

            // ─────────────────────────────────────────────
            // HOJA 2: "Detalle" — más columnas (código, categoría, usuario, fecha)
            // ─────────────────────────────────────────────
            const filasDetalle = backup.map((row, i) => ({
                'N°': i + 1,
                'Código': row.codigo,
                'Producto': row.nombre,
                'Categoría': row.categoria,
                'Inicial': row.stock_inicial,
                'Aumentos': row.total_aumentos,
                'Ventas': row.total_ventas,
                'Trasp. sal.': row.total_traspasos_salientes,
                'Trasp. ent.': row.total_traspasos_entrantes,
                'Ajustes': row.total_ajustes,
                'Final': row.stock_final,
                'Sistema': row.stock_sistema,
                'Diferencia': row.diferencia,
                'Observaciones': row.observaciones || '',
                'Cerrado por': row.cerrado_por_nombre || '',
                'Cerrado el': fmtFecha(row.cerrado_at),
            }))

            const wsDetalle = XLSX.utils.json_to_sheet(filasDetalle)
            wsDetalle['!cols'] = [
                { wch: 5 },   // N°
                { wch: 14 },  // Código
                { wch: 40 },  // Producto
                { wch: 22 },  // Categoría
                { wch: 10 },  // Inicial
                { wch: 10 },  // Aumentos
                { wch: 10 },  // Ventas
                { wch: 12 },  // Trasp. sal.
                { wch: 12 },  // Trasp. ent.
                { wch: 10 },  // Ajustes
                { wch: 10 },  // Final
                { wch: 10 },  // Sistema
                { wch: 10 },  // Diferencia
                { wch: 45 },  // Observaciones
                { wch: 20 },  // Cerrado por
                { wch: 20 },  // Cerrado el
            ]

            XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle')

            // Nombre del archivo
            const nombreArchivo = `Backup_Inventario_${anio}-${String(mes).padStart(2, '0')}.xlsx`
            XLSX.writeFile(wb, nombreArchivo)
            toast.success('Excel descargado')
        } catch (err) {
            console.error('Error al exportar:', err)
            toast.error('Error al generar el Excel')
        }
    }

    if (!abierto) return null

    return (
        <div
            className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
            onClick={onCerrar}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden border border-emerald-200"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-200 bg-emerald-900">
                    <div className="flex items-center gap-2">
                        <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                        <div>
                            <h2 className="text-base font-bold text-emerald-50">
                                Backup de inventario — {nombreMes(anio, mes)}
                            </h2>
                            <p className="text-xs text-emerald-300">
                                Sucursal: {sucursalNombre || '—'}
                                {backup.length > 0 && ` · ${backup.length} productos`}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onCerrar}
                        className="p-1.5 rounded-full text-emerald-200 hover:bg-emerald-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Toolbar */}
                <div className="flex items-center justify-between px-5 py-2 border-b border-emerald-100 bg-emerald-50">
                    <p className="text-xs text-emerald-700">
                        {backup.length > 0
                            ? 'Backup congelado al momento del cierre. Los cambios posteriores no afectan este registro.'
                            : 'Sin datos de backup para este mes.'}
                    </p>
                    <button
                        onClick={handleDescargar}
                        disabled={loading || backup.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-full disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Descargar XLSX
                    </button>
                </div>

                {/* Contenido */}
                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16">
                            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
                            <p className="text-sm text-emerald-800">Cargando backup...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
                            <p className="text-sm font-medium text-red-700">Error al cargar el backup</p>
                            <p className="text-xs text-red-500 mt-1 max-w-md">{error}</p>
                        </div>
                    ) : backup.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <Package className="w-10 h-10 text-emerald-300 mb-3" />
                            <p className="text-sm font-medium text-emerald-800">No hay backup guardado</p>
                            <p className="text-xs text-emerald-600 mt-1">
                                Cerrá el mes primero con el botón "Guardar backup".
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-xs divide-y divide-emerald-200">
                                <thead className="bg-emerald-800 text-emerald-50 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-2 py-2 text-left font-medium">Producto</th>
                                        <th className="px-2 py-2 text-center font-medium bg-emerald-700">Inicial</th>
                                        <th className="px-2 py-2 text-center font-medium">Aumentos</th>
                                        <th className="px-2 py-2 text-center font-medium">Ventas</th>
                                        <th className="px-2 py-2 text-center font-medium">Trasp. sal.</th>
                                        <th className="px-2 py-2 text-center font-medium">Trasp. ent.</th>
                                        <th className="px-2 py-2 text-center font-medium">Ajustes</th>
                                        <th className="px-2 py-2 text-center font-medium bg-amber-700">Final</th>
                                        <th className="px-2 py-2 text-center font-medium">Sist.</th>
                                        <th className="px-2 py-2 text-center font-medium">Dif.</th>
                                        <th className="px-2 py-2 text-left font-medium min-w-[150px]">Observaciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-emerald-100">
                                    {backup.map((row) => (
                                        <tr
                                            key={row.producto_id}
                                            className="hover:bg-amber-50/40 even:bg-emerald-50/20"
                                        >
                                            <td className="px-2 py-2">
                                                <div className="font-semibold text-emerald-950 truncate max-w-[200px]">
                                                    {row.nombre}
                                                </div>
                                                <div className="text-[10px] text-emerald-600">
                                                    {row.codigo} · {row.categoria}
                                                </div>
                                            </td>
                                            <td className="px-2 py-2 text-center bg-emerald-50/60">
                                                <span className="inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                                                    {row.stock_inicial}
                                                </span>
                                            </td>
                                            <td className="px-2 py-2 text-center text-emerald-700 font-semibold">
                                                +{row.total_aumentos}
                                            </td>
                                            <td className="px-2 py-2 text-center text-red-700 font-semibold">
                                                {row.total_ventas > 0 ? `-${row.total_ventas}` : '0'}
                                            </td>
                                            <td className="px-2 py-2 text-center text-orange-700">
                                                {row.total_traspasos_salientes > 0 ? `-${row.total_traspasos_salientes}` : '—'}
                                            </td>
                                            <td className="px-2 py-2 text-center text-blue-700">
                                                {row.total_traspasos_entrantes > 0 ? `+${row.total_traspasos_entrantes}` : '—'}
                                            </td>
                                            <td className="px-2 py-2 text-center text-purple-700">
                                                {row.total_ajustes !== 0
                                                    ? `${row.total_ajustes > 0 ? '+' : ''}${row.total_ajustes}`
                                                    : '—'}
                                            </td>
                                            <td className="px-2 py-2 text-center bg-amber-50/60">
                                                <span className="inline-block min-w-[2.5rem] px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 font-bold">
                                                    {row.stock_final}
                                                </span>
                                            </td>
                                            <td className="px-2 py-2 text-center text-emerald-800 font-semibold">
                                                {row.stock_sistema}
                                            </td>
                                            <td className="px-2 py-2 text-center">
                                                <span
                                                    className={`inline-block min-w-[2rem] px-1.5 py-0.5 rounded-md font-bold ${row.diferencia === 0
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : 'bg-red-100 text-red-700'
                                                        }`}
                                                >
                                                    {row.diferencia > 0 ? '+' : ''}{row.diferencia}
                                                </span>
                                            </td>
                                            <td className="px-2 py-2 text-xs text-emerald-800 truncate max-w-[200px]" title={row.observaciones}>
                                                {row.observaciones || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}