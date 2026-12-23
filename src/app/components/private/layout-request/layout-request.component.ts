import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../../environments/environment';

const TITULO_POR_DEFECTO = 'Gestor Solicitudes Aportes y Subsidios';

@Component({
  selector: 'app-layout-request',
  templateUrl: './layout-request.component.html',
  styleUrl: './layout-request.component.scss'
})
export class LayoutRequestComponent {
  isTestEnvironment = !environment.production;

  /** Título del encabezado: una ruta puede cambiarlo con `data: { tituloEncabezado: '...' }`. */
  readonly titulo: string;

  /**
   * En celular, encabezado más bajo para que el formulario se vea antes: `data: { encabezadoCompactoMovil: true }`.
   * En escritorio no cambia nada.
   */
  readonly compactoMovil: boolean;

  constructor(route: ActivatedRoute) {
    this.titulo = route.snapshot.data['tituloEncabezado'] ?? TITULO_POR_DEFECTO;
    this.compactoMovil = route.snapshot.data['encabezadoCompactoMovil'] === true;
  }
}
