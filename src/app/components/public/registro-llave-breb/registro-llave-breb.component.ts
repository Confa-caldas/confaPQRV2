import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Subscription, TimeoutError, fromEvent, merge, timeout } from 'rxjs';
import { RegistroLlaveBrebService } from '../../../services/registro-llave-breb.service';
import { RegistroLlaveBrebPayload } from '../../../models/registro-llave-breb.interface';
import {
  LONGITUD_MAXIMA_NOMBRE,
  OpcionTipoLlaveRegistro,
  LongitudDocumento,
  TIPOS_DOCUMENTO_REGISTRO,
  TIPOS_LLAVE_REGISTRO,
  TIPO_DOCUMENTO_POR_DEFECTO,
  TipoDocumentoRegistro,
  TipoLlaveRegistro,
  limpiarLlaveAlEscribir,
  longitudDocumentoRegistro,
  mensajeErrorLlaveRegistro,
  nombreTipoDocumentoRegistro,
  nombreTipoLlaveRegistro,
  normalizarLlaveRegistro,
  normalizarNombre,
  opcionTipoLlaveRegistro,
  validadorLlaveRegistro,
  validadorNombreCompleto,
  validadorNumeroDocumento,
} from '../../../shared/validators/registro-llave-breb.validators';

/** Campos de texto en el orden del formulario, para la tecla "Siguiente" del teclado. */
const CAMPOS_TEXTO = ['numero_documento', 'confirmar_documento', 'nombres_apellidos', 'llave', 'confirmar_llave'];

/** Nombre de la pestaña del navegador mientras se está en este formulario. */
const TITULO_PESTANA = 'Registro de llave Bre-B | Confa';

/** Tiempo máximo de espera del envío (incluye los reintentos del interceptor) antes de avisar. */
const TIEMPO_MAXIMO_ENVIO_MS = 30000;

const MENSAJE_SIN_CONEXION =
  'No tienes conexión a internet. Revisa tus datos móviles o Wi-Fi e inténtalo de nuevo; lo que escribiste no se ha borrado.';
const MENSAJE_CONEXION_LENTA =
  'La conexión está muy lenta y no recibimos respuesta. Inténtalo de nuevo; lo que escribiste no se ha borrado.';
const MENSAJE_ERROR_SERVIDOR =
  'No fue posible guardar el registro en este momento. Inténtalo de nuevo en unos minutos.';

interface RegistroExitoso {
  tipo_documento: string;
  numero_documento: string;
  nombres_apellidos: string;
  tipo_llave: string;
  llave: string;
}

/** Formulario público (QR) para registrar la llave Bre-B del ciudadano. */
@Component({
  selector: 'app-registro-llave-breb',
  templateUrl: './registro-llave-breb.component.html',
  styleUrl: './registro-llave-breb.component.scss',
})
export class RegistroLlaveBrebComponent implements OnInit, OnDestroy {
  readonly tiposDocumento = TIPOS_DOCUMENTO_REGISTRO;
  readonly tiposLlave = TIPOS_LLAVE_REGISTRO;
  readonly longitudMaximaNombre = LONGITUD_MAXIMA_NOMBRE;

  formulario: FormGroup;
  enviando = false;
  mensajeError = '';
  /** True mientras el navegador reporta que no hay conexión (se muestra un aviso arriba). */
  sinConexion = typeof navigator !== 'undefined' && navigator.onLine === false;
  registroExitoso: RegistroExitoso | null = null;
  /** El servidor respondió 409: ese documento ya tiene una llave registrada. */
  documentoYaRegistrado = false;
  /**
   * Pantalla táctil (celular/tableta) → selector nativo del sistema para el tipo de documento.
   * Con mouse → p-dropdown de PrimeNG, que permite dar estilo a la lista desplegada.
   */
  readonly usarSelectorNativo =
    typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  /** Ventana de ayuda con la explicación de los tipos de llave. */
  ayudaLlaveAbierta = false;

  @ViewChild('botonAyudaLlave') private botonAyudaLlave?: ElementRef<HTMLButtonElement>;
  @ViewChild('dialogoAyudaLlave') private dialogoAyudaLlave?: ElementRef<HTMLElement>;

  private subscripciones = new Subscription();
  private tituloAnterior = '';

  constructor(
    private fb: FormBuilder,
    private registroLlaveBrebService: RegistroLlaveBrebService,
    private elementRef: ElementRef<HTMLElement>,
    private title: Title
  ) {
    this.formulario = this.fb.group({
      tipo_documento: [TIPO_DOCUMENTO_POR_DEFECTO as TipoDocumentoRegistro | null, Validators.required],
      // La cantidad de dígitos depende del tipo de documento (se revalida al cambiar el tipo).
      numero_documento: [
        '',
        [Validators.required, validadorNumeroDocumento(() => this.formulario?.get('tipo_documento')?.value)],
      ],
      // Se habilita cuando el número tiene valor; se debe digitar (no se permite pegar). No se envía al servidor.
      confirmar_documento: [
        { value: '', disabled: true },
        [Validators.required, (control: AbstractControl) => this.validarConfirmacionDocumento(control)],
      ],
      nombres_apellidos: [
        '',
        [Validators.required, Validators.maxLength(LONGITUD_MAXIMA_NOMBRE), validadorNombreCompleto],
      ],
      tipo_llave: [null as TipoLlaveRegistro | null, Validators.required],
      llave: [{ value: '', disabled: true }, Validators.required],
      // Se habilita cuando la llave tiene valor; se debe digitar (no se permite pegar).
      confirmar_llave: [
        { value: '', disabled: true },
        [Validators.required, (control: AbstractControl) => this.validarConfirmacion(control)],
      ],
      // Campo trampa: oculto para las personas, solo lo llena un bot.
      sitio_web: [''],
    });
  }

  ngOnInit(): void {
    // Nombre propio en la pestaña solo para este formulario; al salir se restaura el anterior.
    this.tituloAnterior = this.title.getTitle();
    this.title.setTitle(TITULO_PESTANA);

    // Aviso de conexión: se muestra al perderla y se quita al volver (con el error de envío, si era por eso).
    this.subscripciones.add(fromEvent(window, 'offline').subscribe(() => (this.sinConexion = true)));
    this.subscripciones.add(
      fromEvent(window, 'online').subscribe(() => {
        this.sinConexion = false;
        if (this.mensajeError === MENSAJE_SIN_CONEXION) this.mensajeError = '';
      })
    );

    this.subscripciones.add(
      this.formulario
        .get('tipo_llave')!
        .valueChanges.subscribe((tipo: TipoLlaveRegistro | null) => this.alCambiarTipoLlave(tipo))
    );
    // Se quitan los caracteres no permitidos según el tipo, al escribir o pegar.
    this.subscripciones.add(
      this.formulario.get('llave')!.valueChanges.subscribe(valor => {
        const limpio = this.limpiarControl('llave', valor);
        this.actualizarConfirmacion(limpio);
      })
    );
    this.subscripciones.add(
      this.formulario
        .get('confirmar_llave')!
        .valueChanges.subscribe(valor => this.limpiarControl('confirmar_llave', valor))
    );
    // Cada tipo de documento tiene su propio rango de dígitos: al cambiarlo se revalida el número.
    this.subscripciones.add(
      this.formulario
        .get('tipo_documento')!
        .valueChanges.subscribe(() => this.formulario.get('numero_documento')!.updateValueAndValidity())
    );
    // El aviso de "documento ya registrado" se refiere al documento enviado: si se cambia, se quita.
    this.subscripciones.add(
      merge(
        this.formulario.get('tipo_documento')!.valueChanges,
        this.formulario.get('numero_documento')!.valueChanges
      ).subscribe(() => (this.documentoYaRegistrado = false))
    );
    // Al cambiar el número se habilita/revalida su confirmación y, si la llave es el documento,
    // la llave se mantiene igual al número.
    this.subscripciones.add(
      this.formulario.get('numero_documento')!.valueChanges.subscribe(valor => {
        this.actualizarConfirmacionDocumento(valor);
        if (this.esLlaveDocumento) this.copiarDocumentoALlave();
      })
    );
    // La confirmación del documento solo admite números.
    this.subscripciones.add(
      this.formulario.get('confirmar_documento')!.valueChanges.subscribe(valor => {
        const texto = (valor ?? '').toString();
        const limpio = texto.replace(/\D/g, '');
        if (limpio !== texto) {
          this.formulario.get('confirmar_documento')!.setValue(limpio, { emitEvent: false });
        }
      })
    );
  }

  /** True si el tipo de llave es Documento de identidad: la llave es de solo lectura. */
  get esLlaveDocumento(): boolean {
    return this.formulario.get('tipo_llave')?.value === 'IDENTIFICACION';
  }

  /** Abre la ayuda y lleva el foco a ella (para lector de pantalla y teclado). */
  abrirAyudaLlave(): void {
    this.ayudaLlaveAbierta = true;
    setTimeout(() => this.dialogoAyudaLlave?.nativeElement.focus());
  }

  /** Cierra la ayuda y devuelve el foco al ícono que la abrió. */
  cerrarAyudaLlave(): void {
    if (!this.ayudaLlaveAbierta) return;
    this.ayudaLlaveAbierta = false;
    setTimeout(() => this.botonAyudaLlave?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    this.cerrarAyudaLlave();
  }

  /** Evita copiar/cortar la llave y pegar/arrastrar en la confirmación: se debe digitar. */
  bloquearPortapapeles(evento: Event): void {
    evento.preventDefault();
  }

  ngOnDestroy(): void {
    this.subscripciones.unsubscribe();
    this.title.setTitle(this.tituloAnterior);
  }

  get opcionTipoSeleccionado(): OpcionTipoLlaveRegistro | undefined {
    return opcionTipoLlaveRegistro(this.formulario.get('tipo_llave')?.value);
  }

  /** True si el control ya fue tocado y es inválido (para mostrar su error). */
  invalido(nombre: string): boolean {
    const control = this.formulario.get(nombre);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  get mensajeErrorDocumento(): string {
    const errores = this.formulario.get('numero_documento')?.errors;
    if (errores?.['required']) return 'El número de documento es obligatorio.';
    if (errores?.['documentoNumerico']) return 'Solo se permiten números.';
    if (errores?.['longitudDocumento']) return this.longitudDocumento.mensaje;
    return '';
  }

  /** Rango de dígitos del tipo de documento seleccionado (también limita lo que se puede escribir). */
  get longitudDocumento(): LongitudDocumento {
    return longitudDocumentoRegistro(this.formulario.get('tipo_documento')?.value);
  }

  /** Indicador junto a la confirmación del documento: chulo verde, X roja o null si está vacía. */
  get estadoConfirmacionDocumento(): 'coincide' | 'no-coincide' | null {
    const confirmar = this.formulario.get('confirmar_documento');
    if (!confirmar || confirmar.disabled || !confirmar.value) return null;
    return confirmar.hasError('confirmacionDocumento') ? 'no-coincide' : 'coincide';
  }

  /** Chulo verde en el Número de documento: es válido y coincide con su confirmación. */
  get documentoConfirmado(): boolean {
    return !!this.formulario.get('numero_documento')?.valid && this.estadoConfirmacionDocumento === 'coincide';
  }

  get mensajeErrorConfirmacionDocumento(): string {
    const errores = this.formulario.get('confirmar_documento')?.errors;
    if (errores?.['required']) return 'Confirme el número de documento.';
    if (errores?.['confirmacionDocumento']) return 'Los números de documento no coinciden.';
    return '';
  }

  get mensajeErrorNombre(): string {
    const errores = this.formulario.get('nombres_apellidos')?.errors;
    if (errores?.['required']) return 'Los nombres y apellidos son obligatorios.';
    if (errores?.['maxlength']) return `Máximo ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
    if (errores?.['nombreCaracteres']) return 'Solo se permiten letras y espacios.';
    if (errores?.['nombreIncompleto']) return 'Ingrese nombres y apellidos.';
    return '';
  }

  get mensajeErrorLlave(): string {
    return mensajeErrorLlaveRegistro(this.formulario.get('llave')?.errors) ?? '';
  }

  /** Indicador junto a la llave: 'valida' (chulo verde), 'invalida' (X roja) o null si está vacía. */
  get estadoLlave(): 'valida' | 'invalida' | null {
    const llave = this.formulario.get('llave');
    if (!llave || llave.disabled || !llave.value) return null;
    return llave.valid ? 'valida' : 'invalida';
  }

  /** Indicador junto a la confirmación: 'coincide' (chulo verde), 'no-coincide' (X roja) o null si está vacía. */
  get estadoConfirmacion(): 'coincide' | 'no-coincide' | null {
    const confirmar = this.formulario.get('confirmar_llave');
    if (!confirmar || confirmar.disabled || !confirmar.value) return null;
    return confirmar.hasError('confirmacionLlave') ? 'no-coincide' : 'coincide';
  }

  get mensajeErrorConfirmacion(): string {
    const errores = this.formulario.get('confirmar_llave')?.errors;
    if (errores?.['required']) return 'Confirme la llave.';
    if (errores?.['confirmacionLlave']) return 'Las llaves no coinciden.';
    return '';
  }

  registrar(): void {
    this.mensajeError = '';
    this.documentoYaRegistrado = false;
    if (this.enviando) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.irAlPrimerError();
      return;
    }
    // Sin conexión no se intenta el envío: se avisa de inmediato y se conserva lo diligenciado.
    if (navigator.onLine === false) {
      this.sinConexion = true;
      this.mensajeError = MENSAJE_SIN_CONEXION;
      return;
    }

    const valores = this.formulario.getRawValue();
    const tipo = valores.tipo_llave as TipoLlaveRegistro;
    const payload: RegistroLlaveBrebPayload = {
      tipo_documento: valores.tipo_documento as TipoDocumentoRegistro,
      numero_documento: String(valores.numero_documento).replace(/\s+/g, ''),
      nombres_apellidos: normalizarNombre(valores.nombres_apellidos),
      tipo_llave: tipo,
      llave: normalizarLlaveRegistro(tipo, valores.llave),
      sitio_web: valores.sitio_web ?? '',
    };

    this.enviando = true;
    this.registroLlaveBrebService.registrar(payload).pipe(timeout(TIEMPO_MAXIMO_ENVIO_MS)).subscribe({
      next: respuesta => {
        this.enviando = false;
        if (respuesta?.code === 200 && respuesta.data) {
          this.registroExitoso = {
            tipo_documento: nombreTipoDocumentoRegistro(payload.tipo_documento),
            numero_documento: payload.numero_documento,
            nombres_apellidos: payload.nombres_apellidos,
            tipo_llave: nombreTipoLlaveRegistro(tipo),
            llave: payload.llave,
          };
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (respuesta?.code === 409) {
          this.documentoYaRegistrado = true;
        } else if (respuesta?.code === 400 || respuesta?.code === 429) {
          this.mensajeError = respuesta.message;
        } else {
          this.mensajeError = MENSAJE_ERROR_SERVIDOR;
        }
      },
      // El interceptor oculta el estado HTTP, así que la causa se deduce del navegador.
      error: (error: unknown) => {
        this.enviando = false;
        if (navigator.onLine === false) {
          this.sinConexion = true;
          this.mensajeError = MENSAJE_SIN_CONEXION;
        } else if (error instanceof TimeoutError) {
          this.mensajeError = MENSAJE_CONEXION_LENTA;
        } else {
          this.mensajeError = MENSAJE_ERROR_SERVIDOR;
        }
      },
    });
  }

  /**
   * Tecla Enter del teclado ("Siguiente" en el celular): pasa al siguiente campo de texto editable.
   * En el último envía el formulario (si falta algo, `registrar` lleva al primer error).
   */
  siguienteCampo(evento: Event): void {
    evento.preventDefault();
    const actual = evento.target as HTMLElement;
    const indice = CAMPOS_TEXTO.indexOf(actual.id);
    const siguiente = CAMPOS_TEXTO.slice(indice + 1)
      .map(id => this.elementRef.nativeElement.querySelector<HTMLInputElement>(`#${id}`))
      .find(campo => !!campo && !campo.disabled && !campo.readOnly);
    if (siguiente) {
      siguiente.focus();
    } else {
      actual.blur();
      this.registrar();
    }
  }

  /** Texto de la tecla Enter del teclado del celular: "Siguiente" o "Enviar" en el último campo. */
  teclaEnter(campo: string): 'next' | 'send' {
    if (campo === 'confirmar_llave') return 'send';
    if (campo === 'nombres_apellidos' && this.esLlaveDocumento) return 'send';
    return 'next';
  }

  /**
   * Lleva la pantalla al primer campo con error (en el orden en que aparecen) y lo enfoca.
   * En el celular el campo con el problema suele estar fuera de la pantalla.
   */
  private irAlPrimerError(): void {
    // Se espera un ciclo para que Angular pinte los errores recién marcados.
    setTimeout(() => {
      const formulario = this.elementRef.nativeElement.querySelector('form');
      const control = formulario?.querySelector<HTMLElement>(
        'input.ng-invalid:not([disabled]), select.ng-invalid, p-dropdown.ng-invalid'
      );
      if (!control) return;
      (control.closest('.campo') ?? control).scrollIntoView({ behavior: 'smooth', block: 'center' });
      const enfocable =
        control.tagName === 'INPUT' || control.tagName === 'SELECT'
          ? control
          : control.querySelector<HTMLElement>('input, [tabindex]:not([tabindex="-1"])');
      enfocable?.focus({ preventScroll: true });
    });
  }

  /** Aplica la limpieza por tipo al control y devuelve el valor resultante. */
  private limpiarControl(nombre: 'llave' | 'confirmar_llave', valor: unknown): string {
    const tipo = this.formulario.get('tipo_llave')?.value as TipoLlaveRegistro | null;
    const limpio = limpiarLlaveAlEscribir(tipo, valor);
    if (limpio !== (valor ?? '')) {
      this.formulario.get(nombre)!.setValue(limpio, { emitEvent: false });
    }
    return limpio;
  }

  /**
   * La confirmación solo se habilita con la llave diligenciada y se revalida cuando la llave cambia.
   * Si la llave es el documento, no se pide: el documento ya se confirmó en su propio campo.
   */
  private actualizarConfirmacion(llave: string): void {
    const confirmar = this.formulario.get('confirmar_llave')!;
    if (!llave || this.esLlaveDocumento) {
      if (confirmar.enabled || confirmar.value) {
        confirmar.reset('', { emitEvent: false });
        confirmar.disable({ emitEvent: false });
      }
      return;
    }
    if (confirmar.disabled) confirmar.enable({ emitEvent: false });
    confirmar.updateValueAndValidity({ emitEvent: false });
  }

  /** La confirmación del documento se habilita con el número diligenciado y se revalida si el número cambia. */
  private actualizarConfirmacionDocumento(documento: unknown): void {
    const confirmar = this.formulario.get('confirmar_documento')!;
    if (!(documento ?? '').toString().trim()) {
      if (confirmar.enabled || confirmar.value) {
        confirmar.reset('', { emitEvent: false });
        confirmar.disable({ emitEvent: false });
      }
      return;
    }
    if (confirmar.disabled) confirmar.enable({ emitEvent: false });
    confirmar.updateValueAndValidity({ emitEvent: false });
  }

  private validarConfirmacionDocumento(control: AbstractControl): ValidationErrors | null {
    const confirmacion = (control.value ?? '').toString().replace(/\s+/g, '');
    if (!confirmacion) return null; // vacío lo cubre required
    const documento = (this.formulario?.get('numero_documento')?.value ?? '').toString().replace(/\s+/g, '');
    return documento === confirmacion ? null : { confirmacionDocumento: true };
  }

  private validarConfirmacion(control: AbstractControl): ValidationErrors | null {
    const tipo = (this.formulario?.get('tipo_llave')?.value ?? null) as TipoLlaveRegistro | null;
    const confirmacion = normalizarLlaveRegistro(tipo, control.value);
    if (!confirmacion) return null; // vacío lo cubre required
    const llave = normalizarLlaveRegistro(tipo, this.formulario?.get('llave')?.value);
    return llave === confirmacion ? null : { confirmacionLlave: true };
  }

  private alCambiarTipoLlave(tipo: TipoLlaveRegistro | null): void {
    const llave = this.formulario.get('llave')!;
    llave.setValidators(tipo ? [Validators.required, validadorLlaveRegistro(tipo)] : [Validators.required]);
    llave.reset('');
    this.formulario.get('confirmar_llave')!.reset('');
    if (!tipo) {
      llave.disable();
      return;
    }
    llave.enable();
    // Documento de identidad: la llave es el número de documento digitado y no se edita.
    if (tipo === 'IDENTIFICACION') {
      this.copiarDocumentoALlave();
    }
  }

  /** Copia el número de documento a la llave cuando el tipo es Documento de identidad. */
  private copiarDocumentoALlave(): void {
    const llave = this.formulario.get('llave')!;
    const documento = (this.formulario.get('numero_documento')?.value ?? '').toString();
    if (llave.value !== documento) {
      llave.setValue(documento);
    }
    if (documento) llave.markAsTouched();
  }
}
