import { TIPOS_LLAVE_BREB, esTipoLlaveBreb } from '../validators/llave-breb.validators';

/**
 * Lógica de Bre-B en el medio de pago del gestor (spec bre-b-medio-pago, RQ-15 y RQ-16).
 * Misma lógica que el helper de Afiliación Digital, con los nombres de controles del gestor.
 * Funciones puras: el componente solo las llama, así se prueban sin montar el formulario.
 */

/** Código de la entidad Bre-B en el catálogo (`parametros_entidad_bancaria.codigo_entidad`). */
export const CODIGO_ENTIDAD_BREB = 'BREB';

/** Tipo de cuenta que se muestra fijo cuando la entidad es Bre-B (RQ-04); el WS lo asigna al guardar. */
export const TIPO_CUENTA_BREB = 'Bre-B';

/** Campos del formulario de medio de pago del gestor que cambian por Bre-B. */
export interface CambiosMedioPagoBreb {
  numero_cuenta?: string;
  confirmacion_cuenta?: string;
  tipo_llave_breb?: string;
  llave_breb?: string;
  confirmar_llave_breb?: string;
}

const texto = (v: unknown): string => (v ?? '').toString().trim();

const esTransferencia = (medioPago: unknown): boolean =>
  texto(medioPago).toUpperCase() === 'TRANSFERENCIA';

/** Indica si la entidad es Bre-B (por su código del catálogo). */
export function esEntidadBreb(
  entidad: { codigoEntidad?: unknown; [clave: string]: unknown } | null | undefined
): boolean {
  return !!entidad && texto(entidad.codigoEntidad).toUpperCase() === CODIGO_ENTIDAD_BREB;
}

/** Valores que se ajustan al cambiar la entidad (RQ-03, RQ-04). */
export function cambiosAlCambiarEntidad(eraBreb: boolean, esBreb: boolean): CambiosMedioPagoBreb {
  if (esBreb) {
    return {
      numero_cuenta: '',
      confirmacion_cuenta: '',
      tipo_llave_breb: '',
      llave_breb: '',
      confirmar_llave_breb: '',
    };
  }
  if (eraBreb) {
    return { tipo_llave_breb: '', llave_breb: '', confirmar_llave_breb: '' };
  }
  return {};
}

/** Valores de la llave al cambiar el tipo: con identificación, el documento del trabajador (RQ-06). */
export function cambiosAlCambiarTipoLlave(
  tipo: string,
  documentoTitular: string
): CambiosMedioPagoBreb {
  const llave = texto(tipo) === 'IDENTIFICACION' ? texto(documentoTitular) : '';
  return { llave_breb: llave, confirmar_llave_breb: llave };
}

/** Al dejar Transferencia con Bre-B elegido, la llave deja de tener uso y se limpia. */
export function cambiosAlCambiarMedioPago(
  medioPago: string | null | undefined,
  esBreb: boolean
): CambiosMedioPagoBreb {
  if (esBreb && !esTransferencia(medioPago)) {
    return { tipo_llave_breb: '', llave_breb: '', confirmar_llave_breb: '' };
  }
  return {};
}

/** La llave por identificación va precargada y no se edita (RQ-06). */
export function esLlaveBrebSoloLectura(tipo: string | null | undefined): boolean {
  return texto(tipo) === 'IDENTIFICACION';
}

/** Se pide confirmación de la llave salvo con identificación (D-6). */
export function requiereConfirmacionLlaveBreb(tipo: string | null | undefined): boolean {
  return esTipoLlaveBreb(texto(tipo)) && !esLlaveBrebSoloLectura(tipo);
}

/** Tipo de llave que se envía al guardar: solo con Transferencia y la entidad Bre-B. */
export function tipoLlaveBrebParaGuardar(
  medioPago: string | null | undefined,
  esBreb: boolean,
  tipo: string | null | undefined
): string | undefined {
  return esTransferencia(medioPago) && esBreb && texto(tipo) ? texto(tipo) : undefined;
}

/** Nombre del tipo de llave para mostrar; "—" si viene vacío o no se reconoce (RQ-16). */
export function etiquetaTipoLlaveBreb(tipo: unknown): string {
  const valor = texto(tipo).toUpperCase();
  return TIPOS_LLAVE_BREB.find(t => t.value === valor)?.label ?? '—';
}

/** Llave que se envía al guardar: solo con Transferencia y la entidad Bre-B (T086). */
export function llaveBrebParaGuardar(
  medioPago: string | null | undefined,
  esBreb: boolean,
  llave: string | null | undefined
): string | undefined {
  return esTransferencia(medioPago) && esBreb && texto(llave) ? texto(llave) : undefined;
}
