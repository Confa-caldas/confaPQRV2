import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { PaginatorState } from 'primeng/paginator';
import * as FileSaver from 'file-saver';
import { RegistroLlaveBrebService } from '../../../services/registro-llave-breb.service';
import {
  FiltroRegistrosLlaveBreb,
  RegistroLlaveBreb,
} from '../../../models/registro-llave-breb.interface';
import {
  ESTADOS_VALIDACION_REGISTRO,
  TIPOS_LLAVE_REGISTRO,
  TipoLlaveRegistro,
  nombreEstadoValidacionRegistro,
} from '../../../shared/validators/registro-llave-breb.validators';

/** Consulta interna de las llaves Bre-B registradas desde el formulario público (QR). */
@Component({
  selector: 'app-consulta-registro-llave-breb',
  templateUrl: './consulta-registro-llave-breb.component.html',
  styleUrl: './consulta-registro-llave-breb.component.scss',
})
export class ConsultaRegistroLlaveBrebComponent implements OnInit {
  readonly tiposLlave = TIPOS_LLAVE_REGISTRO;
  readonly estadosValidacion = ESTADOS_VALIDACION_REGISTRO;
  readonly nombreEstado = nombreEstadoValidacionRegistro;

  formulario = new FormGroup({
    rango_fechas: new FormControl<Date[] | null>(null),
    numero_documento: new FormControl<string | null>(null),
    tipo_llave: new FormControl<TipoLlaveRegistro[] | null>(null),
    estado_validacion: new FormControl<string[] | null>(null),
  });

  registros: RegistroLlaveBreb[] = [];
  cargando = false;
  exportando = false;

  first = 0;
  page = 1;
  rows = 10;
  totalRows = 0;

  constructor(
    private registroLlaveBrebService: RegistroLlaveBrebService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.consultar();
  }

  buscar(): void {
    this.first = 0;
    this.page = 1;
    this.consultar();
  }

  limpiar(): void {
    this.formulario.reset();
    this.buscar();
  }

  onPageChange(event: PaginatorState): void {
    this.first = event.first ?? 0;
    this.rows = event.rows ?? 10;
    this.page = (event.page ?? 0) + 1;
    this.consultar();
  }

  consultar(): void {
    this.cargando = true;
    this.registroLlaveBrebService.consultar(this.construirFiltro(this.page, this.rows)).subscribe({
      next: respuesta => {
        if (respuesta.code === 200) {
          this.registros = respuesta.data ?? [];
          this.totalRows = Number(respuesta.message) || 0;
        } else {
          this.registros = [];
          this.totalRows = 0;
          this.mostrarMensaje('error', 'Error', 'No fue posible consultar los registros.');
        }
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.mostrarMensaje('error', 'Error', 'No fue posible consultar los registros.');
      },
    });
  }

  exportarExcel(): void {
    if (!this.totalRows) {
      this.mostrarMensaje('warn', 'Validación', 'No hay datos para exportar.');
      return;
    }
    this.exportando = true;
    this.registroLlaveBrebService.consultar(this.construirFiltro(1, this.totalRows)).subscribe({
      next: respuesta => {
        this.exportando = false;
        if (respuesta.code !== 200 || !respuesta.data?.length) {
          this.mostrarMensaje('warn', 'Validación', 'No hay datos para exportar.');
          return;
        }
        const filas = respuesta.data.map(r => ({
          'Fecha de registro': r.fecha_registro,
          'Tipo de documento': r.tipo_documento,
          'Número de documento': r.numero_documento,
          'Nombres y apellidos': r.nombres_apellidos,
          'Tipo de llave': r.tipo_llave_nombre,
          'Código tipo llave API': r.codigo_tipo_llave_api,
          Llave: r.llave,
          'Estado de validación': nombreEstadoValidacionRegistro(r.estado_validacion),
        }));
        this.descargarExcel(filas);
      },
      error: () => {
        this.exportando = false;
        this.mostrarMensaje('error', 'Error', 'Ocurrió un error al exportar los datos.');
      },
    });
  }

  private construirFiltro(page: number, pageSize: number): FiltroRegistrosLlaveBreb {
    const { rango_fechas, numero_documento, tipo_llave, estado_validacion } = this.formulario.value;
    const inicio = rango_fechas?.[0] ?? null;
    // Si solo se elige un día en el calendario, se consulta ese día.
    const fin = rango_fechas?.[1] ?? inicio;
    return {
      fecha_inicio: inicio ? this.formatearFecha(inicio) : null,
      fecha_fin: fin ? this.formatearFecha(fin) : null,
      numero_documento: numero_documento?.trim() || null,
      tipo_llave: tipo_llave?.length ? tipo_llave : null,
      estado_validacion: estado_validacion?.length ? estado_validacion : null,
      page,
      page_size: pageSize,
    };
  }

  private formatearFecha(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private descargarExcel(filas: Record<string, string>[]): void {
    import('xlsx').then(xlsx => {
      const hoja = xlsx.utils.json_to_sheet(filas);
      const libro = { Sheets: { data: hoja }, SheetNames: ['data'] };
      const buffer: ArrayBuffer = xlsx.write(libro, { bookType: 'xlsx', type: 'array' });
      const archivo = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
      });
      FileSaver.saveAs(archivo, `Registros_llave_breb_${new Date().getTime()}.xlsx`);
    });
  }

  private mostrarMensaje(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail });
  }
}
