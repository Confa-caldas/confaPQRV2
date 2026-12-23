import {
  llaveBrebParaGuardar,
  cambiosAlCambiarEntidad,
  cambiosAlCambiarMedioPago,
  cambiosAlCambiarTipoLlave,
  esEntidadBreb,
  esLlaveBrebSoloLectura,
  etiquetaTipoLlaveBreb,
  requiereConfirmacionLlaveBreb,
  tipoLlaveBrebParaGuardar,
} from './medio-pago-breb';

/**
 * Lógica de Bre-B en la afiliación interna y en el detalle de solicitudes del gestor
 * (spec bre-b-medio-pago: RQ-15, RQ-16; mismos casos que T015 de Afiliación Digital). Datos ficticios.
 */
describe('medio-pago-breb (gestor)', () => {
  const DOC_TRABAJADOR = '1000000001';

  describe('esEntidadBreb', () => {
    it('reconoce la entidad por su código BREB', () => {
      expect(
        esEntidadBreb({ idEntidad: 900, codigoEntidad: 'BREB', nombreEntidad: 'Bre-B' })
      ).toBeTrue();
      expect(esEntidadBreb({ codigoEntidad: ' breb ' })).toBeTrue();
    });

    it('no confunde otras entidades ni la ausencia de entidad', () => {
      expect(
        esEntidadBreb({ codigoEntidad: 'BCO07', nombreEntidad: 'BANCO DE EJEMPLO' })
      ).toBeFalse();
      expect(esEntidadBreb({ nombreEntidad: 'Bre-B' })).toBeFalse();
      expect(esEntidadBreb(undefined)).toBeFalse();
      expect(esEntidadBreb(null)).toBeFalse();
    });
  });

  describe('cambiosAlCambiarEntidad (RQ-03, RQ-04)', () => {
    it('al elegir Bre-B limpia la cuenta y la llave', () => {
      expect(cambiosAlCambiarEntidad(false, true)).toEqual({
        numero_cuenta: '',
        confirmacion_cuenta: '',
        tipo_llave_breb: '',
        llave_breb: '',
        confirmar_llave_breb: '',
      });
    });

    it('al pasar de Bre-B a otro banco limpia tipo de llave y llave', () => {
      expect(cambiosAlCambiarEntidad(true, false)).toEqual({
        tipo_llave_breb: '',
        llave_breb: '',
        confirmar_llave_breb: '',
      });
    });

    it('entre bancos que no son Bre-B no cambia nada adicional', () => {
      expect(cambiosAlCambiarEntidad(false, false)).toEqual({});
    });
  });

  describe('cambiosAlCambiarTipoLlave (RQ-06)', () => {
    it('con identificación precarga el documento del trabajador', () => {
      expect(cambiosAlCambiarTipoLlave('IDENTIFICACION', DOC_TRABAJADOR)).toEqual({
        llave_breb: DOC_TRABAJADOR,
        confirmar_llave_breb: DOC_TRABAJADOR,
      });
    });

    it('con otro tipo limpia la llave', () => {
      ['CELULAR', 'CORREO', 'ALFANUMERICO', ''].forEach(tipo =>
        expect(cambiosAlCambiarTipoLlave(tipo, DOC_TRABAJADOR))
          .withContext(tipo)
          .toEqual({ llave_breb: '', confirmar_llave_breb: '' })
      );
    });
  });

  describe('cambiosAlCambiarMedioPago (V2-04)', () => {
    it('con Bre-B y efectivo limpia tipo de llave y llave', () => {
      expect(cambiosAlCambiarMedioPago('Efectivo', true)).toEqual({
        tipo_llave_breb: '',
        llave_breb: '',
        confirmar_llave_breb: '',
      });
    });

    it('con transferencia o sin Bre-B no cambia nada', () => {
      expect(cambiosAlCambiarMedioPago('Transferencia', true)).toEqual({});
      expect(cambiosAlCambiarMedioPago('Efectivo', false)).toEqual({});
    });
  });

  describe('solo lectura y confirmación (RQ-06, D-6)', () => {
    it('la llave por identificación es de solo lectura y no pide confirmación', () => {
      expect(esLlaveBrebSoloLectura('IDENTIFICACION')).toBeTrue();
      expect(requiereConfirmacionLlaveBreb('IDENTIFICACION')).toBeFalse();
    });

    it('los otros tipos se escriben y piden confirmación', () => {
      ['CELULAR', 'CORREO', 'ALFANUMERICO'].forEach(tipo => {
        expect(esLlaveBrebSoloLectura(tipo)).withContext(tipo).toBeFalse();
        expect(requiereConfirmacionLlaveBreb(tipo)).withContext(tipo).toBeTrue();
      });
      expect(requiereConfirmacionLlaveBreb('')).toBeFalse();
    });
  });

  describe('tipoLlaveBrebParaGuardar', () => {
    it('envía el tipo solo con Transferencia y la entidad Bre-B', () => {
      expect(tipoLlaveBrebParaGuardar('Transferencia', true, 'CELULAR')).toBe('CELULAR');
      expect(tipoLlaveBrebParaGuardar('TRANSFERENCIA', true, 'CELULAR')).toBe('CELULAR');
      expect(tipoLlaveBrebParaGuardar('Transferencia', false, 'CELULAR')).toBeUndefined();
      expect(tipoLlaveBrebParaGuardar('Efectivo', true, 'CELULAR')).toBeUndefined();
      expect(tipoLlaveBrebParaGuardar('Transferencia', true, '')).toBeUndefined();
    });
  });

  describe('etiquetaTipoLlaveBreb (RQ-16)', () => {
    it('muestra el nombre del tipo de llave', () => {
      expect(etiquetaTipoLlaveBreb('CELULAR')).toBe('Celular');
      expect(etiquetaTipoLlaveBreb('identificacion')).toBe('Número de identificación');
    });

    it('muestra "—" si viene vacío o es desconocido', () => {
      [null, undefined, '', '  ', 'OTRO'].forEach(v =>
        expect(etiquetaTipoLlaveBreb(v)).withContext(String(v)).toBe('—')
      );
    });
  });
});

describe('llaveBrebParaGuardar (T086)', () => {
  it('solo envía la llave con Transferencia y Bre-B', () => {
    expect(llaveBrebParaGuardar('Transferencia', true, ' 3001234567 ')).toBe('3001234567');
    expect(llaveBrebParaGuardar('Transferencia', false, '3001234567')).toBeUndefined();
    expect(llaveBrebParaGuardar('Efectivo', true, '3001234567')).toBeUndefined();
    expect(llaveBrebParaGuardar('Transferencia', true, '')).toBeUndefined();
  });
});
