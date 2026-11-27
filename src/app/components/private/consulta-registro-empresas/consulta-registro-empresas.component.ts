import { Component } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { MessageService } from 'primeng/api';
import { PaginatorState } from 'primeng/paginator';
import { Subscription } from 'rxjs';
import { Users } from '../../../services/users.service';
import { BodyResponse } from '../../../models/shared/body-response.inteface';
import {
  ConsultaRegistroEmpresasFiltro,
  ConsultaRegistroEmpresasResultado,
  RegistroEmpresa,
  TipoFiltroRegistro,
} from '../../../models/consulta-registro-empresa.interface';

/**
 * Consulta de SOLO LECTURA del registro de empresas para soporte.
 * La autorización la hace el back por perfil; esta pantalla no decide permisos (design D-2).
 * Documentos: docs/sdd/consulta-registro-empresas/.
 */

/** Igual que las demás tablas del gestor: 10 filas por defecto y selector [10, 20, 30]. */
const FILAS_POR_DEFECTO = 10;
const OPCIONES_FILAS = [10, 20, 30];
const REGEX_CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Mismas reglas que valida el back (design §9), para avisar antes de consultar. */
function validarValor(tipo: TipoFiltroRegistro, valor: string): string {
  const digitos = (texto: string) => texto.replace(/[\s.]/g, '');
  switch (tipo) {
    case 'NIT': {
      const base = digitos(valor.split('-')[0]);
      return /^\d{5,15}$/.test(base) ? '' : 'El NIT debe tener solo dígitos (entre 5 y 15)';
    }
    case 'RAZON_SOCIAL': {
      const largo = valor.split(/\s+/).filter(Boolean).join(' ').length;
      return largo >= 3 && largo <= 100
        ? ''
        : 'Escriba entre 3 y 100 caracteres de la razón social';
    }
    case 'CORREO':
      return valor.length <= 255 && REGEX_CORREO.test(valor) ? '' : 'Escriba un correo válido';
    case 'DOCUMENTO':
      return /^\d{4,15}$/.test(digitos(valor))
        ? ''
        : 'El documento debe tener solo dígitos (entre 4 y 15)';
    default:
      return 'Seleccione un tipo de búsqueda';
  }
}

const validadorFiltro: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const tipo = grupo.get('tipo_filtro')?.value as TipoFiltroRegistro;
  const valor = (grupo.get('valor')?.value || '').toString().trim();
  const error = valor ? validarValor(tipo, valor) : 'Escriba el valor a buscar';
  return error ? { filtro: error } : null;
};

@Component({
  selector: 'app-consulta-registro-empresas',
  templateUrl: './consulta-registro-empresas.component.html',
  styleUrl: './consulta-registro-empresas.component.scss',
})
export class ConsultaRegistroEmpresasComponent {
  readonly opcionesFilas = OPCIONES_FILAS;
  readonly tiposFiltro: { label: string; value: TipoFiltroRegistro }[] = [
    { label: 'NIT de la empresa', value: 'NIT' },
    { label: 'Razón social', value: 'RAZON_SOCIAL' },
    { label: 'Correo del administrador', value: 'CORREO' },
    { label: 'Documento del administrador', value: 'DOCUMENTO' },
  ];

  formulario: FormGroup;
  registros: RegistroEmpresa[] = [];
  total = 0;
  primero = 0;
  filas = FILAS_POR_DEFECTO;
  buscando = false;
  buscado = false;
  mensajeSinResultados = '';

  /** Filtro de la última búsqueda: la paginación lo reutiliza aunque el formulario cambie. */
  private ultimoFiltro?: Omit<ConsultaRegistroEmpresasFiltro, 'pagina' | 'tamano_pagina'>;
  /** Consulta en curso: se cancela si llega otra, para que una respuesta vieja no pise a la nueva. */
  private consultaEnCurso?: Subscription;

  constructor(
    private formBuilder: FormBuilder,
    private usuarios: Users,
    private mensajes: MessageService
  ) {
    this.formulario = this.formBuilder.group(
      { tipo_filtro: ['NIT' as TipoFiltroRegistro], valor: [''] },
      { validators: validadorFiltro }
    );
  }

  get mensajeValidacion(): string {
    return this.formulario.touched ? this.formulario.errors?.['filtro'] || '' : '';
  }

  buscar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      return;
    }
    this.ultimoFiltro = {
      tipo_filtro: this.formulario.value.tipo_filtro,
      valor: (this.formulario.value.valor || '').toString().trim(),
    };
    this.primero = 0;
    this.consultar(1);
  }

  /** Evento onPageChange de p-paginator (mismo patrón que las demás tablas del gestor). */
  cambiarPagina(evento: PaginatorState): void {
    if (!this.ultimoFiltro) {
      return;
    }
    this.primero = evento.first || 0;
    this.filas = evento.rows || FILAS_POR_DEFECTO;
    this.consultar(Math.floor(this.primero / this.filas) + 1);
  }

  limpiar(): void {
    this.consultaEnCurso?.unsubscribe();
    this.buscando = false;
    this.formulario.reset({ tipo_filtro: 'NIT', valor: '' });
    this.ultimoFiltro = undefined;
    this.registros = [];
    this.total = 0;
    this.primero = 0;
    this.filas = FILAS_POR_DEFECTO;
    this.buscado = false;
    this.mensajeSinResultados = '';
  }

  textoEstado(registro: RegistroEmpresa): string {
    switch (registro.estado_confirmacion) {
      case 'PENDIENTE':
        return 'Pendiente de confirmación';
      case 'CONFIRMADO':
        return 'Confirmado';
      case 'CONFIRMADO_ANTERIOR':
        return 'Confirmado (registro anterior a la confirmación por correo)';
      default:
        return registro.estado_confirmacion || '';
    }
  }

  textoFechaConfirmacion(registro: RegistroEmpresa): string {
    if (registro.fecha_confirmacion) {
      return this.formatearFecha(registro.fecha_confirmacion);
    }
    return registro.estado_confirmacion === 'CONFIRMADO_ANTERIOR' ? 'No aplica' : 'Sin confirmar';
  }

  /** 'YYYY-MM-DD HH:mm:ss.SSS' → 'dd/MM/yyyy HH:mm', sin convertir zona horaria (RN-04, PD-4). */
  formatearFecha(valor: string | null): string {
    const partes = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(valor || '');
    return partes ? `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}` : '—';
  }

  private consultar(pagina: number): void {
    if (!this.ultimoFiltro) {
      return;
    }
    this.consultaEnCurso?.unsubscribe();
    this.buscando = true;
    this.consultaEnCurso = this.usuarios
      .consultarRegistroEmpresas({ ...this.ultimoFiltro, pagina, tamano_pagina: this.filas })
      .subscribe({
        next: (respuesta: BodyResponse<ConsultaRegistroEmpresasResultado>) => {
          this.buscando = false;
          this.buscado = true;
          if (respuesta.code === 200 && respuesta.data) {
            this.registros = respuesta.data.registros || [];
            this.total = respuesta.data.total || 0;
            this.mensajeSinResultados = this.registros.length ? '' : respuesta.message;
          } else if (this.excedeTope(respuesta)) {
            // No es un error: la búsqueda es demasiado amplia (protege los correos, RN-07).
            this.vaciar();
            this.mensajeSinResultados = respuesta.message;
            this.mensajes.add({
              severity: 'warn',
              summary: 'Afine la búsqueda',
              detail: respuesta.message,
            });
          } else {
            this.vaciar();
            this.mensajes.add({
              severity: 'error',
              summary: 'No se pudo consultar',
              detail: respuesta.message || 'Operación fallida',
            });
          }
        },
        error: () => {
          this.buscando = false;
          this.buscado = true;
          this.vaciar();
          this.mensajes.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo conectar con el servicio. Intente nuevamente.',
          });
        },
      });
  }

  private excedeTope(respuesta: BodyResponse<unknown>): boolean {
    const datos = respuesta.data as { excede_tope?: boolean } | null;
    return respuesta.code === 400 && datos?.excede_tope === true;
  }

  private vaciar(): void {
    this.registros = [];
    this.total = 0;
    this.mensajeSinResultados = '';
  }
}
