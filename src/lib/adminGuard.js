// src/lib/adminGuard.js
import { NextResponse } from 'next/server'
import { obtenerUsuarioAutenticado } from '@/lib/auth'

// Devuelve { usuario } si quien llama es administrador activo, o { error: Response }
export async function exigirAdmin() {
    const auth = await obtenerUsuarioAutenticado()
    if (!auth) {
        return { error: NextResponse.json({ error: 'No autenticado' }, { status: 401 }) }
    }
    if (auth.usuario.roles?.nombre?.toLowerCase() !== 'admin') {
        return { error: NextResponse.json({ error: 'No autorizado' }, { status: 403 }) }
    }
    return { usuario: auth.usuario }
}
