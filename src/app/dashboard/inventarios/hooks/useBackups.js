// src/app/dashboard/inventarios/hooks/useBackups.js
import { useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export function useBackups() {
    const [backups, setBackups] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const cargarBackups = useCallback(async ({ anio, mes, sucursalId }) => {
        setLoading(true)
        setError(null)
        try {
            const { data, error: err } = await supabase
                .from('inventarios_mensuales')
                .select(`
                    id,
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
                    origen,
                    nombre,
                    backup_origen_id,
                    created_at,
                    productos:producto_id (
                        id, codigo, nombre,
                        categorias:categoria_id ( id, nombre )
                    )
                `)
                .eq('sucursal_id', sucursalId)
                .eq('anio', anio)
                .eq('mes', mes)
                .order('producto_id')
                .order('origen')
                .order('backup_origen_id', { nullsFirst: true })

            if (err) throw err

            const transformado = (data || []).map(row => ({
                id: row.id,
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
                origen: row.origen,
                nombre_backup: row.nombre || '',
                backup_origen_id: row.backup_origen_id,
                es_subcopia: row.backup_origen_id !== null,
                created_at: row.created_at,
            }))

            setBackups(transformado)
            return { success: true, backups: transformado }
        } catch (err) {
            console.error('Error cargando backups:', err)
            setError(err.message)
            return { success: false, error: err.message }
        } finally {
            setLoading(false)
        }
    }, [])

    const renombrarBackup = useCallback(async (id, nombre) => {
        try {
            const { error: err } = await supabase
                .from('inventarios_mensuales')
                .update({ nombre })
                .eq('id', id)
            if (err) throw err
            setBackups(prev => prev.map(b => b.id === id ? { ...b, nombre_backup: nombre } : b))
            return { success: true }
        } catch (err) {
            console.error('Error renombrando backup:', err)
            return { success: false, error: err.message }
        }
    }, [])

    const eliminarBackup = useCallback(async (id) => {
        try {
            const { error: err } = await supabase
                .from('inventarios_mensuales')
                .delete()
                .eq('id', id)
            if (err) throw err
            setBackups(prev => prev.filter(b => b.id !== id))
            return { success: true }
        } catch (err) {
            console.error('Error eliminando backup:', err)
            return { success: false, error: err.message }
        }
    }, [])

    return {
        backups,
        loading,
        error,
        cargarBackups,
        renombrarBackup,
        eliminarBackup,
    }
}