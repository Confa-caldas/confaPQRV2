import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Users } from './users.service';
import { environment } from '../../environments/environment';
import { ConsultaRegistroEmpresasFiltro } from '../models/consulta-registro-empresa.interface';

/** T014 · Consulta del registro de empresas: el servicio llama al endpoint correcto (RQ-01..RQ-03, RQ-13). */
describe('Users · consultarRegistroEmpresas', () => {
  let servicio: Users;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [Users],
    });
    servicio = TestBed.inject(Users);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('hace POST a consulta-registro-empresas/buscar con el filtro tal cual', () => {
    const filtro: ConsultaRegistroEmpresasFiltro = {
      tipo_filtro: 'NIT',
      valor: '900000001',
      pagina: 2,
      tamano_pagina: 20,
    };
    let respuesta: unknown;

    servicio.consultarRegistroEmpresas(filtro).subscribe(r => (respuesta = r));

    const peticion = http.expectOne(`${environment.API_PUBLIC}consulta-registro-empresas/buscar`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(filtro);

    const cuerpo = {
      code: 200,
      message: 'Ok',
      data: { total: 0, pagina: 2, tamano_pagina: 20, registros: [] },
    };
    peticion.flush(cuerpo);
    expect(respuesta).toEqual(cuerpo);
  });
});
