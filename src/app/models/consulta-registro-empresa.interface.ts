/**
 * Consulta del registro de empresas para soporte (solo lectura).
 * Contrato: POST consulta-registro-empresas/buscar (docs/sdd/consulta-registro-empresas/design.md §6).
 */
export type TipoFiltroRegistro = 'NIT' | 'RAZON_SOCIAL' | 'CORREO' | 'DOCUMENTO';

export type EstadoConfirmacionRegistro = 'PENDIENTE' | 'CONFIRMADO' | 'CONFIRMADO_ANTERIOR';

export interface ConsultaRegistroEmpresasFiltro {
  tipo_filtro: TipoFiltroRegistro;
  valor: string;
  pagina: number;
  /** Filas por página: 10, 20 o 30 (las opciones del selector de las tablas del gestor). */
  tamano_pagina: number;
}

export interface RegistroEmpresa {
  nit: string;
  razon_social: string;
  correo_administrador: string | null;
  estado_confirmacion: EstadoConfirmacionRegistro;
  /** Formato del back: 'YYYY-MM-DD HH:mm:ss.SSS'. */
  fecha_creacion_administrador: string | null;
  fecha_confirmacion: string | null;
}

export interface ConsultaRegistroEmpresasResultado {
  total: number;
  pagina: number;
  tamano_pagina: number;
  registros: RegistroEmpresa[];
}
