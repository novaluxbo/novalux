// src/app/dashboard/ventas/components/FiltrosVentas.jsx
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Filter, RotateCcw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient()

const inputClass =
    'px-2.5 py-1.5 bg-emerald-800 border border-emerald-700 rounded-lg text-xs text-emerald-50 placeholder-emerald-400 focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400 transition-colors';

const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function rangoMesUTC(anio, mesIdx) {
    const inicio = new Date(Date.UTC(anio, mesIdx, 1, 4, 0, 0, 0));
    const fin = new Date(Date.UTC(anio, mesIdx + 1, 1, 3, 59, 59, 999));
    return {
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
    };
}

export default function FiltrosVentas({
    filtros,
    setFiltros,
    resetFiltros,
    totales,
}) {
    const [categorias, setCategorias] = useState([]);
    const [vendedores, setVendedores] = useState([]);

    const [mesActual, setMesActual] = useState(() => {
        const hoy = new Date();
        return { anio: hoy.getFullYear(), mes: hoy.getMonth() };
    });

    useEffect(() => {
        (async () => {
            const [{ data: cats }, { data: users }] = await Promise.all([
                supabase.from('categorias').select('id, nombre').eq('activo', true).order('nombre'),
                supabase.from('usuarios').select('id, nombre, activo').eq('activo', true).order('nombre'),
            ]);
            setCategorias(cats || []);
            setVendedores(users || []);
        })();
    }, []);

    // Sincroniza el mes mostrado en el selector con filtros.fechaInicio.
    useEffect(() => {
        if (filtros.fechaInicio) {
            const d = new Date(filtros.fechaInicio);
            setMesActual({ anio: d.getUTCFullYear(), mes: d.getUTCMonth() });
        }
    }, [filtros.fechaInicio]);

    const aplicarMes = (anio, mesIdx) => {
        const rango = rangoMesUTC(anio, mesIdx);
        setFiltros({ ...rango });
    };

    const irMesAnterior = () => {
        const nuevo = mesActual.mes === 0
            ? { anio: mesActual.anio - 1, mes: 11 }
            : { anio: mesActual.anio, mes: mesActual.mes - 1 };
        setMesActual(nuevo);
        aplicarMes(nuevo.anio, nuevo.mes);
    };

    const irMesSiguiente = () => {
        const nuevo = mesActual.mes === 11
            ? { anio: mesActual.anio + 1, mes: 0 }
            : { anio: mesActual.anio, mes: mesActual.mes + 1 };
        setMesActual(nuevo);
        aplicarMes(nuevo.anio, nuevo.mes);
    };

    const esMesActual = (() => {
        const hoy = new Date();
        return mesActual.anio === hoy.getFullYear() && mesActual.mes === hoy.getMonth();
    })();

    const hayFiltros = useMemo(() => {
        // ¿El mes seleccionado es distinto al mes actual?
        const hoy = new Date();
        const mesDistinto =
            mesActual.anio !== hoy.getFullYear() ||
            mesActual.mes !== hoy.getMonth();

        return !!(
            filtros.texto ||
            filtros.categoriaId ||
            filtros.vendedorId ||
            filtros.clienteId ||
            filtros.tipoCliente ||
            filtros.metodoPago ||
            filtros.estado !== 'activa' ||
            mesDistinto
        );
    }, [filtros, mesActual]);

    const mostrarSoloActivas = filtros.estado === 'activa';
    const toggleActivas = () => {
        setFiltros({ estado: mostrarSoloActivas ? '' : 'activa' });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-900 p-2 sm:p-3 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400"
        >
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-medium text-emerald-300">Filtros</span>
                </div>

                {/* Selector de mes */}
                <div className="flex items-center gap-1 bg-emerald-800 border border-emerald-700 rounded-lg px-1">
                    <button
                        onClick={irMesAnterior}
                        className="p-1 text-emerald-400 hover:text-emerald-50 hover:bg-emerald-700 rounded transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-medium text-emerald-50 capitalize min-w-[110px] text-center select-none">
                        {MESES[mesActual.mes]} {mesActual.anio}
                    </span>
                    <button
                        onClick={irMesSiguiente}
                        disabled={esMesActual}
                        className="p-1 text-emerald-400 hover:text-emerald-50 hover:bg-emerald-700 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Buscador */}
                <input
                    type="text"
                    placeholder="Producto / cliente..."
                    value={filtros.texto}
                    onChange={(e) => setFiltros({ texto: e.target.value })}
                    className={`${inputClass} w-44`}
                />

                <select
                    value={filtros.categoriaId}
                    onChange={(e) => setFiltros({ categoriaId: e.target.value })}
                    className={inputClass}
                >
                    <option value="">Categorías</option>
                    {categorias.map((c) => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                </select>

                <select
                    value={filtros.vendedorId}
                    onChange={(e) => setFiltros({ vendedorId: e.target.value })}
                    className={inputClass}
                >
                    <option value="">Vendedores</option>
                    {vendedores.map((u) => (
                        <option key={u.id} value={u.id}>{u.nombre}</option>
                    ))}
                </select>

                <select
                    value={filtros.tipoCliente}
                    onChange={(e) => setFiltros({ tipoCliente: e.target.value })}
                    className={inputClass}
                >
                    <option value="">Tipo cliente</option>
                    <option value="Cliente Final">Cliente Final</option>
                    <option value="Mayorista">Mayorista</option>
                </select>

                {/* Botón Limpiar: aparece si hay filtros activos O si el mes es distinto al actual */}
                {hayFiltros && (
                    <button
                        onClick={resetFiltros}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-red-950 border border-red-800 text-red-300 rounded-lg hover:bg-red-900 transition-colors"
                    >
                        <RotateCcw className="w-3 h-3" />
                        Limpiar
                    </button>
                )}

                <div className="ml-auto flex items-center gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none pl-2 border-l border-emerald-700">
                        <input
                            type="checkbox"
                            checked={mostrarSoloActivas}
                            onChange={toggleActivas}
                            className="sr-only"
                        />
                        <div
                            className={`w-8 h-4 rounded-full relative transition-colors duration-200 ${mostrarSoloActivas ? 'bg-amber-400' : 'bg-emerald-700'
                                }`}
                        >
                            <div
                                className={`absolute top-[2px] left-[2px] w-3 h-3 bg-white rounded-full shadow transition-transform duration-200 ${mostrarSoloActivas ? 'translate-x-4' : ''
                                    }`}
                            />
                        </div>
                        <span className="text-xs text-emerald-200">
                            {mostrarSoloActivas ? 'Solo activas' : 'Todas'}
                        </span>
                    </label>
                </div>
            </div>

            {totales && (
                <div className="mt-2 pt-2 border-t border-emerald-700 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-emerald-300">
                    <span>Mostrando: <b className="text-amber-400">{totales.count}</b> ventas</span>
                    <span>Activas: <b className="text-emerald-200">{totales.countActivas}</b></span>
                    <span>Anuladas: <b className="text-red-400">{totales.countAnuladas}</b></span>
                    <span>Total activas: <b className="text-amber-300">Bs. {totales.montoTotal.toFixed(2)}</b></span>
                    <span>Depositado: <b className="text-emerald-200">Bs. {totales.depositado.toFixed(2)}</b></span>
                    <span>Pendiente: <b className="text-amber-400">Bs. {totales.noDepositado.toFixed(2)}</b></span>
                </div>
            )}
        </motion.div>
    );
}