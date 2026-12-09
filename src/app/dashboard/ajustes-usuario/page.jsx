// src/app/dashboard/ajustes-usuario/page.jsx
'use client';

import Header from './components/Header';
import MiCuenta from './components/MiCuenta';
import CambiarPassword from './components/CambiarPassword';

export default function AjustesUsuario() {
    return (
        <div className="min-h-screen bg-gray-50 p-3">
            <div className="max-w-7xl mx-auto">
                <Header />
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <MiCuenta />
                    <CambiarPassword />
                </div>
            </div>
        </div>
    );
}