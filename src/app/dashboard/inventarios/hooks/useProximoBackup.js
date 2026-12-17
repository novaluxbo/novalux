// src/app/dashboard/inventarios/hooks/useProximoBackup.js
import { useEffect, useState } from 'react';

// Cron configurado: '0 6 1 * *' (6 AM UTC del día 1 de cada mes)
const CRON_HORA_UTC = 6;
const CRON_MINUTO_UTC = 0;

export function useProximoBackup() {
    const [restante, setRestante] = useState(null);

    useEffect(() => {
        const calcular = () => {
            const ahora = new Date();
            let proximo = new Date(Date.UTC(
                ahora.getUTCFullYear(),
                ahora.getUTCMonth(),
                1,
                CRON_HORA_UTC,
                CRON_MINUTO_UTC,
                0
            ));
            if (proximo <= ahora) {
                proximo = new Date(Date.UTC(
                    ahora.getUTCFullYear(),
                    ahora.getUTCMonth() + 1,
                    1,
                    CRON_HORA_UTC,
                    CRON_MINUTO_UTC,
                    0
                ));
            }
            const diff = proximo - ahora;
            const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
            const horas = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const segundos = Math.floor((diff % (1000 * 60)) / 1000);
            setRestante({ dias, horas, minutos, segundos });
        };
        calcular();
        const interval = setInterval(calcular, 1000); // cada segundo
        return () => clearInterval(interval);
    }, []);

    return restante;
}