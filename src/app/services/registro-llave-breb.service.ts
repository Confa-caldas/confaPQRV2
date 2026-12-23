import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EndPointRoute } from '../enums/routes.enum';
import { BodyResponse } from '../models/shared/body-response.inteface';
import {
  FiltroRegistrosLlaveBreb,
  RegistroLlaveBreb,
  RegistroLlaveBrebConflicto,
  RegistroLlaveBrebPayload,
  RegistroLlaveBrebResultado,
} from '../models/registro-llave-breb.interface';

/** 200 → RegistroLlaveBrebResultado; 409 → RegistroLlaveBrebConflicto; otros → null. */
type RespuestaRegistro = BodyResponse<RegistroLlaveBrebResultado | RegistroLlaveBrebConflicto | null>;

@Injectable({ providedIn: 'root' })
export class RegistroLlaveBrebService {
  constructor(private http: HttpClient) {}

  /** Público (formulario QR). */
  registrar(payload: RegistroLlaveBrebPayload): Observable<RespuestaRegistro> {
    return this.http.post<RespuestaRegistro>(
      `${environment.API_PUBLIC}${EndPointRoute.REGISTRO_LLAVE_BREB_REGISTRAR}`,
      payload
    );
  }

  /** Privado (consulta interna). `message` trae el total de registros. */
  consultar(filtro: FiltroRegistrosLlaveBreb): Observable<BodyResponse<RegistroLlaveBreb[]>> {
    return this.http.post<BodyResponse<RegistroLlaveBreb[]>>(
      `${environment.API_PUBLIC}${EndPointRoute.REGISTRO_LLAVE_BREB_FILTRAR}`,
      filtro
    );
  }
}
