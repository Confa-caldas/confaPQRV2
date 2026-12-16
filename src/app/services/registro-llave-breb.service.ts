import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EndPointRoute } from '../enums/routes.enum';
import { BodyResponse } from '../models/shared/body-response.inteface';
import {
  FiltroRegistrosLlaveBreb,
  RegistroLlaveBreb,
  RegistroLlaveBrebPayload,
  RegistroLlaveBrebResultado,
} from '../models/registro-llave-breb.interface';

@Injectable({ providedIn: 'root' })
export class RegistroLlaveBrebService {
  constructor(private http: HttpClient) {}

  /** Público (formulario QR). */
  registrar(
    payload: RegistroLlaveBrebPayload
  ): Observable<BodyResponse<RegistroLlaveBrebResultado | null>> {
    return this.http.post<BodyResponse<RegistroLlaveBrebResultado | null>>(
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
