import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { EndPointRoute } from '../enums/routes.enum';
import { BodyResponse } from '../models/shared/body-response.inteface';
import { ValidarEmpresaResponse } from '../models/afiliacion-interna/validar-empresa.interface';
import {
  GuardarSolicitudRequestInterna,
  GuardarSolicitudResponseInterna,
} from '../models/afiliacion-interna/guardar-solicitud.interface';
import {
  ValidarBeneficiarioRequestBody,
  ValidarBeneficiarioResponse,
} from '../models/afiliacion-interna/validar-beneficiario.interface';
import { ValidarTrabajadorResponse } from '../models/afiliacion-interna/validar-trabajador.interface';
import {
  ConsultarTrabajadorActivoInternaRequest,
  TrabajadorActivoInternaResponse,
} from '../models/afiliacion-interna/trabajador-activo.interface';
import {
  AgregarBeneficiarioTrabajadorActivoRequestInterna,
  AgregarBeneficiarioTrabajadorActivoResponseInterna,
} from '../models/afiliacion-interna/agregar-beneficiario-trabajador-activo.interface';
import { WsTokenAfiliacionInternaResponse } from '../models/afiliacion-interna/ws-token.interface';
import { environment } from '../../environments/environment';
import { RespuestaValidacionLlaveBreb } from '../shared/utils/validacion-llave-breb';

/** Cuerpo enviado a la Lambda orquestadora (validar empresa antes de identificar trabajador). */
export interface ValidarEmpresaRequestBody {
  tipo_documento: string;
  numero_documento: string;
}

/** Cuerpo enviado a validar-trabajador (JSON plano esperado por el backend). */
export interface ValidarTrabajadorRequestBody {
  tipoDocumento: string;
  numeroDocumento: string;
  idEmpresa: number;
}

@Injectable({
  providedIn: 'root',
})
export class AfiliacionInternaService {
  constructor(private readonly http: HttpClient) {}

  /**
   * Valida la empresa vía Lambda orquestadora (resolución de id y estado en WS afiliación empresa).
   * Espera el mismo sobre `BodyResponse` que el resto del portal (`code`, `message`, `data`).
   * Si la Lambda devuelve otro formato, adapte aquí o en el API Gateway.
   */
  validarEmpresa(tipoDoc: string, numDoc: string): Observable<BodyResponse<ValidarEmpresaResponse>> {
    const body: ValidarEmpresaRequestBody = {
      tipo_documento: tipoDoc,
      numero_documento: numDoc,
    };
    return this.http.post<BodyResponse<ValidarEmpresaResponse>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_VALIDAR_EMPRESA}`,
      body
    );
  }

  /**
   * Exclusivo de afiliación interna: guarda el correo de una empresa stub (sin datos de contacto)
   * para usarlo como destinatario del certificado. Solo debe llamarse cuando `validarEmpresa()`
   * devolvió `requiereCorreoEmpresa: true`.
   */
  actualizarCorreoEmpresa(idEmpresa: number, correoEmpresa: string): Observable<BodyResponse<{ exitoso: boolean; mensaje?: string }>> {
    const body = { id_empresa: idEmpresa, correo_empresa: correoEmpresa };
    return this.http.post<BodyResponse<{ exitoso: boolean; mensaje?: string }>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_ACTUALIZAR_CORREO_EMPRESA}`,
      body
    );
  }

  /**
   * Valida trabajador y obtiene datos prellenados para la solicitud.
   * Va directo al WS (mismo patrón que guardar-solicitud): la Lambda orquestadora reenvía a
   * `p.confa.co/.../validar-trabajador`, y esa consulta puede superar los 29-30s fijos de timeout
   * de API Gateway, devolviendo "Endpoint request timed out" aunque el WS siga procesando.
   * El WS responde el cuerpo de negocio "plano" (success/puedeContinuar/validaciones/datosFormulario);
   * se envuelve aquí en `BodyResponse` para no tocar los consumidores existentes.
   */
  validarTrabajador(body: ValidarTrabajadorRequestBody): Observable<BodyResponse<ValidarTrabajadorResponse>> {
    return this.postDirectoWs<ValidarTrabajadorResponse>(body.idEmpresa, 'validar-trabajador', body, false).pipe(
      map(data => ({ code: 200, message: 'OK', data }))
    );
  }

  /**
   * Consulta si el trabajador está activo para la empresa (flujo afiliación beneficiario interna).
   * Proxy Lambda → GET trabajador-activo del WS.
   */
  consultarTrabajadorActivo(
    body: ConsultarTrabajadorActivoInternaRequest
  ): Observable<BodyResponse<TrabajadorActivoInternaResponse>> {
    return this.http.post<BodyResponse<TrabajadorActivoInternaResponse>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_CONSULTAR_TRABAJADOR_ACTIVO}`,
      body
    );
  }

  /**
   * Valida beneficiario (persona a cargo) antes de agregarlo al listado.
   * Igual que validarTrabajador: va directo al WS para evitar el timeout fijo de API Gateway.
   */
  validarBeneficiario(
    body: ValidarBeneficiarioRequestBody
  ): Observable<BodyResponse<ValidarBeneficiarioResponse>> {
    return this.postDirectoWs<ValidarBeneficiarioResponse>(body.idEmpresa, 'validar-beneficiario', body, false).pipe(
      map(data => ({ code: 200, message: 'OK', data }))
    );
  }

  /**
   * Obtiene JWT scoped del WS (payload liviano vía Lambda).
   * El front usa este token para POST directo a Tomcat y evitar 413 en API Gateway.
   */
  obtenerWsToken(idEmpresa: number): Observable<BodyResponse<WsTokenAfiliacionInternaResponse>> {
    return this.http.post<BodyResponse<WsTokenAfiliacionInternaResponse>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_WS_TOKEN}`,
      { idEmpresa }
    );
  }

  /**
   * Guarda solicitud de afiliación interna directo al WS (JSON, sin adjuntos o payload pequeño).
   */
  guardarSolicitudEnWs(
    idEmpresa: number,
    body: GuardarSolicitudRequestInterna
  ): Observable<GuardarSolicitudResponseInterna> {
    return this.postDirectoWs(idEmpresa, 'guardar-solicitud', body, false);
  }

  /**
   * Guarda solicitud con adjuntos en multipart directo al WS (hasta 50 MB en Tomcat).
   * FormData: part "solicitud" (JSON) + parts "adjuntos" (archivos en orden).
   */
  guardarSolicitudMultipartEnWs(
    idEmpresa: number,
    formData: FormData
  ): Observable<GuardarSolicitudResponseInterna> {
    return this.postDirectoWs(idEmpresa, 'guardar-solicitud', formData, true);
  }

  /**
   * Agrega beneficiarios a trabajador activo directo al WS (JSON; evita límite 6 MB de API Gateway).
   */
  agregarBeneficiarioTrabajadorActivoEnWs(
    body: AgregarBeneficiarioTrabajadorActivoRequestInterna
  ): Observable<AgregarBeneficiarioTrabajadorActivoResponseInterna> {
    return this.postDirectoWs(
      body.idEmpresa,
      'agregar-beneficiario-trabajador-activo',
      body,
      false
    );
  }

  /**
   * Valida en línea la llave Bre-B del trabajador (spec bre-b-medio-pago, F4, RQ-15 y RQ-17).
   * Directo al WS con el token de afiliación interna; el WS reenvía a la Lambda.
   */
  validarLlaveBrebEnWs(body: {
    idEmpresa: number;
    tipoLlave: string;
    llave: string;
    tipoDocumento: string;
    numeroDocumento: string;
  }): Observable<RespuestaValidacionLlaveBreb> {
    return this.postDirectoWs(body.idEmpresa, 'breb/validar-llave', body, false);
  }

  /** @deprecated Radicación vía Lambda; usar guardarSolicitudEnWs / guardarSolicitudMultipartEnWs. */
  guardarSolicitud(
    body: GuardarSolicitudRequestInterna
  ): Observable<BodyResponse<GuardarSolicitudResponseInterna>> {
    return this.http.post<BodyResponse<GuardarSolicitudResponseInterna>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_GUARDAR_SOLICITUD}`,
      body
    );
  }

  /** @deprecated Radicación vía Lambda; usar agregarBeneficiarioTrabajadorActivoEnWs. */
  agregarBeneficiarioTrabajadorActivo(
    body: AgregarBeneficiarioTrabajadorActivoRequestInterna
  ): Observable<BodyResponse<AgregarBeneficiarioTrabajadorActivoResponseInterna>> {
    return this.http.post<BodyResponse<AgregarBeneficiarioTrabajadorActivoResponseInterna>>(
      `${environment.API_PUBLIC}${EndPointRoute.AFILIACION_INTERNA_AGREGAR_BENEFICIARIO}`,
      body
    );
  }

  private postDirectoWs<T>(
    idEmpresa: number,
    pathSuffix: string,
    body: unknown,
    multipart: boolean
  ): Observable<T> {
    return this.obtenerWsToken(idEmpresa).pipe(
      switchMap(res => {
        if (res.code !== 200 || !res.data?.token || !res.data?.wsBaseUrl) {
          return throwError(() => ({
            message: res.message ?? 'No se pudo obtener token del servicio de afiliación.',
          }));
        }
        const base = res.data.wsBaseUrl.replace(/\/$/, '');
        const url = `${base}/afiliacion/${pathSuffix}`;
        let headers = new HttpHeaders({
          Authorization: `Bearer ${res.data.token}`,
          'X-Id-Empresa': String(idEmpresa),
        });
        if (!multipart) {
          headers = headers.set('Content-Type', 'application/json');
        }
        return this.http.post<T>(url, body, { headers });
      }),
      catchError((error: HttpErrorResponse | { message?: string }) => {
        if (error instanceof HttpErrorResponse) {
          const errBody = error.error;
          const mensaje =
            (typeof errBody === 'object' && errBody !== null
              ? errBody['message'] ?? errBody['mensaje'] ?? errBody['error']
              : null) ??
            (error.status === 0
              ? 'No se pudo conectar con el servicio de afiliación.'
              : `Error ${error.status}: ${error.statusText}`);
          // `status` permite distinguir un rechazo (400) de un servicio no disponible (Bre-B F4).
          return throwError(() => ({ message: String(mensaje), status: error.status }));
        }
        return throwError(() => error);
      })
    );
  }
}
