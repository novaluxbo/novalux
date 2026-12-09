// src/app/dashboard/roles/components/RolesHeader.jsx
'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
    ShieldCheckIcon,
    ArrowLeftIcon,
} from '@heroicons/react/24/outline'

/**
 * Header reutilizable para el módulo de roles.
 *
 * Props:
 * - title: string
 * - subtitle: string
 * - chips: array de { icon, label, value }
 * - backHref: string | null (si se pasa, muestra botón volver)
 * - right: nodo opcional (para acciones a la derecha)
 */
export default function RolesHeader({ title, subtitle, chips = [], backHref = null, right = null }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="sticky top-0 z-30 bg-emerald-900 p-3 sm:p-4 rounded-xl shadow-md border border-emerald-800 border-l-4 border-l-amber-400"
        >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    {backHref ? (
                        <Link
                            href={backHref}
                            className="bg-emerald-800 border border-emerald-700 p-2 rounded-lg hover:bg-emerald-700 transition-colors shrink-0"
                            title="Volver"
                        >
                            <ArrowLeftIcon className="h-5 w-5 text-amber-400" />
                        </Link>
                    ) : (
                        <div className="bg-emerald-800 border border-emerald-700 p-2 rounded-lg shrink-0">
                            <ShieldCheckIcon className="h-6 w-6 text-amber-400" />
                        </div>
                    )}

                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-xl font-bold text-emerald-50 truncate">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="text-xs sm:text-sm text-emerald-300 mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {chips.map(({ icon: Icon, label, value }) => (
                        <div
                            key={label}
                            className="inline-flex items-center gap-1 bg-emerald-800 border border-emerald-700 px-3 py-1 rounded-full"
                        >
                            <Icon className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-emerald-300 text-xs font-medium">{label}:</span>
                            <span className="font-semibold text-emerald-50 text-xs">{value}</span>
                        </div>
                    ))}
                    {right}
                </div>
            </div>
        </motion.div>
    )
}