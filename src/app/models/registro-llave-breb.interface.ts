import {
  TipoDocumentoRegistro,
  TipoLlaveRegistro,
} from '../shared/validators/registro-llave-breb.validators';

/** Body de POST registro_llave_breb/registrar (público). */
export interface RegistroLlaveBrebPayload {
  tipo_documento: TipoDocumentoRegistro;
  numero_documento: string;
  nombres_apellidos: string;
  tipo_llave: TipoLlaveRegistro;
  llave: string;
  /** Campo trampa para bots: siempre vacío cuando lo envía una persona. */
  sitio_web: string;
}

export interface RegistroLlaveBrebResultado {
  id_registro: number;
  /** Radicado entregado a la persona: BREB-NNNNNN. */
  numero_radicado: string;
  /** AAAA-MM-DD HH:MM:SS, hora de Colombia asignada por el servidor. */
  fecha_registro: string;
}

/** data de la respuesta 409: qué ya estaba registrado, el documento o la llave. */
export interface RegistroLlaveBrebConflicto {
  motivo: 'DOCUMENTO' | 'LLAVE';
}

/** Body de POST registro_llave_breb/filter (privado). */
export interface FiltroRegistrosLlaveBreb {
  fecha_inicio: string | null;
  fecha_fin: string | null;
  numero_radicado: string | null;
  numero_documento: string | null;
  tipo_llave: TipoLlaveRegistro[] | null;
  estado_validacion: string[] | null;
  page: number;
  page_size: number;
}

export interface RegistroLlaveBreb {
  id_registro: number;
  numero_radicado: string;
  tipo_documento: TipoDocumentoRegistro;
  tipo_documento_nombre: string;
  numero_documento: string;
  nombres_apellidos: string;
  tipo_llave: TipoLlaveRegistro;
  tipo_llave_nombre: string;
  /** Código del tipo de llave en la API de validación (NRIC, M, E, O). */
  codigo_tipo_llave_api: string;
  llave: string;
  estado_validacion: string;
  fecha_registro: string;
  total_count: number;
}
