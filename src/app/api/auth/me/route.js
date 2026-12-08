// src/app/api/auth/me/route.js
import { NextResponse } from 'next/server'
import { obtenerUsuarioAutenticado } from '@/lib/auth'
import { obtenerPermisosEfectivos } from '@/lib/permisos'

export async function GET() {
    console.time('me:auth')
    const auth = await obtenerUsuarioAutenticado()
    console.timeEnd('me:auth')
    if (!auth) {
        return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { usuario } = auth
    console.time('me:permisos')
    const permisos = await obtenerPermisosEfectivos(usuario.id, usuario.rol_id)
    console.timeEnd('me:permisos')
    const { clave, ...usuarioSafe } = usuario

    return NextResponse.json({
        usuario: usuarioSafe,
        rol: usuario.roles,
        permisos,
    })
}