/**
 * Validación en línea de la llave Bre-B (spec bre-b-medio-pago, F4: design §13, RQ-17 a RQ-21, RQ-24).
 * Funciones puras: el componente solo guarda el estado y las llama, así se prueban sin montar el formulario.
 *
 * Cada resultado queda atado a una "huella" (tipo, llave y titular). Si el usuario cambia cualquiera de
 * esos datos, la validación anterior deja de valer (RN-12) y no hay comprobante para guardar (RQ-19).
 * Los mensajes son fijos: nunca se muestra lo que devuelva el servicio sobre el titular (RN-11).
 */

export type EstadoValidacionLlaveBreb =
  | 'SIN_VALIDAR'
  | 'VALIDANDO'
  | 'VALIDADA'
  | 'NO_VALIDA'
  | 'NO_DISPONIBLE'
  | 'DOCUMENTO_NO_SOPORTADO'
  | 'LIMITE_INTENTOS';

/** Datos que identifican una consulta: la llave y su titular (el trabajador, RN-04). */
export interface DatosLlaveBreb {
  tipoLlave: string | null | undefined;
  llave: string | null | undefined;
  tipoDocumento: string | null | undefined;
  numeroDocumento: string | null | undefined;
}

export interface ValidacionLlaveBreb {
  estado: EstadoValidacionLlaveBreb;
  mensaje?: string;
  comprobante?: string;
  huella?: string;
}

/** Lo que responde el WS en `POST /afiliacion/breb/validar-llave`. */
export interface RespuestaValidacionLlaveBreb {
  valida?: boolean;
  motivo?: string;
  mensaje?: string;
  comprobante?: string;
  venceEn?: string;
}

/** Tipos de documento que Asopagos puede validar (RN-13a). */
export const TIPOS_DOCUMENTO_VALIDABLES_BREB = ['CC', 'CE', 'TI', 'RC'];

export const MENSAJES_VALIDACION_LLAVE_BREB: Record<EstadoValidacionLlaveBreb, string> = {
  SIN_VALIDAR: 'La llave se valida al terminar de ingresarla.',
  VALIDANDO: 'Validando la llave…',
  VALIDADA: 'Llave validada.',
  NO_VALIDA: '¡Lo sentimos! No encontramos esta llave o no está disponible',
  NO_DISPONIBLE:
    'La validación de la llave no está disponible en este momento. Intente más tarde o elija otro medio de pago',
  DOCUMENTO_NO_SOPORTADO:
    'Para este tipo de documento la llave Bre-B no se puede validar. Elija otra entidad o efectivo',
  LIMITE_INTENTOS: 'Superó el número de intentos de validación. Espere unos minutos antes de intentarlo de nuevo'
};

export const VALIDACION_LLAVE_BREB_INICIAL: ValidacionLlaveBreb = { estado: 'SIN_VALIDAR' };

const texto = (v: unknown): string => (v ?? '').toString().trim();

const crear = (estado: EstadoValidacionLlaveBreb, huella: string, comprobante?: string): ValidacionLlaveBreb => ({
  estado,
  mensaje: MENSAJES_VALIDACION_LLAVE_BREB[estado],
  huella,
  ...(comprobante ? { comprobante } : {})
});

/** Huella de la consulta: cambia si cambia el tipo, la llave o el titular. */
export function huellaLlaveBreb(d: DatosLlaveBreb): string {
  return [texto(d.tipoLlave).toUpperCase(), texto(d.llave), texto(d.tipoDocumento).toUpperCase(),
    texto(d.numeroDocumento)].join('|');
}

/** Asopagos solo valida titulares con CC, CE, TI o RC (RQ-24). */
export function documentoValidableBreb(tipoDocumento: string | null | undefined): boolean {
  return TIPOS_DOCUMENTO_VALIDABLES_BREB.includes(texto(tipoDocumento).toUpperCase());
}

/** La validación anterior solo vale para los mismos datos (RN-12). */
export function validacionVigente(v: ValidacionLlaveBreb | null | undefined, d: DatosLlaveBreb): ValidacionLlaveBreb {
  if (!v || !v.huella || v.huella !== huellaLlaveBreb(d)) {
    return VALIDACION_LLAVE_BREB_INICIAL;
  }
  return v;
}

/**
 * Si hay que consultar: formato válido y confirmación correcta (`formatoListo`), llave y titular con
 * valor, y sin un resultado vigente para los mismos datos. Solo se reintenta lo que no estuvo disponible.
 */
export function debeValidarLlaveBreb(
  v: ValidacionLlaveBreb | null | undefined,
  d: DatosLlaveBreb,
  formatoListo: boolean
): boolean {
  if (!formatoListo || !texto(d.tipoLlave) || !texto(d.llave) || !texto(d.numeroDocumento)) {
    return false;
  }
  const vigente = validacionVigente(v, d);
  return vigente.estado === 'SIN_VALIDAR' || vigente.estado === 'NO_DISPONIBLE';
}

export function validacionEnCurso(huella: string): ValidacionLlaveBreb {
  return crear('VALIDANDO', huella);
}

export function validacionDocumentoNoSoportado(huella: string): ValidacionLlaveBreb {
  return crear('DOCUMENTO_NO_SOPORTADO', huella);
}

const ESTADOS_POR_MOTIVO: Record<string, EstadoValidacionLlaveBreb> = {
  NO_VALIDA: 'NO_VALIDA',
  LIMITE_INTENTOS: 'LIMITE_INTENTOS',
  DOCUMENTO_NO_SOPORTADO: 'DOCUMENTO_NO_SOPORTADO',
  NO_DISPONIBLE: 'NO_DISPONIBLE'
};

/** Traduce la respuesta del WS. Los mensajes son siempre los propios (RN-11). */
export function validacionDesdeRespuesta(
  r: RespuestaValidacionLlaveBreb | null | undefined,
  huella: string
): ValidacionLlaveBreb {
  if (r?.valida === true) {
    const comprobante = texto(r.comprobante);
    return comprobante ? crear('VALIDADA', huella, comprobante) : crear('NO_DISPONIBLE', huella);
  }
  if (r?.valida === false) {
    return crear(ESTADOS_POR_MOTIVO[texto(r.motivo).toUpperCase()] ?? 'NO_DISPONIBLE', huella);
  }
  return crear('NO_DISPONIBLE', huella);
}

/** Error HTTP: 400 es un formato que el WS no aceptó; lo demás, servicio no disponible (RQ-21). */
export function validacionDesdeError(status: number | null | undefined, huella: string): ValidacionLlaveBreb {
  return crear(status === 400 ? 'NO_VALIDA' : 'NO_DISPONIBLE', huella);
}

/** Comprobante que viaja al guardar (`comprobanteLlaveBreb`), solo si la validación sigue vigente. */
export function comprobanteLlaveBrebParaGuardar(
  v: ValidacionLlaveBreb | null | undefined,
  d: DatosLlaveBreb
): string | undefined {
  const vigente = validacionVigente(v, d);
  return vigente.estado === 'VALIDADA' && vigente.comprobante ? vigente.comprobante : undefined;
}
