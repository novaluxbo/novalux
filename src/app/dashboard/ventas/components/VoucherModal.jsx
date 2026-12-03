'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Download, Upload, Loader2, AlertCircle, RotateCcw, RotateCw, ImagePlus } from 'lucide-react';
import { useCloudinaryUpload } from '../hooks/useCloudinaryUpload';
import ComprobanteUpload from './ComprobanteUpload';

const CLOUDINARY_RE = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:(?:[^/]+\/)*?)?(v\d+\/.+)$/;

function extraerBase(url) {
    const m = url.match(CLOUDINARY_RE);
    if (!m) return null;
    return { prefijo: m[1], versionYPath: m[2] };
}

function aplicarRotacion(url, grados) {
    const base = extraerBase(url);
    if (!base) return url;
    const g = ((grados % 360) + 360) % 360;
    if (g === 0) return `${base.prefijo}${base.versionYPath}`;
    return `${base.prefijo}a_${g}/${base.versionYPath}`;
}

function rotacionDeUrl(url) {
    const m = url?.match(/\/a_(\d{1,3})\//);
    return m ? parseInt(m[1], 10) % 360 : 0;
}

export default function VoucherModal({ abierto, venta, onCerrar, onVoucherChange }) {
    const inputRef = useRef(null);
    const { subir, subiendo, progreso, error, reset } = useCloudinaryUpload();

    const [rotacion, setRotacion] = useState(0);
    const [guardandoRot, setGuardandoRot] = useState(false);
    const debounceRef = useRef(null);

    const url = venta?.comprobante_url || null;
    const tieneImagen = !!url;

    const rotacionUrl = rotacionDeUrl(url);
    const rotacionVisual = ((rotacion - rotacionUrl) % 360 + 360) % 360;

    useEffect(() => {
        if (!abierto) return;
        const inicial = rotacionDeUrl(url);
        setRotacion(inicial);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [abierto]);

    useEffect(() => {
        if (!abierto || !url) return;
        if (rotacion === rotacionUrl) return;

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(async () => {
            const nuevaUrl = aplicarRotacion(url, rotacion);
            setGuardandoRot(true);
            try {
                await onVoucherChange?.({ url: nuevaUrl });
            } finally {
                setGuardandoRot(false);
            }
        }, 800);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [rotacion, abierto, url, onVoucherChange]);

    const handleFile = async (file) => {
        if (!file) return;
        try {
            const res = await subir(file);
            setRotacion(0);
            onVoucherChange?.({ url: res.url });
        } catch { /* error ya seteado en el hook */ }
    };

    const onInputChange = (e) => {
        const f = e.target.files?.[0];
        if (f) handleFile(f);
        e.target.value = '';
    };

    // Para el caso "sin imagen", ComprobanteUpload devuelve { url, publicId } o null
    const handleUploadChange = (value) => {
        if (!value) return;
        const nuevaUrl = typeof value === 'string' ? value : value?.url;
        if (nuevaUrl) {
            setRotacion(0);
            onVoucherChange?.({ url: nuevaUrl });
        }
    };

    if (!abierto || !venta) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onCerrar}
                className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.95, y: 10 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.95, y: 10 }}
                    transition={{ duration: 0.18 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-emerald-200"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-2 border-b border-emerald-200 bg-emerald-50">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-emerald-900">
                                {tieneImagen ? 'Comprobante' : 'Subir comprobante'}
                            </h3>

                            {tieneImagen && (
                                <div className="flex items-center gap-0.5 ml-1">
                                    <button
                                        type="button"
                                        onClick={() => setRotacion((r) => (r - 90 + 360) % 360)}
                                        disabled={subiendo || guardandoRot}
                                        className="p-1.5 rounded-full text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRotacion((r) => (r + 90) % 360)}
                                        disabled={subiendo || guardandoRot}
                                        className="p-1.5 rounded-full text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                                    >
                                        <RotateCw className="w-4 h-4" />
                                    </button>
                                    {guardandoRot && (
                                        <Loader2 className="w-3.5 h-3.5 text-emerald-700 animate-spin ml-1" />
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-1">
                            {tieneImagen && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => inputRef.current?.click()}
                                        disabled={subiendo}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-800 border border-emerald-300 rounded hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                                    >
                                        {subiendo ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                {progreso}%
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-3.5 h-3.5" />
                                                Cambiar imagen
                                            </>
                                        )}
                                    </button>
                                    <a
                                        href={url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-1.5 rounded-full text-emerald-800 hover:bg-emerald-100 transition-colors"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                    <a
                                        href={url}
                                        download
                                        className="p-1.5 rounded-full text-emerald-800 hover:bg-emerald-100 transition-colors"
                                    >
                                        <Download className="w-4 h-4" />
                                    </a>
                                </>
                            )}
                            <button
                                onClick={onCerrar}
                                className="p-1.5 rounded-full text-emerald-800 hover:bg-emerald-100 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Error de subida (solo en modo cambiar imagen) */}
                    {error && (
                        <div className="flex items-center gap-1.5 text-xs text-red-600 px-4 py-2 bg-red-50 border-b border-red-100">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {error}
                            <button onClick={reset} className="ml-auto underline">cerrar</button>
                        </div>
                    )}

                    {/* Cuerpo */}
                    <div className="flex-1 overflow-auto bg-emerald-50/40 flex items-center justify-center p-2 relative">
                        {tieneImagen ? (
                            <>
                                <img
                                    src={url}
                                    alt="Comprobante de venta"
                                    style={{ transform: `rotate(${rotacionVisual}deg)` }}
                                    className="max-w-full max-h-[80vh] object-contain rounded transition-transform duration-200"
                                />
                                {subiendo && (
                                    <div className="absolute inset-0 bg-white/60 flex flex-col items-center justify-center gap-2">
                                        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                                        <p className="text-sm text-emerald-800 font-medium">
                                            Subiendo... {progreso}%
                                        </p>
                                        <div className="w-48 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                                            <motion.div
                                                className="h-full bg-emerald-500"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${progreso}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="w-full max-w-md p-4">
                                <div className="flex flex-col items-center text-center mb-3">
                                    <ImagePlus className="w-10 h-10 text-emerald-400 mb-2" />
                                    <p className="text-sm text-emerald-900 font-medium">
                                        Esta venta no tiene comprobante
                                    </p>
                                    <p className="text-xs text-emerald-700 mt-0.5">
                                        Subí la imagen ahora para completarla.
                                    </p>
                                </div>
                                <ComprobanteUpload
                                    value={null}
                                    onChange={handleUploadChange}
                                />
                            </div>
                        )}
                    </div>

                    {/* Input oculto (solo modo cambiar imagen) */}
                    {tieneImagen && (
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                            onChange={onInputChange}
                            className="hidden"
                        />
                    )}
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}