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
  /** Vencimiento del comprobante (epoch ms), según `venceEn` del WS. */
  venceEn?: number;
}

/** Lo que responde el WS en `POST /afiliacion/breb/validar-llave`. */
export interface RespuestaValidacionLlaveBreb {
  valida?: boolean;
  motivo?: string;
  mensaje?: string;
  comprobante?: string;
  venceEn?: string;
}

/** Tipos de documento que el proveedor de validación puede validar (RN-13a). */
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

/** Texto de la pantalla de carga mientras se consulta la llave (T084). */
export const TEXTO_CARGA_LLAVE_BREB = 'Validando la llave…';

/** Título del popup según la causa. Los estados sin título no abren popup (T084). */
const TITULOS_ERROR_LLAVE_BREB: Partial<Record<EstadoValidacionLlaveBreb, string>> = {
  NO_VALIDA: 'Llave no válida',
  NO_DISPONIBLE: 'Validación no disponible',
  DOCUMENTO_NO_SOPORTADO: 'Documento no admitido',
  LIMITE_INTENTOS: 'Superó los intentos'
};

/** Popup que se muestra cuando la validación falla; null si no hay nada que avisar. */
export function avisoErrorLlaveBreb(
  v: ValidacionLlaveBreb | null | undefined
): { titulo: string; mensaje: string } | null {
  const titulo = v ? TITULOS_ERROR_LLAVE_BREB[v.estado] : undefined;
  return v && titulo ? { titulo, mensaje: MENSAJES_VALIDACION_LLAVE_BREB[v.estado] } : null;
}

export const VALIDACION_LLAVE_BREB_INICIAL: ValidacionLlaveBreb = { estado: 'SIN_VALIDAR' };

const texto = (v: unknown): string => (v ?? '').toString().trim();

const crear = (
  estado: EstadoValidacionLlaveBreb, huella: string, comprobante?: string, venceEn?: number
): ValidacionLlaveBreb => ({
  estado,
  mensaje: MENSAJES_VALIDACION_LLAVE_BREB[estado],
  huella,
  ...(comprobante ? { comprobante } : {}),
  ...(venceEn !== undefined ? { venceEn } : {})
});

/**
 * Revisión de código 2026-12-14: el comprobante vence (30 min). Se renueva con este margen antes,
 * para que no venza entre que el front lo envía y el WS lo verifica. Renovar sale de la caché.
 */
export const MARGEN_RENOVAR_COMPROBANTE_MS = 2 * 60 * 1000;

const porVencer = (v: ValidacionLlaveBreb, ahora: number): boolean =>
  v.estado === 'VALIDADA' && v.venceEn !== undefined && ahora >= v.venceEn - MARGEN_RENOVAR_COMPROBANTE_MS;

/** Huella de la consulta: cambia si cambia el tipo, la llave o el titular. */
export function huellaLlaveBreb(d: DatosLlaveBreb): string {
  return [texto(d.tipoLlave).toUpperCase(), texto(d.llave), texto(d.tipoDocumento).toUpperCase(),
    texto(d.numeroDocumento)].join('|');
}

/** El proveedor de validación solo acepta titulares con CC, CE, TI o RC (RQ-24). */
export function documentoValidableBreb(tipoDocumento: string | null | undefined): boolean {
  return TIPOS_DOCUMENTO_VALIDABLES_BREB.includes(texto(tipoDocumento).toUpperCase());
}

/** La validación anterior solo vale para los mismos datos (RN-12). */
export function validacionVigente(
  v: ValidacionLlaveBreb | null | undefined, d: DatosLlaveBreb, ahora: number = Date.now()
): ValidacionLlaveBreb {
  if (!v || !v.huella || v.huella !== huellaLlaveBreb(d) || porVencer(v, ahora)) {
    return VALIDACION_LLAVE_BREB_INICIAL;
  }
  return v;
}

/** La llave en pantalla se validó, pero su comprobante venció o está por vencer: hay que renovarlo. */
export function llaveBrebPorRenovar(
  v: ValidacionLlaveBreb | null | undefined, d: DatosLlaveBreb, ahora: number = Date.now()
): boolean {
  return !!v && !!v.huella && v.huella === huellaLlaveBreb(d) && porVencer(v, ahora);
}

/**
 * Si hay que consultar: formato válido y confirmación correcta (`formatoListo`), llave y titular con
 * valor, y sin un resultado vigente para los mismos datos. Solo se reintenta lo que no estuvo disponible.
 */
export function debeValidarLlaveBreb(
  v: ValidacionLlaveBreb | null | undefined,
  d: DatosLlaveBreb,
  formatoListo: boolean,
  ahora: number = Date.now()
): boolean {
  if (!formatoListo || !texto(d.tipoLlave) || !texto(d.llave) || !texto(d.numeroDocumento)) {
    return false;
  }
  const vigente = validacionVigente(v, d, ahora);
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
    const vence = Date.parse(texto(r.venceEn));
    return comprobante
      ? crear('VALIDADA', huella, comprobante, Number.isNaN(vence) ? undefined : vence)
      : crear('NO_DISPONIBLE', huella);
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
  d: DatosLlaveBreb,
  ahora: number = Date.now()
): string | undefined {
  const vigente = validacionVigente(v, d, ahora);
  return vigente.estado === 'VALIDADA' && vigente.comprobante ? vigente.comprobante : undefined;
}

/**
 * Texto del modal cuando se intenta avanzar sin comprobante. Si la llave ya se consultó, se muestra
 * solo la causa (no "Debe validar…", que confunde cuando la llave ya se validó y no existe).
 */
export function mensajeBloqueoLlaveBreb(v: ValidacionLlaveBreb | null | undefined): string {
  switch (v?.estado) {
    case 'VALIDANDO':
      return 'Estamos validando la llave. Espere unos segundos e intente de nuevo.';
    case 'NO_VALIDA':
    case 'NO_DISPONIBLE':
    case 'DOCUMENTO_NO_SOPORTADO':
    case 'LIMITE_INTENTOS':
      return MENSAJES_VALIDACION_LLAVE_BREB[v.estado];
    default:
      return 'Debe validar la llave Bre-B antes de continuar.';
  }
}

/** Mientras la consulta está en curso no se puede avanzar: el botón se deshabilita y dice "Validando…". */
export function llaveBrebEnValidacion(v: ValidacionLlaveBreb | null | undefined): boolean {
  return v?.estado === 'VALIDANDO';
}
