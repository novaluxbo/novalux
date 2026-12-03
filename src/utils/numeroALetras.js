// src/utils/numeroALetras.js
const UNIDADES = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
const DECENAS = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const ESPECIALES = {
    10: 'DIEZ', 11: 'ONCE', 12: 'DOCE', 13: 'TRECE', 14: 'CATORCE', 15: 'QUINCE',
    16: 'DIECISÉIS', 17: 'DIECISIETE', 18: 'DIECIOCHO', 19: 'DIECINUEVE',
    20: 'VEINTE', 21: 'VEINTIUNO', 22: 'VEINTIDÓS', 23: 'VEINTITRÉS',
    24: 'VEINTICUATRO', 25: 'VEINTICINCO', 26: 'VEINTISÉIS', 27: 'VEINTISIETE',
    28: 'VEINTIOCHO', 29: 'VEINTINUEVE',
};
const CENTENAS = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

function convertirGrupo(n) {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    let texto = '';
    const centena = Math.floor(n / 100);
    const resto = n % 100;

    if (centena > 0) texto += CENTENAS[centena] + ' ';

    if (resto > 0) {
        if (ESPECIALES[resto]) {
            texto += ESPECIALES[resto];
        } else {
            const dec = Math.floor(resto / 10);
            const uni = resto % 10;
            texto += DECENAS[dec];
            if (uni > 0) texto += ' Y ' + UNIDADES[uni];
        }
    }
    return texto.trim();
}

function convertirEntero(n) {
    if (n === 0) return 'CERO';
    if (n < 1000) return convertirGrupo(n);

    let texto = '';
    const millones = Math.floor(n / 1000000);
    const miles = Math.floor((n % 1000000) / 1000);
    const resto = n % 1000;

    if (millones > 0) {
        texto += millones === 1 ? 'UN MILLÓN' : convertirGrupo(millones) + ' MILLONES';
    }
    if (miles > 0) {
        texto += (texto ? ' ' : '') + (miles === 1 ? 'MIL' : convertirGrupo(miles) + ' MIL');
    }
    if (resto > 0) {
        texto += (texto ? ' ' : '') + convertirGrupo(resto);
    }
    return texto.trim();
}

/**
 * Convierte un número a letras con formato "Bs. ... 00/100 bolivianos"
 * Ej: 3545.00 → "Bs. Tres mil quinientos cuarenta y cinco 00/100 bolivianos"
 */
export function numeroALetras(monto) {
    const num = Number(monto) || 0;
    const entero = Math.floor(num);
    const centavos = Math.round((num - entero) * 100);
    const centavosStr = String(centavos).padStart(2, '0');
    const letras = convertirEntero(entero);
    return `Bs. ${letras.charAt(0) + letras.slice(1).toLowerCase()} ${centavosStr}/100 bolivianos`;
}