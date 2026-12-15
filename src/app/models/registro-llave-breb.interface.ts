import { TipoLlaveRegistro } from '../shared/validators/registro-llave-breb.validators';

/** Body de POST registro_llave_breb/registrar (público). */
export interface RegistroLlaveBrebPayload {
  numero_documento: string;
  nombres_apellidos: string;
  tipo_llave: TipoLlaveRegistro;
  llave: string;
  /** Campo trampa para bots: siempre vacío cuando lo envía una persona. */
  sitio_web: string;
}

export interface RegistroLlaveBrebResultado {
  id_registro: number;
  /** AAAA-MM-DD HH:MM:SS, hora de Colombia asignada por el servidor. */
  fecha_registro: string;
}

/** Body de POST registro_llave_breb/filter (privado). */
export interface FiltroRegistrosLlaveBreb {
  fecha_inicio: string | null;
  fecha_fin: string | null;
  numero_documento: string | null;
  tipo_llave: TipoLlaveRegistro[] | null;
  page: number;
  page_size: number;
}

export interface RegistroLlaveBreb {
  id_registro: number;
  numero_documento: string;
  nombres_apellidos: string;
  tipo_llave: TipoLlaveRegistro;
  tipo_llave_nombre: string;
  llave: string;
  fecha_registro: string;
  total_count: number;
}
