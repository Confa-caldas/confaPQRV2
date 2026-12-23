import {
  DatosLlaveBreb,
  EstadoValidacionLlaveBreb,
  avisoErrorLlaveBreb,
  MENSAJES_VALIDACION_LLAVE_BREB,
  VALIDACION_LLAVE_BREB_INICIAL,
  comprobanteLlaveBrebParaGuardar,
  debeValidarLlaveBreb,
  documentoValidableBreb,
  huellaLlaveBreb,
  llaveBrebEnValidacion,
  llaveBrebPorRenovar,
  mensajeBloqueoLlaveBreb,
  validacionDesdeError,
  validacionDesdeRespuesta,
  validacionDocumentoNoSoportado,
  validacionEnCurso,
  validacionVigente
} from './validacion-llave-breb';

/**
 * T049 · Estados de la validación en línea de la llave Bre-B (spec bre-b-medio-pago, design §13,
 * RQ-17 a RQ-21, RQ-24, RN-11, RN-12). Funciones puras. Datos ficticios.
 */
describe('validacion-llave-breb', () => {
  const datos: DatosLlaveBreb = {
    tipoLlave: 'CELULAR', llave: '3001234567', tipoDocumento: 'CC', numeroDocumento: '1000000001'
  };
  const huella = huellaLlaveBreb(datos);

  describe('huella', () => {
    it('ignora espacios y mayúsculas del tipo', () => {
      expect(huellaLlaveBreb({ ...datos, tipoLlave: ' celular ', llave: ' 3001234567 ', tipoDocumento: 'cc' }))
        .toBe(huella);
    });

    it('cambia si cambia la llave, el tipo o el titular', () => {
      expect(huellaLlaveBreb({ ...datos, llave: '3009999999' })).not.toBe(huella);
      expect(huellaLlaveBreb({ ...datos, tipoLlave: 'CORREO' })).not.toBe(huella);
      expect(huellaLlaveBreb({ ...datos, numeroDocumento: '1000000009' })).not.toBe(huella);
      expect(huellaLlaveBreb({ ...datos, tipoDocumento: 'CE' })).not.toBe(huella);
    });
  });

  describe('documentoValidableBreb (RQ-24)', () => {
    it('el proveedor solo valida CC, CE, TI y RC', () => {
      ['CC', 'CE', 'TI', 'RC', ' cc '].forEach(t => expect(documentoValidableBreb(t)).toBeTrue());
      ['PA', 'PP', 'PE', 'NIT', '', null, undefined].forEach(t => expect(documentoValidableBreb(t)).toBeFalse());
    });
  });

  describe('debeValidarLlaveBreb (RN-10)', () => {
    it('valida con formato válido y confirmación correcta', () => {
      expect(debeValidarLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL, datos, true)).toBeTrue();
    });

    it('no valida con formato inválido o confirmación distinta', () => {
      expect(debeValidarLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL, datos, false)).toBeFalse();
    });

    it('no valida sin llave o sin documento del titular', () => {
      expect(debeValidarLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL, { ...datos, llave: ' ' }, true)).toBeFalse();
      expect(debeValidarLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL, { ...datos, numeroDocumento: '' }, true)).toBeFalse();
    });

    it('no repite la consulta de la misma llave ya validada, en curso o rechazada', () => {
      const validada = validacionDesdeRespuesta({ valida: true, comprobante: 'v1.1.a' }, huella);
      expect(debeValidarLlaveBreb(validada, datos, true)).toBeFalse();
      expect(debeValidarLlaveBreb(validacionEnCurso(huella), datos, true)).toBeFalse();
      const rechazada = validacionDesdeRespuesta({ valida: false, motivo: 'NO_VALIDA' }, huella);
      expect(debeValidarLlaveBreb(rechazada, datos, true)).toBeFalse();
    });

    it('sí vuelve a consultar la misma llave si antes no estuvo disponible', () => {
      const noDisponible = validacionDesdeRespuesta({ valida: false, motivo: 'NO_DISPONIBLE' }, huella);
      expect(debeValidarLlaveBreb(noDisponible, datos, true)).toBeTrue();
    });

    it('vuelve a consultar si la llave cambió', () => {
      const validada = validacionDesdeRespuesta({ valida: true, comprobante: 'v1.1.a' }, huella);
      expect(debeValidarLlaveBreb(validada, { ...datos, llave: '3009999999' }, true)).toBeTrue();
    });
  });

  describe('validacionDesdeRespuesta', () => {
    it('válida con comprobante → VALIDADA', () => {
      const v = validacionDesdeRespuesta({ valida: true, comprobante: 'v1.1.a' }, huella);
      expect(v.estado).toBe('VALIDADA');
      expect(v.comprobante).toBe('v1.1.a');
      expect(v.mensaje).toBe(MENSAJES_VALIDACION_LLAVE_BREB.VALIDADA);
    });

    it('válida sin comprobante → NO_DISPONIBLE (no se podría guardar)', () => {
      expect(validacionDesdeRespuesta({ valida: true }, huella).estado).toBe('NO_DISPONIBLE');
    });

    it('cada motivo tiene su estado y su mensaje fijo, sin datos del titular (RN-11)', () => {
      const casos: [string, string][] = [
        ['NO_VALIDA', 'NO_VALIDA'],
        ['LIMITE_INTENTOS', 'LIMITE_INTENTOS'],
        ['DOCUMENTO_NO_SOPORTADO', 'DOCUMENTO_NO_SOPORTADO'],
        ['NO_DISPONIBLE', 'NO_DISPONIBLE'],
        ['OTRO_MOTIVO', 'NO_DISPONIBLE']
      ];
      casos.forEach(([motivo, estado]) => {
        const v = validacionDesdeRespuesta({ valida: false, motivo, mensaje: 'Juan Ejemplo, CC 1000000001' }, huella);
        expect(v.estado).toBe(estado as any);
        expect(v.mensaje).toBe((MENSAJES_VALIDACION_LLAVE_BREB as any)[estado]);
        expect(v.comprobante).toBeUndefined();
      });
    });

    it('el mensaje de llave no válida es el de RN-11', () => {
      expect(MENSAJES_VALIDACION_LLAVE_BREB.NO_VALIDA)
        .toBe('¡Lo sentimos! No encontramos esta llave o no está disponible');
    });

    it('respuesta vacía → NO_DISPONIBLE', () => {
      expect(validacionDesdeRespuesta(null, huella).estado).toBe('NO_DISPONIBLE');
      expect(validacionDesdeRespuesta(undefined, huella).estado).toBe('NO_DISPONIBLE');
    });
  });

  describe('validacionDesdeError', () => {
    it('400 (formato rechazado por el WS) → NO_VALIDA', () => {
      expect(validacionDesdeError(400, huella).estado).toBe('NO_VALIDA');
    });

    it('red, 5xx o cualquier otro → NO_DISPONIBLE (RQ-21)', () => {
      [0, 500, 502, 504, 403, undefined].forEach(s =>
        expect(validacionDesdeError(s, huella).estado).toBe('NO_DISPONIBLE'));
    });
  });

  it('documento no soportado no consulta y queda en su estado (RQ-24)', () => {
    const v = validacionDocumentoNoSoportado(huella);
    expect(v.estado).toBe('DOCUMENTO_NO_SOPORTADO');
    expect(v.mensaje).toBe(MENSAJES_VALIDACION_LLAVE_BREB.DOCUMENTO_NO_SOPORTADO);
  });

  describe('validacionVigente y comprobante para guardar (RQ-19, RN-12)', () => {
    const validada = validacionDesdeRespuesta({ valida: true, comprobante: 'v1.1.a' }, huella);

    it('con los mismos datos conserva la validación y entrega el comprobante', () => {
      expect(validacionVigente(validada, datos).estado).toBe('VALIDADA');
      expect(comprobanteLlaveBrebParaGuardar(validada, datos)).toBe('v1.1.a');
    });

    it('si cambia la llave, el tipo o el titular vuelve a SIN_VALIDAR y no hay comprobante', () => {
      [{ llave: '3009999999' }, { tipoLlave: 'CORREO' }, { numeroDocumento: '1000000009' }].forEach(c => {
        expect(validacionVigente(validada, { ...datos, ...c }).estado).toBe('SIN_VALIDAR');
        expect(comprobanteLlaveBrebParaGuardar(validada, { ...datos, ...c })).toBeUndefined();
      });
    });

    it('sin validación exitosa no hay comprobante', () => {
      expect(comprobanteLlaveBrebParaGuardar(VALIDACION_LLAVE_BREB_INICIAL, datos)).toBeUndefined();
      expect(comprobanteLlaveBrebParaGuardar(validacionEnCurso(huella), datos)).toBeUndefined();
      expect(comprobanteLlaveBrebParaGuardar(
        validacionDesdeRespuesta({ valida: false, motivo: 'NO_VALIDA' }, huella), datos)).toBeUndefined();
    });
  });

  describe('mensajeBloqueoLlaveBreb (modal al intentar avanzar)', () => {
    const huella = 'CELULAR|3000000000|CC|1000000000';

    it('si la llave ya se consultó, muestra solo la causa, sin "Debe validar…"', () => {
      for (const motivo of ['NO_VALIDA', 'NO_DISPONIBLE', 'LIMITE_INTENTOS']) {
        const v = validacionDesdeRespuesta({ valida: false, motivo }, huella);
        expect(mensajeBloqueoLlaveBreb(v)).toBe(MENSAJES_VALIDACION_LLAVE_BREB[v.estado]);
        expect(mensajeBloqueoLlaveBreb(v)).not.toContain('Debe validar');
      }
      expect(mensajeBloqueoLlaveBreb(validacionDocumentoNoSoportado(huella)))
        .toBe(MENSAJES_VALIDACION_LLAVE_BREB.DOCUMENTO_NO_SOPORTADO);
    });

    it('si la consulta sigue en curso, pide esperar', () => {
      expect(mensajeBloqueoLlaveBreb(validacionEnCurso(huella))).toContain('validando');
    });

    it('si la llave no se ha consultado, pide validarla', () => {
      expect(mensajeBloqueoLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL)).toBe('Debe validar la llave Bre-B antes de continuar.');
    });
  });

  describe('llaveBrebEnValidacion (botón deshabilitado mientras se consulta)', () => {
    const huella = 'CELULAR|3000000000|CC|1000000000';

    it('es verdadero solo mientras la consulta está en curso', () => {
      expect(llaveBrebEnValidacion(validacionEnCurso(huella))).toBeTrue();
      expect(llaveBrebEnValidacion(VALIDACION_LLAVE_BREB_INICIAL)).toBeFalse();
      expect(llaveBrebEnValidacion(validacionDesdeRespuesta({ valida: false, motivo: 'NO_VALIDA' }, huella))).toBeFalse();
      expect(llaveBrebEnValidacion(validacionDesdeRespuesta({ valida: true, comprobante: 'v1.1.x' }, huella))).toBeFalse();
      expect(llaveBrebEnValidacion(undefined)).toBeFalse();
    });
  });

  describe('vencimiento del comprobante (revisión de código 2026-12-14)', () => {
    const ahora = Date.parse('2026-12-14T15:00:00Z');
    const respuesta = (venceEn: string) => ({ valida: true, comprobante: 'v1.x', venceEn });

    it('guarda la fecha de vencimiento que manda el WS', () => {
      const v = validacionDesdeRespuesta(respuesta('2026-12-14T15:30:00+00:00'), huellaLlaveBreb(datos));
      expect(v.venceEn).toBe(Date.parse('2026-12-14T15:30:00Z'));
    });

    it('vigente y lejos de vencer: se puede guardar', () => {
      const v = validacionDesdeRespuesta(respuesta('2026-12-14T15:30:00+00:00'), huellaLlaveBreb(datos));
      expect(validacionVigente(v, datos, ahora).estado).toBe('VALIDADA');
      expect(llaveBrebPorRenovar(v, datos, ahora)).toBeFalse();
    });

    it('vencido o a menos de 2 minutos: deja de valer y pide renovar (sin cambiar la llave)', () => {
      const v = validacionDesdeRespuesta(respuesta('2026-12-14T15:01:30+00:00'), huellaLlaveBreb(datos));
      expect(validacionVigente(v, datos, ahora).estado).toBe('SIN_VALIDAR');
      expect(comprobanteLlaveBrebParaGuardar(v, datos, ahora)).toBeUndefined();
      expect(llaveBrebPorRenovar(v, datos, ahora)).toBeTrue();
      expect(debeValidarLlaveBreb(v, datos, true, ahora)).toBeTrue();
    });

    it('sin fecha de vencimiento se comporta como antes', () => {
      const v = validacionDesdeRespuesta({ valida: true, comprobante: 'v1.x' }, huellaLlaveBreb(datos));
      expect(validacionVigente(v, datos, ahora).estado).toBe('VALIDADA');
      expect(llaveBrebPorRenovar(v, datos, ahora)).toBeFalse();
    });

    it('no pide renovar lo que no estaba validado ni una llave distinta', () => {
      expect(llaveBrebPorRenovar(VALIDACION_LLAVE_BREB_INICIAL, datos, ahora)).toBeFalse();
      const v = validacionDesdeRespuesta(respuesta('2026-12-14T15:00:30+00:00'), huellaLlaveBreb(datos));
      expect(llaveBrebPorRenovar(v, { ...datos, llave: '3009999999' }, ahora)).toBeFalse();
    });
  });

  describe('popup de error (T084)', () => {
    it('cada falla tiene su título y el mensaje de siempre', () => {
      const casos: [EstadoValidacionLlaveBreb, string][] = [
        ['NO_VALIDA', 'Llave no válida'],
        ['NO_DISPONIBLE', 'Validación no disponible'],
        ['DOCUMENTO_NO_SOPORTADO', 'Documento no admitido'],
        ['LIMITE_INTENTOS', 'Superó los intentos']
      ];
      casos.forEach(([estado, titulo]) =>
        expect(avisoErrorLlaveBreb({ estado })).toEqual({ titulo, mensaje: MENSAJES_VALIDACION_LLAVE_BREB[estado] }));
    });

    it('sin validar, validando o validada: no hay popup', () => {
      expect(avisoErrorLlaveBreb(VALIDACION_LLAVE_BREB_INICIAL)).toBeNull();
      expect(avisoErrorLlaveBreb({ estado: 'VALIDANDO' })).toBeNull();
      expect(avisoErrorLlaveBreb({ estado: 'VALIDADA' })).toBeNull();
      expect(avisoErrorLlaveBreb(undefined)).toBeNull();
    });
  });
});
