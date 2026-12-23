import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Registro de llaves Bre-B desde el formulario público (QR).
 *
 * Los tipos de documento y de llave son los que acepta la API de validación de llaves Bre-B (Asopagos):
 *   documento: CC, CE, TI, PPT
 *   llave:    IDENTIFICACION (NRIC), CELULAR (M), CORREO (E), ALFANUMERICO (O)
 * Las mismas reglas las valida el backend (pqrBack: utils/llave_breb_utils.py): si cambian aquí,
 * cambiarlas también allá.
 */

/** Máximo que acepta la API de validación. */
export const LONGITUD_MAXIMA_LLAVE = 250;
export const LONGITUD_MAXIMA_NOMBRE = 150;

export type TipoDocumentoRegistro = 'CC' | 'CE' | 'TI' | 'PPT';

export const TIPO_DOCUMENTO_POR_DEFECTO: TipoDocumentoRegistro = 'CC';

export const TIPOS_DOCUMENTO_REGISTRO: { value: TipoDocumentoRegistro; label: string }[] = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'TI', label: 'Tarjeta de identidad' },
  { value: 'PPT', label: 'Permiso por Protección Temporal' },
];

export function nombreTipoDocumentoRegistro(tipo: unknown): string {
  return TIPOS_DOCUMENTO_REGISTRO.find(o => o.value === tipo)?.label ?? String(tipo ?? '');
}

/**
 * Cantidad de dígitos permitida por tipo de documento (Registraduría; la CE no tiene norma publicada).
 *   CC: 6 a 10 (las antiguas conservan su número; las nuevas son NUIP de 10).
 *   TI: NUIP de 10, o NIP de 11 de quienes se registraron antes de 2003.
 *   CE: Migración Colombia no publica la longitud; rango amplio a propósito.
 *   PPT: hoy máximo 7 dígitos y se prevé que llegue a 8 (Resolución 572 de 2022, MinSalud).
 */
export interface LongitudDocumento {
  min: number;
  max: number;
  /** Mensaje de error cuando el número no cumple el rango. */
  mensaje: string;
}

export const LONGITUD_DOCUMENTO: Record<TipoDocumentoRegistro, LongitudDocumento> = {
  CC: { min: 6, max: 10, mensaje: 'La cédula de ciudadanía debe tener entre 6 y 10 dígitos.' },
  CE: { min: 3, max: 10, mensaje: 'La cédula de extranjería debe tener entre 3 y 10 dígitos.' },
  TI: { min: 10, max: 11, mensaje: 'La tarjeta de identidad debe tener 10 u 11 dígitos.' },
  PPT: { min: 3, max: 8, mensaje: 'El Permiso por Protección Temporal debe tener entre 3 y 8 dígitos.' },
};

/** Rango cuando aún no hay tipo seleccionado: el más amplio de todos. */
const LONGITUD_DOCUMENTO_SIN_TIPO: LongitudDocumento = {
  min: 3,
  max: 11,
  mensaje: 'El número de documento debe tener entre 3 y 11 dígitos.',
};

export function longitudDocumentoRegistro(tipo: unknown): LongitudDocumento {
  return LONGITUD_DOCUMENTO[tipo as TipoDocumentoRegistro] ?? LONGITUD_DOCUMENTO_SIN_TIPO;
}

/** Número de documento: solo dígitos y longitud según el tipo de documento que devuelva `obtenerTipo`. */
export function validadorNumeroDocumento(obtenerTipo: () => unknown): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = (control.value ?? '').toString();
    if (!valor) return null; // de lo vacío se encarga required
    if (!/^[0-9]+$/.test(valor)) return { documentoNumerico: true };
    const { min, max } = longitudDocumentoRegistro(obtenerTipo());
    return valor.length < min || valor.length > max ? { longitudDocumento: { min, max } } : null;
  };
}

export type TipoLlaveRegistro = 'IDENTIFICACION' | 'CELULAR' | 'CORREO' | 'ALFANUMERICO';

/** Estados de validación para el filtro de la consulta interna. Hoy todo registro inicia en PENDIENTE. */
export const ESTADOS_VALIDACION_REGISTRO: { value: string; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'VALIDADA', label: 'Validada' },
  { value: 'RECHAZADA', label: 'Rechazada' },
  { value: 'ERROR', label: 'Error' },
];

export function nombreEstadoValidacionRegistro(estado: unknown): string {
  return ESTADOS_VALIDACION_REGISTRO.find(o => o.value === estado)?.label ?? String(estado ?? '');
}

export interface OpcionTipoLlaveRegistro {
  value: TipoLlaveRegistro;
  label: string;
  placeholder: string;
  ayuda: string;
  maxlength: number;
  /** Teclado sugerido en el celular. */
  inputmode: 'numeric' | 'email' | 'text';
  /** Texto corto del botón de selección en el formulario. */
  etiquetaCorta: string;
  /** Ícono (PrimeIcons) del botón de selección. */
  icono: string;
}

export const TIPOS_LLAVE_REGISTRO: OpcionTipoLlaveRegistro[] = [
  {
    value: 'IDENTIFICACION',
    label: 'Documento de identidad',
    etiquetaCorta: 'Documento',
    icono: 'pi-id-card',
    placeholder: 'Primero ingrese el número de documento',
    ayuda: 'Se toma del número de documento ingresado.',
    maxlength: LONGITUD_MAXIMA_LLAVE,
    inputmode: 'numeric',
  },
  {
    value: 'CELULAR',
    label: 'Celular',
    etiquetaCorta: 'Celular',
    icono: 'pi-mobile',
    placeholder: 'Ej: 3001234567',
    ayuda: '10 dígitos, debe iniciar por 3.',
    maxlength: 10,
    inputmode: 'numeric',
  },
  {
    value: 'CORREO',
    label: 'Correo',
    etiquetaCorta: 'Correo',
    icono: 'pi-envelope',
    placeholder: 'Ej: usuario@dominio.com',
    ayuda: 'Correo electrónico válido (usuario@dominio.com).',
    maxlength: LONGITUD_MAXIMA_LLAVE,
    inputmode: 'email',
  },
  {
    value: 'ALFANUMERICO',
    label: 'Alfanumérico',
    etiquetaCorta: 'Alfanumérica',
    icono: 'pi-at',
    placeholder: 'Ej: @mi.llave',
    ayuda: 'Debe iniciar obligatoriamente con @ (se agrega automáticamente) y no puede tener espacios.',
    maxlength: LONGITUD_MAXIMA_LLAVE,
    inputmode: 'text',
  },
];

export const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/;
const REGEX_LLAVE_IDENTIFICACION = /^[0-9]+$/;
const REGEX_LLAVE_CELULAR = /^3[0-9]{9}$/;
const REGEX_LLAVE_CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const REGEX_LLAVE_ALFANUMERICO = /^@\S+$/;
/**
 * Espacios de cualquier tipo, incluidos los invisibles (ancho cero, BOM) que suelen venir al copiar
 * desde un chat o un PDF. Ninguna llave puede tenerlos.
 */
const REGEX_ESPACIOS = /[\s​-‍⁠﻿]/;
const REGEX_ESPACIOS_GLOBAL = /[\s​-‍⁠﻿]+/g;

export function opcionTipoLlaveRegistro(tipo: unknown): OpcionTipoLlaveRegistro | undefined {
  return TIPOS_LLAVE_REGISTRO.find(o => o.value === tipo);
}

export function nombreTipoLlaveRegistro(tipo: unknown): string {
  return opcionTipoLlaveRegistro(tipo)?.label ?? String(tipo ?? '');
}

/** Deja un solo espacio entre palabras y quita los de los extremos. */
export function normalizarNombre(valor: unknown): string {
  return (valor ?? '').toString().trim().replace(/\s+/g, ' ');
}

/** Normaliza la llave como la guarda el backend: numéricas sin espacios, correo en minúsculas. */
export function normalizarLlaveRegistro(tipo: TipoLlaveRegistro | null, valor: unknown): string {
  const llave = (valor ?? '').toString().trim();
  if (tipo === 'CELULAR' || tipo === 'IDENTIFICACION') return llave.replace(/\s+/g, '');
  if (tipo === 'CORREO') return llave.toLowerCase();
  return llave;
}

/**
 * Limpia lo que el usuario escribe o pega en la llave, para que no pueda ingresar caracteres no permitidos.
 * Ningún tipo admite espacios: se quitan al escribir o pegar.
 *   - Documento de identidad: solo números.
 *   - Celular: solo números, el primero debe ser 3 y máximo 10 dígitos.
 *   - Correo: sin espacios (el formato lo cubre el validador).
 *   - Alfanumérico: sin espacios y siempre inicia con @ (se agrega si el usuario no lo escribe).
 */
export function limpiarLlaveAlEscribir(tipo: TipoLlaveRegistro | null, valor: unknown): string {
  const texto = (valor ?? '').toString().replace(REGEX_ESPACIOS_GLOBAL, '');
  if (tipo === 'IDENTIFICACION') return texto.replace(/\D/g, '');
  if (tipo === 'CELULAR') return texto.replace(/\D/g, '').replace(/^[^3]+/, '').slice(0, 10);
  if (tipo === 'ALFANUMERICO') {
    if (!texto) return '';
    return texto.startsWith('@') ? texto : '@' + texto;
  }
  return texto;
}

/** Nombres y apellidos: solo letras y al menos dos palabras. Vacío lo cubre `required`. */
export const validadorNombreCompleto: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const nombre = normalizarNombre(control.value);
  if (!nombre) return null;
  if (!REGEX_NOMBRE.test(nombre)) return { nombreCaracteres: true };
  if (nombre.split(' ').length < 2) return { nombreIncompleto: true };
  return null;
};

/**
 * Formato de la llave según el tipo. Vacía no marca error (lo cubre `required`).
 * Errores: llaveEspacios, llaveIdentificacion, llaveCelular, llaveCorreo, llaveAlfanumerico, maxlength.
 */
export function validadorLlaveRegistro(tipo: TipoLlaveRegistro | null): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const llave = normalizarLlaveRegistro(tipo, control.value);
    if (!llave || !tipo) return null;
    if (REGEX_ESPACIOS.test(llave)) return { llaveEspacios: true };
    if (llave.length > LONGITUD_MAXIMA_LLAVE) {
      return { maxlength: { requiredLength: LONGITUD_MAXIMA_LLAVE, actualLength: llave.length } };
    }
    switch (tipo) {
      case 'IDENTIFICACION':
        return REGEX_LLAVE_IDENTIFICACION.test(llave) ? null : { llaveIdentificacion: true };
      case 'CELULAR':
        return REGEX_LLAVE_CELULAR.test(llave) ? null : { llaveCelular: true };
      case 'CORREO':
        return REGEX_LLAVE_CORREO.test(llave) ? null : { llaveCorreo: true };
      case 'ALFANUMERICO':
        return REGEX_LLAVE_ALFANUMERICO.test(llave) ? null : { llaveAlfanumerico: true };
      default:
        return null;
    }
  };
}

export function mensajeErrorLlaveRegistro(errores: ValidationErrors | null | undefined): string | null {
  if (!errores) return null;
  if (errores['required']) return 'La llave es obligatoria.';
  if (errores['llaveEspacios']) return 'La llave no puede contener espacios.';
  if (errores['llaveIdentificacion']) return 'El documento de identidad debe ser numérico.';
  if (errores['llaveCelular']) return 'El celular debe tener 10 dígitos y empezar por 3.';
  if (errores['llaveCorreo']) return 'Ingrese un correo válido (ej: usuario@dominio.com).';
  if (errores['llaveAlfanumerico']) return 'La llave alfanumérica debe iniciar con @ seguido de la llave.';
  if (errores['maxlength']) return `La llave no puede tener más de ${LONGITUD_MAXIMA_LLAVE} caracteres.`;
  return null;
}
