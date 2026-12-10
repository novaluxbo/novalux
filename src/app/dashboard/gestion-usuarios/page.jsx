// src/app/dashboard/gestion-usuarios/page.jsx
'use client';

import { useState } from 'react';
import { useUsuarios } from '@/hooks/data/useUsuarios';
import { useSucursal } from '@/contexts/SucursalContext';
import UsuariosTable from './components/UsuariosTable';
import Header from './components/Header';
import NuevoUsuarioVista from './components/NuevoUsuarioVista';
import EditarUsuario from './components/EditarUsuario';

export default function GestionUsuarios() {
    const [vistaActual, setVistaActual] = useState('lista');
    const [usuarioEditando, setUsuarioEditando] = useState(null);

    const { usuarios, loading, crearUsuario, actualizarUsuario } = useUsuarios();

    // Sucursal desde el contexto (antes: listener de localStorage → recargas extra)
    const { sucursalSeleccionada } = useSucursal();
    const sucursalSeleccionadaId = sucursalSeleccionada?.id;

    const handleNuevoUsuario = () => setVistaActual('nuevo');

    const handleEditarUsuario = (usuario) => {
        setUsuarioEditando(usuario);
        setVistaActual('editar');
    };

    // crearUsuario / actualizarUsuario ya actualizan la lista: no hace falta volver a pedirla
    const handleVolverALista = () => {
        setVistaActual('lista');
        setUsuarioEditando(null);
    };

    const renderVista = () => {
        switch (vistaActual) {
            case 'nuevo':
                return (
                    <NuevoUsuarioVista
                        onCancelar={handleVolverALista}
                        onUsuarioCreado={handleVolverALista}
                        crearUsuario={crearUsuario}
                    />
                );
            case 'editar':
                return (
                    <EditarUsuario
                        usuario={usuarioEditando}
                        onCancelar={handleVolverALista}
                        onUsuarioActualizado={handleVolverALista}
                        actualizarUsuario={actualizarUsuario}
                    />
                );
            default:
                return (
                    <UsuariosTable
                        usuarios={usuarios}
                        loading={loading}
                        onEditarUsuario={handleEditarUsuario}
                        sucursalSeleccionada={sucursalSeleccionada}
                        sucursalSeleccionadaId={sucursalSeleccionadaId}
                    />
                );
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-3">
            <div className="max-w-[1600px] w-full mx-auto">
                <Header onNuevoUsuario={handleNuevoUsuario} />
                <div className="w-full">
                    {renderVista()}
                </div>
            </div>
        </div>
    );
}
