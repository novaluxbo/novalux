// src/app/dashboard/inventarios/hooks/useBackupInventario.js
import { useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export function useBackupInventario() {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [backup, setBackup] = useState([])

    const cargarBackup = useCallback(async ({ anio, mes, sucursalId }) => {
        setLoading(true)
        setError(null)
        try {
            const { data, error: err } = await supabase
                .from('inventarios_mensuales')
                .select(`
                    producto_id,
                    stock_inicial,
                    stock_final,
                    stock_sistema,
                    total_aumentos,
                    total_ventas,
                    total_traspasos_salientes,
                    total_traspasos_entrantes,
                    total_ajustes,
                    observaciones,
                    cerrado,
                    cerrado_at,
                    cerrado_por,
                    anio,
                    mes,
                    productos:producto_id (
                        id, codigo, nombre,
                        categorias:categoria_id ( id, nombre )
                    ),
                    usuario:cerrado_por ( id, nombre )
                `)
                .eq('sucursal_id', sucursalId)
                .eq('anio', anio)
                .eq('mes', mes)
                .eq('cerrado', true)
                .order('producto_id')

            if (err) throw err

            const transformado = (data || []).map(row => ({
                producto_id: row.producto_id,
                codigo: row.productos?.codigo || '—',
                nombre: row.productos?.nombre || '—',
                categoria: row.productos?.categorias?.nombre || '—',
                stock_inicial: row.stock_inicial,
                stock_final: row.stock_final,
                stock_sistema: row.stock_sistema,
                total_aumentos: row.total_aumentos,
                total_ventas: row.total_ventas,
                total_traspasos_salientes: row.total_traspasos_salientes,
                total_traspasos_entrantes: row.total_traspasos_entrantes,
                total_ajustes: row.total_ajustes,
                diferencia: row.stock_final - row.stock_sistema,
                observaciones: row.observaciones || '',
                cerrado: row.cerrado,
                cerrado_at: row.cerrado_at,
                cerrado_por_nombre: row.usuario?.nombre || '—',
            }))

            setBackup(transformado)
            return { success: true, backup: transformado }
        } catch (err) {
            console.error('Error cargando backup:', err)
            setError(err.message)
            return { success: false, error: err.message }
        } finally {
            setLoading(false)
        }
    }, [])

    return { backup, loading, error, cargarBackup }
}