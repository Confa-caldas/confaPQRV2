import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export const MENSAJE_CARGA_POR_DEFECTO = 'Cargando…';

/**
 * Texto de la pantalla de carga global (AppComponent). El interceptor decide cuándo se ve; aquí solo se
 * cambia el texto. AppComponent lo devuelve al texto por defecto cuando la carga se oculta.
 */
@Injectable({ providedIn: 'root' })
export class MensajeCargaService {
  private readonly texto = new BehaviorSubject<string>(MENSAJE_CARGA_POR_DEFECTO);
  readonly texto$ = this.texto.asObservable();

  usar(texto: string): void {
    this.texto.next(texto);
  }

  restablecer(): void {
    this.texto.next(MENSAJE_CARGA_POR_DEFECTO);
  }
}
