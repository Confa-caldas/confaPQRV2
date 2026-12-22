import { FormControl } from '@angular/forms';
import {
  crearValidatorLlaveBreb,
  esLlaveBrebValida,
  esTipoLlaveBreb,
  mensajeLlaveBrebInvalida,
} from './llave-breb.validators';

/**
 * Reglas de formato de la llave Bre-B (spec bre-b-medio-pago: RQ-06 a RQ-09, RN-05 a RN-08).
 * Mismos casos que LlaveBrebValidadorTest del WS. Datos ficticios.
 */
describe('llave-breb.validators', () => {
  const DOC_TITULAR = '1000000001';

  describe('tipo de llave', () => {
    it('reconoce los cuatro tipos', () => {
      ['IDENTIFICACION', 'CELULAR', 'CORREO', 'ALFANUMERICO'].forEach(t =>
        expect(esTipoLlaveBreb(t)).toBeTrue()
      );
    });

    it('no reconoce tipos vacíos ni desconocidos', () => {
      [null, undefined, '', '   ', 'CUENTA', 'NIT'].forEach(t =>
        expect(esTipoLlaveBreb(t)).toBeFalse()
      );
    });
  });

  describe('celular (RQ-07)', () => {
    it('acepta 10 dígitos que empiezan por 3', () => {
      expect(esLlaveBrebValida('CELULAR', '3001234567', DOC_TITULAR)).toBeTrue();
    });

    it('rechaza otros formatos', () => {
      [
        '2001234567',
        '300123456',
        '30012345678',
        '300-123-456',
        '300 123 4567',
        '30012345a7',
      ].forEach(llave =>
        expect(esLlaveBrebValida('CELULAR', llave, DOC_TITULAR))
          .withContext(llave)
          .toBeFalse()
      );
    });
  });

  describe('correo (RQ-08)', () => {
    it('acepta un correo', () => {
      expect(esLlaveBrebValida('CORREO', 'persona@ejemplo.test', DOC_TITULAR)).toBeTrue();
    });

    it('rechaza lo que no tiene forma de correo', () => {
      [
        'persona.ejemplo.test',
        '@ejemplo.test',
        'persona@',
        'persona@ejemplo',
        'per sona@ejemplo.test',
      ].forEach(llave =>
        expect(esLlaveBrebValida('CORREO', llave, DOC_TITULAR))
          .withContext(llave)
          .toBeFalse()
      );
    });

    it('rechaza más de 100 caracteres', () => {
      const largo = 'a'.repeat(95) + '@ej.test';
      expect(esLlaveBrebValida('CORREO', largo, DOC_TITULAR)).toBeFalse();
    });
  });

  describe('alfanumérico (RQ-09)', () => {
    it('acepta lo que empieza por @', () => {
      expect(esLlaveBrebValida('ALFANUMERICO', '@ejemplo', DOC_TITULAR)).toBeTrue();
    });

    it('rechaza lo que no empieza por @, solo @ o con espacios', () => {
      ['ejemplo', '@', '@ejem plo'].forEach(llave =>
        expect(esLlaveBrebValida('ALFANUMERICO', llave, DOC_TITULAR))
          .withContext(llave)
          .toBeFalse()
      );
    });
  });

  describe('identificación (RQ-06)', () => {
    it('acepta el documento del titular', () => {
      expect(esLlaveBrebValida('IDENTIFICACION', '1000000001', DOC_TITULAR)).toBeTrue();
    });

    it('rechaza otro documento o si no hay documento del titular', () => {
      expect(esLlaveBrebValida('IDENTIFICACION', '1000000002', DOC_TITULAR)).toBeFalse();
      expect(esLlaveBrebValida('IDENTIFICACION', '1000000001', null)).toBeFalse();
    });
  });

  describe('espacios y vacíos', () => {
    it('ignora espacios al inicio y al final', () => {
      expect(esLlaveBrebValida('CELULAR', '  3001234567 ', DOC_TITULAR)).toBeTrue();
    });

    it('rechaza la llave vacía con cualquier tipo, y el tipo vacío', () => {
      ['IDENTIFICACION', 'CELULAR', 'CORREO', 'ALFANUMERICO'].forEach(tipo => {
        [null, undefined, '', '   '].forEach(llave =>
          expect(esLlaveBrebValida(tipo, llave, DOC_TITULAR))
            .withContext(tipo)
            .toBeFalse()
        );
      });
      expect(esLlaveBrebValida('', '3001234567', DOC_TITULAR)).toBeFalse();
    });
  });

  describe('seguridad (T027, V1-04)', () => {
    it('rechaza espacios Unicode y caracteres de control, igual que el WS', () => {
      ['@ejem plo', '@ejem​plo', '@ejem\u0000plo', '@ejem\u0007plo'].forEach(llave =>
        expect(esLlaveBrebValida('ALFANUMERICO', llave, DOC_TITULAR))
          .withContext(llave)
          .toBeFalse()
      );
      ['per sona@ejemplo.test', 'persona@ejem​plo.test', 'persona@ejemplo.test\u0000x'].forEach(
        llave =>
          expect(esLlaveBrebValida('CORREO', llave, DOC_TITULAR))
            .withContext(llave)
            .toBeFalse()
      );
    });

    it('el celular solo admite dígitos 0-9', () => {
      expect(esLlaveBrebValida('CELULAR', '3١٢٣٤٥٦٧٨٩', DOC_TITULAR)).toBeFalse();
    });
  });

  describe('crearValidatorLlaveBreb', () => {
    let tipo = 'CELULAR';
    const validator = crearValidatorLlaveBreb(
      () => tipo,
      () => DOC_TITULAR
    );

    it('no marca error si la llave está vacía (eso lo hace required)', () => {
      expect(validator(new FormControl(''))).toBeNull();
    });

    it('marca llaveBrebInvalida según el tipo vigente', () => {
      tipo = 'CELULAR';
      expect(validator(new FormControl('3001234567'))).toBeNull();
      expect(validator(new FormControl('2001234567'))).toEqual({ llaveBrebInvalida: true });
      tipo = 'ALFANUMERICO';
      expect(validator(new FormControl('3001234567'))).toEqual({ llaveBrebInvalida: true });
    });
  });

  describe('mensajes (RQ-07 a RQ-09)', () => {
    it('da un mensaje por tipo', () => {
      expect(mensajeLlaveBrebInvalida('CELULAR')).toContain('3');
      expect(mensajeLlaveBrebInvalida('CELULAR')).toContain('10');
      expect(mensajeLlaveBrebInvalida('CORREO')).toContain('correo');
      expect(mensajeLlaveBrebInvalida('ALFANUMERICO')).toContain('@');
      expect(mensajeLlaveBrebInvalida('IDENTIFICACION')).toContain('documento');
    });
  });
});
