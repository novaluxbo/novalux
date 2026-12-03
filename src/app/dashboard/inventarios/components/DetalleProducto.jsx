// src/app/dashboard/inventarios/components/DetalleProducto.jsx
'use client';

import { ArrowUp, ArrowDown, ArrowLeftRight, ArrowRightLeft, Settings, Calculator } from 'lucide-react';

const Item = ({ icon: Icon, label, value, color = 'text-emerald-900', bg = 'bg-white', ring = 'ring-emerald-200' }) => (
    <div className={`rounded-lg p-2 ${bg} ring-1 ${ring} flex items-start gap-2`}>
        <div className={`p-1 rounded-md ${color.replace('text-', 'bg-').replace('-700', '-100').replace('-800', '-100')} shrink-0`}>
            <Icon className={`w-3.5 h-3.5 ${color}`} />
        </div>
        <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-emerald-600 font-medium truncate">{label}</div>
            <div className={`text-sm font-bold ${color}`}>{value}</div>
        </div>
    </div>
);

export default function DetalleProducto({ producto, finalCalculado }) {
    const p = producto;
    const finalGuardado = Number(p.stock_final) || 0;
    const final = finalCalculado ?? finalGuardado;
    const ajustes = Number(p.total_ajustes) || 0;

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            <Item
                icon={ArrowUp}
                label="Aumentos"
                value={`+${p.total_aumentos ?? 0}`}
                color="text-emerald-700"
                bg="bg-emerald-50"
                ring="ring-emerald-200"
            />
            <Item
                icon={ArrowDown}
                label="Ventas"
                value={`-${p.total_ventas ?? 0}`}
                color="text-red-700"
                bg="bg-red-50"
                ring="ring-red-200"
            />
            <Item
                icon={ArrowRightLeft}
                label="Trasp. salientes"
                value={`-${p.total_traspasos_salientes ?? 0}`}
                color="text-orange-700"
                bg="bg-orange-50"
                ring="ring-orange-200"
            />
            <Item
                icon={ArrowLeftRight}
                label="Trasp. entrantes"
                value={`+${p.total_traspasos_entrantes ?? 0}`}
                color="text-blue-700"
                bg="bg-blue-50"
                ring="ring-blue-200"
            />
            <Item
                icon={Settings}
                label="Ajustes"
                value={`${ajustes > 0 ? '+' : ''}${ajustes}`}
                color="text-purple-700"
                bg="bg-purple-50"
                ring="ring-purple-200"
            />
            <Item
                icon={Calculator}
                label="Final calculado"
                value={final}
                color="text-amber-700"
                bg="bg-amber-50"
                ring="ring-amber-200"
            />
        </div>
    );
}