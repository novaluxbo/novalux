// src/app/api/auth/me/route.js
import { NextResponse } from 'next/server'
import { obtenerUsuarioAutenticado } from '@/lib/auth'
import { obtenerPermisosEfectivos } from '@/lib/permisos'

export async function GET() {
    const auth = await obtenerUsuarioAutenticado()

    if (!auth) {
        return NextResponse.json(
            { error: 'No autenticado' },
            { status: 401 }
        )
    }

    const { usuario } = auth
    const permisos = await obtenerPermisosEfectivos(usuario.id)

    const { clave, ...usuarioSafe } = usuario

    return NextResponse.json({
        usuario: usuarioSafe,
        rol: usuario.roles,
        permisos,
    })
}