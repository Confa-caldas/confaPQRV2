import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Medio de pago Bre-B.
 *
 * Bre-B es una entidad más del catálogo (`codigo_entidad = 'BREB'`). Al elegirla se pide el tipo de llave y la
 * llave; al guardar se envían `tipoCuenta = 'BRE-B'`, `numeroCuenta` = la llave y `tipoLlaveBreb`.
 * Las mismas reglas las valida el WS (MedioPagoBreBUtil): si cambian aquí, cambiarlas también allá.
 * Este archivo es idéntico en afiliacion_empresa y confaPQRV2 (afiliación interna): mantenerlos iguales.
 */

/** Código de la entidad Bre-B en el catálogo de entidades bancarias. */
export const CODIGO_ENTIDAD_BREB = 'BREB';

/** Tipo de cuenta que se envía al guardar un medio de pago Bre-B. */
export const TIPO_CUENTA_BREB = 'BRE-B';

/** Longitud máxima de la llave (columna numero_cuenta). */
export const LONGITUD_MAXIMA_LLAVE_BREB = 100;

export type TipoLlaveBreB = 'IDENTIFICACION' | 'CELULAR' | 'CORREO' | 'ALFANUMERICO';

export interface OpcionTipoLlaveBreB {
  value: TipoLlaveBreB;
  label: string;
  placeholder: string;
  maxlength: number;
  /** Tipo de teclado sugerido en móviles. */
  inputmode: 'numeric' | 'email' | 'text';
}

export const TIPOS_LLAVE_BREB: OpcionTipoLlaveBreB[] = [
  {
    value: 'IDENTIFICACION',
    label: 'Número de identificación',
    placeholder: 'Número de documento del trabajador',
    maxlength: LONGITUD_MAXIMA_LLAVE_BREB,
    inputmode: 'text'
  },
  { value: 'CELULAR', label: 'Número de celular', placeholder: 'Ej: 3001234567', maxlength: 10, inputmode: 'numeric' },
  {
    value: 'CORREO',
    label: 'Correo electrónico',
    placeholder: 'Ej: nombre@correo.com',
    maxlength: LONGITUD_MAXIMA_LLAVE_BREB,
    inputmode: 'email'
  },
  {
    value: 'ALFANUMERICO',
    label: 'Alfanumérico',
    placeholder: 'Debe iniciar con @',
    maxlength: LONGITUD_MAXIMA_LLAVE_BREB,
    inputmode: 'text'
  }
];

const REGEX_CELULAR = /^3\d{9}$/;
const REGEX_CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const REGEX_ALFANUMERICO = /^@\S+$/;

/** True si la entidad del catálogo es Bre-B. */
export function esEntidadBreB(entidad: { codigo?: string | null } | null | undefined): boolean {
  return (entidad?.codigo ?? '').toString().trim().toUpperCase() === CODIGO_ENTIDAD_BREB;
}

/** True si el tipo de cuenta corresponde a Bre-B. */
export function esTipoCuentaBreB(tipoCuenta: unknown): boolean {
  return (tipoCuenta ?? '').toString().trim().toUpperCase() === TIPO_CUENTA_BREB;
}

/** Convierte el valor que llega del API o del formulario en un tipo de llave válido, o null. */
export function tipoLlaveBreBDesdeTexto(valor: unknown): TipoLlaveBreB | null {
  const v = (valor ?? '').toString().trim().toUpperCase();
  return TIPOS_LLAVE_BREB.some((t) => t.value === v) ? (v as TipoLlaveBreB) : null;
}

export function opcionTipoLlaveBreB(tipo: unknown): OpcionTipoLlaveBreB | undefined {
  const t = tipoLlaveBreBDesdeTexto(tipo);
  return t ? TIPOS_LLAVE_BREB.find((o) => o.value === t) : undefined;
}

/** Normaliza la llave como la guarda el WS: sin espacios a los lados, celular sin espacios, correo en minúsculas. */
export function normalizarLlaveBreB(tipo: TipoLlaveBreB | null, valor: unknown): string {
  const l = (valor ?? '').toString().trim();
  if (tipo === 'CELULAR') return l.replace(/\s+/g, '');
  if (tipo === 'CORREO') return l.toLowerCase();
  return l;
}

/**
 * Validador de formato de la llave según su tipo. Si está vacía no marca error (lo cubre `required`).
 * Errores: `llaveCelular`, `llaveCorreo`, `llaveAlfanumerico`, `maxlength`.
 * La llave de tipo identificación no se valida aquí: se precarga con el documento y no se edita.
 */
export function validadorLlaveBreB(tipo: TipoLlaveBreB | null): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const llave = normalizarLlaveBreB(tipo, control.value);
    if (!llave || !tipo) return null;
    if (llave.length > LONGITUD_MAXIMA_LLAVE_BREB) {
      return { maxlength: { requiredLength: LONGITUD_MAXIMA_LLAVE_BREB, actualLength: llave.length } };
    }
    switch (tipo) {
      case 'CELULAR':
        return REGEX_CELULAR.test(llave) ? null : { llaveCelular: true };
      case 'CORREO':
        return REGEX_CORREO.test(llave) ? null : { llaveCorreo: true };
      case 'ALFANUMERICO':
        return REGEX_ALFANUMERICO.test(llave) ? null : { llaveAlfanumerico: true };
      default:
        return null;
    }
  };
}

/** Mensaje para el usuario según el error de formato de la llave. */
export function mensajeErrorFormatoLlaveBreB(errores: ValidationErrors | null | undefined): string | null {
  if (!errores) return null;
  if (errores['llaveCelular']) return 'El celular debe tener 10 dígitos y empezar por 3.';
  if (errores['llaveCorreo']) return 'Ingrese un correo electrónico válido (ej: nombre@correo.com).';
  if (errores['llaveAlfanumerico']) return 'La llave alfanumérica debe empezar por @ y no puede tener espacios.';
  if (errores['maxlength']) return `La llave no puede tener más de ${LONGITUD_MAXIMA_LLAVE_BREB} caracteres.`;
  return null;
}

/** Nombres de los controles de Bre-B dentro del formulario de medio de pago. */
export interface ControlesLlaveBreB {
  tipoLlave: string;
  llave: string;
  confirmarLlave: string;
}

/**
 * Crea el validador de grupo de la confirmación de la llave: debe coincidir con la llave (el correo sin
 * distinguir mayúsculas). No aplica a la llave de tipo identificación, que no se confirma.
 * Error de grupo: `confirmacionLlaveBreB`.
 */
export function crearValidadorConfirmacionLlaveBreB(controles: ControlesLlaveBreB): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const g = control as FormGroup;
    const tipo = tipoLlaveBreBDesdeTexto(g.get(controles.tipoLlave)?.value);
    if (!tipo || tipo === 'IDENTIFICACION') return null;
    const llave = normalizarLlaveBreB(tipo, g.get(controles.llave)?.value);
    const conf = normalizarLlaveBreB(tipo, g.get(controles.confirmarLlave)?.value);
    if (!llave || !conf) return null;
    return llave === conf ? null : { confirmacionLlaveBreB: true };
  };
}
