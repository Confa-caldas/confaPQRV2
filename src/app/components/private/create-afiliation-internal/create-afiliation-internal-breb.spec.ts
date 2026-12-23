import { Subject } from 'rxjs';
import { CreateAfiliationInternalComponent } from './create-afiliation-internal.component';
import { VALIDACION_LLAVE_BREB_INICIAL } from '../../../shared/utils/validacion-llave-breb';

/**
 * T084 · Pantalla de carga y popup al validar la llave Bre-B. Se prueba solo ese flujo, con el
 * componente sin montar (Object.create sobre su prototipo) y servicios simulados. Datos ficticios.
 */
describe('CreateAfiliationInternalComponent · validación de la llave Bre-B (T084)', () => {
  let respuesta: Subject<any>;
  let c: any;

  beforeEach(() => {
    respuesta = new Subject<any>();
    c = Object.create(CreateAfiliationInternalComponent.prototype);
    const propias = {
      requiereLlaveBrebMedioPago: true,
      requiereConfirmacionLlaveBreb: false,
      datosLlaveBreb: { tipoLlave: 'CELULAR', llave: '3001234567', tipoDocumento: 'CC', numeroDocumento: '1000000001' },
      validacionLlaveBreb: VALIDACION_LLAVE_BREB_INICIAL,
      renovandoComprobanteBreb: false,
      idEmpresaAfiliacionInterna: 1,
      solicitudMedioPagoForm: { get: () => ({ valid: true }), hasError: () => false },
      mensajeCarga: jasmine.createSpyObj('MensajeCargaService', ['usar']),
      mostrarDialogAlert: jasmine.createSpy('mostrarDialogAlert'),
      afiliacionInterna: { validarLlaveBrebEnWs: () => respuesta },
    };
    Object.entries(propias).forEach(([k, value]) =>
      Object.defineProperty(c, k, { value, writable: true, configurable: true }));
  });

  it('llave válida: muestra la carga, no abre popup y sigue', () => {
    const seguir = jasmine.createSpy('seguir');
    c.validarLlaveBrebEnLinea(seguir);
    expect(c.mensajeCarga.usar).toHaveBeenCalledOnceWith('Validando la llave…');
    respuesta.next({ valida: true, comprobante: 'v1.x' });
    expect(c.mostrarDialogAlert).not.toHaveBeenCalled();
    expect(seguir).toHaveBeenCalledTimes(1);
  });

  it('llave no válida: abre un solo popup y no sigue', () => {
    const seguir = jasmine.createSpy('seguir');
    c.renovandoComprobanteBreb = true;
    c.validarLlaveBrebEnLinea(seguir);
    respuesta.next({ valida: false, motivo: 'NO_VALIDA' });
    expect(c.mostrarDialogAlert).toHaveBeenCalledTimes(1);
    expect(c.mostrarDialogAlert.calls.mostRecent().args[0]).toBe('Llave no válida');
    expect(c.modalAlertTextoGrande).toBeTrue();
    expect(seguir).not.toHaveBeenCalled();
    expect(c.renovandoComprobanteBreb).toBeFalse();
  });

  it('servicio caído: avisa que no está disponible', () => {
    c.validarLlaveBrebEnLinea();
    respuesta.error({ status: 503 });
    expect(c.mostrarDialogAlert.calls.mostRecent().args[0]).toBe('Validación no disponible');
  });

  it('documento que no se puede validar: avisa sin consultar', () => {
    c.datosLlaveBreb = { ...c.datosLlaveBreb, tipoDocumento: 'PA' };
    c.validarLlaveBrebEnLinea();
    expect(respuesta.observed).toBeFalse();
    expect(c.mostrarDialogAlert.calls.mostRecent().args[0]).toBe('Documento no admitido');
  });

  it('si la llave cambió mientras se consultaba, no avisa de la anterior', () => {
    c.validarLlaveBrebEnLinea();
    c.validacionLlaveBreb = VALIDACION_LLAVE_BREB_INICIAL;
    respuesta.next({ valida: false, motivo: 'NO_VALIDA' });
    expect(c.mostrarDialogAlert).not.toHaveBeenCalled();
  });
});
