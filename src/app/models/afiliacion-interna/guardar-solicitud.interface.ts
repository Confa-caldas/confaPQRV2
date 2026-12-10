/** Request POST guardar-solicitud (afiliacionEmpresaWS). */
export interface TrabajadorGuardarSolicitudInterna {
  tipoDocumento: string;
  numeroDocumento: string;
  primerNombre: string;
  segundoNombre?: string;
  primerApellido: string;
  segundoApellido?: string;
  fechaNacimiento: string;
  fechaExpedicionDoc?: string;
  genero?: string;
  direccion?: string;
  estadoCivil?: string;
  idDepartamento?: number;
  idMunicipio?: number;
  zona?: string;
  telefono?: string;
  correoElectronico?: string;
  fechaIngresoEmpresa?: string;
  horasLaboradasMes?: number;
  salarioMensual?: number;
  requierePermisoLaboral?: boolean;
  medioPago?: string;
  idEntidadBancaria?: number;
  tipoCuenta?: string;
  numeroCuenta?: string;
  llaveBreb?: string;
  /** Tipo de llave Bre-B (IDENTIFICACION, CELULAR, CORREO, ALFANUMERICO); solo con la entidad Bre-B. */
  tipoLlaveBreb?: string;
  /** Comprobante de la validación en línea de la llave Bre-B (F4, RQ-19). */
  comprobanteLlaveBreb?: string;
  cabezaHogar?: string;
  ocupacion?: string;
  cargoOficioDesempenado?: string;
  nivelEducativo?: string;
  viveCasaPropia?: boolean;
  claseTrabajador?: string;
  tipoSalario?: string;
  tipoContratoLaboral?: string;
  fechaTerminacionContrato?: string;
  sucursalAsociada?: number;
  municipioLabora?: string;
  paisResidencia?: string;
  autorizacionEnvioCorreo?: boolean;
  orientacionSexual?: string;
  factorVulnerabilidad?: string;
  pertenenciaEtnica?: string;
  dirElemento?: string;
  dirTipoVia?: string;
  dirNumero?: string;
  dirLetra?: string;
  dirViaGeneradora?: string;
  dirBarrio?: string;
  tipoIdentificacionTitularCuenta?: string;
  numeroIdentificacionTitularCuenta?: string;
  titularCuenta?: string;
  nombreEntidadBancariaTexto?: string;
  /** true si el trabajador ya existía en Genesys al validar (calculado en validar-trabajador). */
  existeEnGenesys?: boolean | null;
}

export interface BeneficiarioGuardarSolicitudInterna {
  tipoDocumento: string;
  numeroDocumento: string;
  primerNombre: string;
  segundoNombre?: string;
  primerApellido: string;
  segundoApellido?: string;
  fechaNacimiento: string;
  fechaExpedicionDoc?: string;
  genero?: string;
  direccion?: string;
  parentesco?: string;
  parentescoGenesys?: string;
  personaDiscapacidad?: string;
  direccionCorrespondeTrabajador?: string;
  nuevoBeneficiario?: string;
  nuevoGrupoFamiliar?: string;
  numeroGrupoFamiliar?: number;
  requiereAdjuntoRegistroCivil?: boolean;
  requiereAdjuntoDocumentoSoporte?: boolean;
  revisionBack?: boolean;
  /** Eco de BeneficiarioPrecargarAfiliacionInterna.precargadoPorFecharet; solo aplica a beneficiarios precargados. */
  precargadoPorFecharet?: boolean;
  paisResidencia?: string;
  autorizacionEnvioCorreo?: boolean;
  orientacionSexual?: string;
  factorVulnerabilidad?: string;
  pertenenciaEtnica?: string;
  telefono?: string;
  correoElectronico?: string;
  dirElemento?: string;
  dirTipoVia?: string;
  dirNumero?: string;
  dirLetra?: string;
  dirViaGeneradora?: string;
  dirBarrio?: string;
  gradoCursado?: string;
  /** Nivel educativo de Genesys (ej. BASICA_SECUNDARIA); si no viene, el backend guarda "Ninguno". */
  nivelEducativo?: string;
  certificadoEscolar?: string;
  fechaInicioVigenciaCertificadoEscolar?: string;
  fechaFinVigenciaCertificadoEscolar?: string;
  personaInvalidez?: string;
  fechaReporteInvalidez?: string;
  tipoIdentificacionAdministradorSubsidio?: string;
  numeroIdentificacionAdministradorSubsidio?: string;
  nombreCompletoAdministradorSubsidio?: string;
  /** true si el beneficiario ya existía en Genesys al validar (calculado en validar-beneficiario). */
  existeEnGenesys?: boolean | null;
}

export interface AdjuntoGuardarSolicitudInterna {
  idTipoAdjunto: number;
  nombreArchivo: string;
  consecutivoPersona: number;
  rutaArchivo?: string;
  contenidoBase64?: string;
  contentType?: string;
  tamanioBytes?: number;
}

export interface GuardarSolicitudRequestInterna {
  idEmpresa: number;
  trabajador: TrabajadorGuardarSolicitudInterna;
  beneficiarios?: BeneficiarioGuardarSolicitudInterna[];
  adjuntos?: AdjuntoGuardarSolicitudInterna[];
  observaciones?: string | null;
  afiliacionDesdeModuloAfiliacionIndividual?: boolean;
  /** Canal de radicación: Afiliacion web, Mi perfil, Afiliacion interna. */
  origenRadicacion?: string;
  /** Login del gestor PQR que radica (sesión). Obligatorio en afiliación interna. */
  usuarioRadicacionInterno?: string;
  /** Fecha de recepción de documentos (yyyy-MM-dd). Obligatoria en afiliación interna. */
  fechaRecepcionDocumentos?: string;
}

export interface GuardarSolicitudResponseInterna {
  success?: boolean;
  numeroRadicado?: string;
  idSolicitud?: number;
  mensaje?: string;
  mensajeFinSemanaFestivo?: string;
  error?: string;
  message?: string;
}
