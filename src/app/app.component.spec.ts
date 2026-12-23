import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { NEVER, Subject } from 'rxjs';

import { AppComponent } from './app.component';
import { LoginService } from './services/login.service';
import { MensajeCargaService } from './services/mensaje-carga.service';

/** T084 · Pantalla de carga global: el texto cambia con el servicio y vuelve al de siempre al ocultarse. */
describe('AppComponent · pantalla de carga', () => {
  let fixture: ComponentFixture<AppComponent>;
  let spinner$: Subject<any>;
  const texto = () => fixture.nativeElement.querySelector('.carga-global__texto')?.textContent.trim();
  const mostrar = (show: boolean) => { spinner$.next({ show }); fixture.detectChanges(); };

  beforeEach(() => {
    spinner$ = new Subject<any>();
    spyOn(AppComponent.prototype, 'runTimer');
    TestBed.configureTestingModule({
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: Router, useValue: { events: NEVER } },
        { provide: NgxSpinnerService, useValue: { spinnerObservable: spinner$ } },
        { provide: LoginService, useValue: {} },
      ],
    });
    fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
  });

  it('por defecto dice "Cargando…" y se oculta', () => {
    expect(texto()).toBeUndefined();
    mostrar(true);
    expect(texto()).toBe('Cargando…');
    mostrar(false);
    expect(texto()).toBeUndefined();
  });

  it('con otro texto lo muestra una vez y la siguiente carga vuelve al de siempre', () => {
    TestBed.inject(MensajeCargaService).usar('Validando la llave…');
    mostrar(true);
    expect(texto()).toBe('Validando la llave…');
    mostrar(false);
    mostrar(true);
    expect(texto()).toBe('Cargando…');
  });
});
