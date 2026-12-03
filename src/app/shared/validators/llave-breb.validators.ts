import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Reglas de formato de la llave Bre-B (spec bre-b-medio-pago, design §9: RN-05 a RN-08).
 * Copia de sub_afiliacionEmpresaFront (mismas reglas); el WS (LlaveBrebValidador) las repite y no confía en el front.
 */

/** Tipos de llave Bre-B; el valor es el que se envía y se guarda en `tipo_llave_breb`. */
export type TipoLlaveBreb = 'IDENTIFICACION' | 'CELULAR' | 'CORREO' | 'ALFANUMERICO';

/** Opciones del selector "Tipo de llave". */
export const TIPOS_LLAVE_BREB: { value: TipoLlaveBreb; label: string }[] = [
  { value: 'IDENTIFICACION', label: 'Número de identificación' },
  { value: 'CELULAR', label: 'Celular' },
  { value: 'CORREO', label: 'Correo electrónico' },
  { value: 'ALFANUMERICO', label: 'Alfanumérico' },
];

const LONGITUD_MAXIMA_LLAVE = 100;
const REGEX_CELULAR = /^3\d{9}$/;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_ALFANUMERICO = /^@\S+$/;
/** Caracteres de control, de formato (p. ej. espacio de ancho cero) y separadores Unicode: nunca válidos. */
const REGEX_CARACTERES_PROHIBIDOS = /[\p{Cc}\p{Cf}\p{Z}]/u;

/** Indica si el valor es uno de los cuatro tipos de llave. */
export function esTipoLlaveBreb(valor: string | null | undefined): valor is TipoLlaveBreb {
  const v = (valor ?? '').toString().trim();
  return TIPOS_LLAVE_BREB.some(t => t.value === v);
}

/** Valida el formato de la llave según su tipo. Para identificación, debe ser el documento del titular. */
export function esLlaveBrebValida(
  tipo: string | null | undefined,
  llave: string | null | undefined,
  documentoTitular: string | null | undefined
): boolean {
  const valor = (llave ?? '').toString().trim();
  if (
    !esTipoLlaveBreb(tipo) ||
    !valor ||
    valor.length > LONGITUD_MAXIMA_LLAVE ||
    REGEX_CARACTERES_PROHIBIDOS.test(valor)
  ) {
    return false;
  }
  switch (tipo) {
    case 'IDENTIFICACION': {
      const documento = (documentoTitular ?? '').toString().trim();
      return !!documento && documento === valor;
    }
    case 'CELULAR':
      return REGEX_CELULAR.test(valor);
    case 'CORREO':
      return REGEX_CORREO.test(valor);
    case 'ALFANUMERICO':
      return REGEX_ALFANUMERICO.test(valor);
  }
}

/**
 * Validador reactivo de la llave: marca `llaveBrebInvalida` según el tipo vigente.
 * Con la llave vacía no marca nada: la obligatoriedad la pone `Validators.required`.
 */
export function crearValidatorLlaveBreb(
  obtenerTipo: () => string | null | undefined,
  obtenerDocumentoTitular: () => string | null | undefined
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = (control.value ?? '').toString().trim();
    if (!valor) {
      return null;
    }
    return esLlaveBrebValida(obtenerTipo(), valor, obtenerDocumentoTitular())
      ? null
      : { llaveBrebInvalida: true };
  };
}

/** Mensaje en rojo debajo del campo cuando la llave no cumple el formato de su tipo. */
export function mensajeLlaveBrebInvalida(tipo: string | null | undefined): string {
  switch ((tipo ?? '').toString().trim()) {
    case 'CELULAR':
      return 'El celular debe empezar por 3 y tener 10 dígitos.';
    case 'CORREO':
      return 'El correo electrónico no es válido.';
    case 'ALFANUMERICO':
      return 'La llave debe empezar por @.';
    case 'IDENTIFICACION':
      return 'La llave debe ser el número de documento del trabajador.';
    default:
      return 'La llave Bre-B no es válida.';
  }
}
