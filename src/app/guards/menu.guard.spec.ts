import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { menuGuard } from './menu.guard';
import { SessionStorageItems } from '../enums/session-storage-items.enum';

/**
 * menuGuard: solo deja entrar a una ruta si está en el menú que Zion entregó al usuario.
 * Es para la experiencia de uso (no muestra pantallas que el usuario no tiene en su menú);
 * la autorización real la hace el back (consulta-registro-empresas: design D-2).
 */
describe('menuGuard', () => {
  let router: Router;

  const menuZion = [
    {
      key: '900-Demo',
      label: 'Afiliaciones',
      type: 'default',
      children: [
        {
          key: '900-Demo',
          label: 'Empresas',
          type: 'default',
          children: [
            { key: '900-Demo', label: 'Consulta', data: 'consulta-registro-empresas', type: 'url' },
            { key: '900-Demo', label: 'Usuarios', data: '/user_management', type: 'url' },
          ],
        },
      ],
    },
  ];

  function entrar(url: string): boolean | UrlTree {
    return TestBed.runInInjectionContext(() =>
      menuGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)
    ) as boolean | UrlTree;
  }

  function destino(resultado: boolean | UrlTree): string {
    return resultado instanceof UrlTree ? router.serializeUrl(resultado) : String(resultado);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    router = TestBed.inject(Router);
    sessionStorage.clear();
    sessionStorage.setItem(SessionStorageItems.SESSION, 'token-falso');
    sessionStorage.setItem(SessionStorageItems.MENU, JSON.stringify(menuZion));
  });

  afterEach(() => sessionStorage.clear());

  it('deja entrar si la ruta está en el menú, aunque esté anidada', () => {
    expect(entrar('/consulta-registro-empresas')).toBeTrue();
  });

  it('acepta rutas de Zion con barra inicial y guiones bajos', () => {
    expect(entrar('/user-management')).toBeTrue();
  });

  it('ignora los parámetros de la URL', () => {
    expect(entrar('/consulta-registro-empresas?x=1#arriba')).toBeTrue();
  });

  it('si la ruta no está en el menú, manda a la página principal', () => {
    expect(destino(entrar('/monitor-rpa-afiliacion'))).toBe('/main-page');
  });

  it('un nombre parecido no cuenta como la misma ruta', () => {
    expect(destino(entrar('/consulta-registro-empresas-v2'))).toBe('/main-page');
  });

  it('sin menú o con un menú dañado, manda a la página principal', () => {
    sessionStorage.removeItem(SessionStorageItems.MENU);
    expect(destino(entrar('/consulta-registro-empresas'))).toBe('/main-page');
    sessionStorage.setItem(SessionStorageItems.MENU, '{no es json');
    expect(destino(entrar('/consulta-registro-empresas'))).toBe('/main-page');
  });

  it('sin sesión, manda al login', () => {
    sessionStorage.removeItem(SessionStorageItems.SESSION);
    expect(destino(entrar('/consulta-registro-empresas'))).toBe('/login');
  });
});
