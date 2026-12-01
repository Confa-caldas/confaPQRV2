import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { MessageService } from 'primeng/api';
import { Subject, of, throwError } from 'rxjs';
import { Users } from '../../../services/users.service';
import { ConsultaRegistroEmpresasModule } from './consulta-registro-empresas.module';
import { ConsultaRegistroEmpresasComponent } from './consulta-registro-empresas.component';
import { RegistroEmpresa } from '../../../models/consulta-registro-empresa.interface';

/**
 * T016 · Pantalla de consulta del registro de empresas (requirements RQ-02, RQ-04..RQ-11; design §13).
 * El servicio se simula: ninguna prueba llama al back. Datos ficticios.
 */
describe('ConsultaRegistroEmpresasComponent', () => {
  let fixture: ComponentFixture<ConsultaRegistroEmpresasComponent>;
  let componente: ConsultaRegistroEmpresasComponent;
  let servicio: jasmine.SpyObj<Users>;
  let mensajes: MessageService;

  const pendiente: RegistroEmpresa = {
    nit: '900000001',
    razon_social: 'Comercializadora Ejemplo S.A.S.',
    correo_administrador: 'admin1@ejemplo.test',
    estado_confirmacion: 'PENDIENTE',
    fecha_creacion_administrador: '2026-11-20 09:30:00.000',
    fecha_confirmacion: null,
  };
  const confirmado: RegistroEmpresa = {
    ...pendiente,
    nit: '900000002',
    estado_confirmacion: 'CONFIRMADO',
    fecha_confirmacion: '2026-11-21 10:15:00.000',
  };
  const anterior: RegistroEmpresa = {
    ...pendiente,
    nit: '900000003',
    estado_confirmacion: 'CONFIRMADO_ANTERIOR',
  };
  const sinAdmin: RegistroEmpresa = {
    ...pendiente,
    nit: '900000004',
    correo_administrador: null,
    fecha_creacion_administrador: null,
  };

  function respuesta(
    registros: RegistroEmpresa[],
    total = registros.length,
    code = 200,
    message = 'Ok'
  ) {
    return of({
      code,
      message,
      data: code === 200 ? { total, pagina: 1, tamano_pagina: 10, registros } : null,
    } as any);
  }

  function buscar(tipo: string, valor: string): void {
    componente.formulario.setValue({ tipo_filtro: tipo, valor });
    componente.buscar();
    fixture.detectChanges();
  }

  function texto(): string {
    return (fixture.nativeElement as HTMLElement).textContent || '';
  }

  beforeEach(async () => {
    servicio = jasmine.createSpyObj<Users>('Users', ['consultarRegistroEmpresas']);
    servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente]));

    await TestBed.configureTestingModule({
      imports: [ConsultaRegistroEmpresasModule, NoopAnimationsModule, RouterTestingModule],
      providers: [{ provide: Users, useValue: servicio }, MessageService],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsultaRegistroEmpresasComponent);
    componente = fixture.componentInstance;
    mensajes = TestBed.inject(MessageService);
    spyOn(mensajes, 'add');
    fixture.detectChanges();
  });

  it('no consulta nada al abrir la pantalla', () => {
    expect(servicio.consultarRegistroEmpresas).not.toHaveBeenCalled();
  });

  describe('validación por tipo de filtro', () => {
    const invalidos: [string, string][] = [
      ['NIT', ''],
      ['NIT', '90A000001'],
      ['NIT', '1234'],
      ['RAZON_SOCIAL', 'co'],
      ['RAZON_SOCIAL', 'x'.repeat(101)],
      ['CORREO', 'no-es-correo'],
      ['DOCUMENTO', '123'],
      ['DOCUMENTO', '12ab45'],
    ];
    invalidos.forEach(([tipo, valor]) => {
      it(`no busca con ${tipo} = "${valor.slice(0, 15)}"`, () => {
        buscar(tipo, valor);
        expect(servicio.consultarRegistroEmpresas).not.toHaveBeenCalled();
        expect(componente.mensajeValidacion).not.toBe('');
      });
    });

    const validos: [string, string, string][] = [
      ['NIT', ' 900.000.001-7 ', '900.000.001-7'],
      ['RAZON_SOCIAL', 'eje', 'eje'],
      ['CORREO', 'admin1@ejemplo.test', 'admin1@ejemplo.test'],
      ['DOCUMENTO', '1.000.000.001', '1.000.000.001'],
    ];
    validos.forEach(([tipo, valor, enviado]) => {
      it(`busca con ${tipo} válido y envía la página 1 de 10 filas`, () => {
        buscar(tipo, valor);
        expect(servicio.consultarRegistroEmpresas).toHaveBeenCalledOnceWith({
          tipo_filtro: tipo as any,
          valor: enviado,
          pagina: 1,
          tamano_pagina: 10,
        });
      });
    });
  });

  describe('resultados', () => {
    it('muestra los textos de cada estado y de las fechas (RQ-04, RQ-05, RQ-06, RQ-08)', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(
        respuesta([pendiente, confirmado, anterior, sinAdmin])
      );
      buscar('RAZON_SOCIAL', 'ejemplo');

      const filas = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];
      expect(filas.length).toBe(4);
      expect(filas[0].textContent).toContain('Pendiente de confirmación');
      expect(filas[0].textContent).toContain('Sin confirmar');
      expect(filas[0].textContent).toContain('20/11/2026 09:30');
      expect(filas[1].textContent).toContain('Confirmado');
      expect(filas[1].textContent).toContain('21/11/2026 10:15');
      expect(filas[2].textContent).toContain(
        'Confirmado (registro anterior a la confirmación por correo)'
      );
      expect(filas[2].textContent).toContain('No aplica');
      expect(filas[3].textContent).toContain('Sin administrador registrado');
    });

    it('muestra NIT, razón social y correo del administrador (RQ-01)', () => {
      buscar('NIT', '900000001');
      expect(texto()).toContain('900000001');
      expect(texto()).toContain('Comercializadora Ejemplo S.A.S.');
      expect(texto()).toContain('admin1@ejemplo.test');
    });

    it('no tiene ninguna acción en las filas (RQ-09)', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente, confirmado]));
      buscar('RAZON_SOCIAL', 'ejemplo');
      const cuerpo = fixture.nativeElement.querySelector('tbody') as HTMLElement;
      expect(cuerpo.querySelectorAll('button, a, input, p-button').length).toBe(0);
    });

    it('sin resultados muestra el mensaje del back (RQ-07)', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(
        respuesta([], 0, 200, 'No se encontró ninguna empresa registrada con ese criterio')
      );
      buscar('NIT', '900000099');
      expect(texto()).toContain('No se encontró ninguna empresa registrada con ese criterio');
    });
  });

  describe('errores del back', () => {
    it('con code 403 muestra el mensaje y no deja resultados (RQ-10)', () => {
      buscar('NIT', '900000001');
      servicio.consultarRegistroEmpresas.and.returnValue(
        respuesta([], 0, 403, 'No tiene permiso para esta consulta')
      );
      buscar('NIT', '900000001');
      expect(mensajes.add).toHaveBeenCalledWith(
        jasmine.objectContaining({
          severity: 'error',
          detail: 'No tiene permiso para esta consulta',
        })
      );
      expect(componente.registros).toEqual([]);
    });

    it('el tope se muestra como aviso (no error) y también en la tabla (RQ-11)', () => {
      const tope =
        'Hay más de 100 resultados con ese criterio. Escriba más letras de la razón social o busque por NIT, correo o documento.';
      servicio.consultarRegistroEmpresas.and.returnValue(
        of({ code: 400, message: tope, data: { excede_tope: true, tope: 100 } } as any)
      );
      buscar('RAZON_SOCIAL', 'ejemplo');
      expect(mensajes.add).toHaveBeenCalledWith(
        jasmine.objectContaining({ severity: 'warn', summary: 'Afine la búsqueda', detail: tope })
      );
      expect(componente.registros).toEqual([]);
      expect(texto()).toContain(tope);
      expect(texto()).not.toContain('No hay registros para mostrar.');
    });

    it('un 400 de validación sigue siendo error', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(
        respuesta([], 0, 400, 'tipo_filtro debe ser NIT, RAZON_SOCIAL, CORREO o DOCUMENTO')
      );
      buscar('NIT', '900000001');
      expect(mensajes.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error' }));
    });

    it('si falla la conexión muestra un mensaje genérico', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(throwError(() => new Error('red')));
      buscar('NIT', '900000001');
      expect(mensajes.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error' }));
      expect(componente.buscando).toBeFalse();
    });
  });

  describe('paginación en el servidor, como el resto del gestor (RQ-11)', () => {
    it('muestra el paginador de la app con el selector 10, 20 y 30 cuando hay resultados', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente], 45));
      buscar('RAZON_SOCIAL', 'ejemplo');
      expect(componente.opcionesFilas).toEqual([10, 20, 30]);
      expect(componente.filas).toBe(10);
      expect(fixture.nativeElement.querySelector('p-paginator')).not.toBeNull();
    });

    it('sin resultados no muestra el paginador', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([], 0));
      buscar('NIT', '900000099');
      expect(fixture.nativeElement.querySelector('p-paginator')).toBeNull();
    });

    it('al cambiar de página consulta con el filtro de la última búsqueda', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente], 45));
      buscar('RAZON_SOCIAL', 'ejemplo');
      componente.formulario.setValue({ tipo_filtro: 'NIT', valor: '123' }); // editar sin buscar no cambia la consulta

      componente.cambiarPagina({ first: 10, rows: 10, page: 1 });

      expect(servicio.consultarRegistroEmpresas.calls.mostRecent().args[0]).toEqual({
        tipo_filtro: 'RAZON_SOCIAL',
        valor: 'ejemplo',
        pagina: 2,
        tamano_pagina: 10,
      });
    });

    it('al cambiar el número de filas consulta con ese tamaño', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente], 45));
      buscar('RAZON_SOCIAL', 'ejemplo');

      componente.cambiarPagina({ first: 0, rows: 30, page: 0 });

      const enviado = servicio.consultarRegistroEmpresas.calls.mostRecent().args[0];
      expect(enviado.pagina).toBe(1);
      expect(enviado.tamano_pagina).toBe(30);
    });

    it('ignora el cambio de página si todavía no se ha buscado', () => {
      componente.cambiarPagina({ first: 10, rows: 10, page: 1 });
      expect(servicio.consultarRegistroEmpresas).not.toHaveBeenCalled();
    });

    it('si llegan respuestas fuera de orden, solo cuenta la última petición (T026)', () => {
      const pagina2 = new Subject<any>();
      const pagina3 = new Subject<any>();
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente], 45));
      buscar('RAZON_SOCIAL', 'ejemplo');

      servicio.consultarRegistroEmpresas.and.returnValues(pagina2, pagina3);
      componente.cambiarPagina({ first: 10, rows: 10, page: 1 });
      componente.cambiarPagina({ first: 20, rows: 10, page: 2 });

      pagina3.next({
        code: 200,
        message: 'Ok',
        data: { total: 45, pagina: 3, tamano_pagina: 10, registros: [confirmado] },
      });
      pagina2.next({
        code: 200,
        message: 'Ok',
        data: { total: 45, pagina: 2, tamano_pagina: 10, registros: [anterior] },
      });

      expect(componente.registros).toEqual([confirmado]);
      expect(componente.primero).toBe(20);
    });

    it('limpiar cancela una consulta que todavía no ha respondido', () => {
      const pendienteDeRespuesta = new Subject<any>();
      servicio.consultarRegistroEmpresas.and.returnValue(pendienteDeRespuesta);
      buscar('RAZON_SOCIAL', 'ejemplo');
      componente.limpiar();

      pendienteDeRespuesta.next({
        code: 200,
        message: 'Ok',
        data: { total: 1, pagina: 1, tamano_pagina: 10, registros: [pendiente] },
      });

      expect(componente.registros).toEqual([]);
      expect(componente.buscando).toBeFalse();
    });

    it('una búsqueda nueva vuelve a la página 1 y conserva las filas elegidas', () => {
      servicio.consultarRegistroEmpresas.and.returnValue(respuesta([pendiente], 45));
      buscar('RAZON_SOCIAL', 'ejemplo');
      componente.cambiarPagina({ first: 40, rows: 20, page: 2 });
      buscar('RAZON_SOCIAL', 'ejemplo');
      const enviado = servicio.consultarRegistroEmpresas.calls.mostRecent().args[0];
      expect(enviado.pagina).toBe(1);
      expect(enviado.tamano_pagina).toBe(20);
      expect(componente.primero).toBe(0);
    });
  });

  it('limpiar borra el filtro y los resultados y vuelve a 10 filas', () => {
    buscar('NIT', '900000001');
    componente.cambiarPagina({ first: 0, rows: 30, page: 0 });
    componente.limpiar();
    expect(componente.registros).toEqual([]);
    expect(componente.formulario.value.valor).toBe('');
    expect(componente.filas).toBe(10);
  });
});
