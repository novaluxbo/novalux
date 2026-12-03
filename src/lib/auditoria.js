// src/lib/auditoria.js (versión debug — propaga error)
import { createClient } from '@/lib/supabase/server'

export async function registrarAuditoria({
    tablaAfectada,
    registroId,
    accion,
    datosAnteriores = null,
    datosNuevos = null,
    motivo = null,
    usuarioId = null,
}) {
    const supabase = await createClient()

    const payload = {
        tabla_afectada: tablaAfectada,
        registro_id: registroId,
        accion,
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
        motivo,
        usuario_id: usuarioId,
        fecha_evento: new Date().toISOString(),
        created_at: new Date().toISOString(),
    }

    console.log('🔍 [auditoria] Intentando insertar:', payload)

    const { data, error } = await supabase
        .from('auditoria')
        .insert(payload)
        .select()

    if (error) {
        console.error('❌ [auditoria] Error:', error)
        throw new Error(`Error auditoría: ${error.message}`)
    }

    console.log('✅ [auditoria] Registrada:', data)
    return { success: true, data }
}