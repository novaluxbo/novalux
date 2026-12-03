// src/app/dashboard/ventas/hooks/useReciboVenta.js
import { useCallback, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import toast from 'react-hot-toast';

export function useReciboVenta() {
    const reciboRef = useRef(null);
    const [descargando, setDescargando] = useState(false);

    const descargarPng = useCallback(async (nombreArchivo = 'recibo.png') => {
        if (!reciboRef.current) {
            toast.error('No hay recibo para descargar');
            return;
        }
        setDescargando(true);
        try {
            const dataUrl = await toPng(reciboRef.current, {
                cacheBust: true,
                pixelRatio: 3,          // mayor resolución
                backgroundColor: '#ffffff',
                width: reciboRef.current.offsetWidth,
                height: reciboRef.current.offsetHeight,
            });

            const link = document.createElement('a');
            link.download = nombreArchivo;
            link.href = dataUrl;
            link.click();
            toast.success('Recibo descargado');
        } catch (err) {
            console.error('Error generando PNG:', err);
            toast.error('No se pudo descargar el recibo');
        } finally {
            setDescargando(false);
        }
    }, []);

    return { reciboRef, descargando, descargarPng };
}