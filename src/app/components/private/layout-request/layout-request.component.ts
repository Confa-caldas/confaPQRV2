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

  constructor(route: ActivatedRoute) {
    this.titulo = route.snapshot.data['tituloEncabezado'] ?? TITULO_POR_DEFECTO;
  }
}
