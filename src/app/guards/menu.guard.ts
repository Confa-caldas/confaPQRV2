import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TreeNode } from 'primeng/api';
import { RoutesApp } from '../enums/routes.enum';
import { SessionStorageItems } from '../enums/session-storage-items.enum';

/**
 * Deja entrar a una ruta solo si está en el menú que Zion le entregó al usuario
 * (sessionStorage [MENU], que arma el login). Si no está, lleva a la página principal;
 * si no hay sesión, al login.
 *
 * Es un control de EXPERIENCIA de uso, no de seguridad: el menú vive en el navegador.
 * La autorización real la hace el back por perfil.
 *
 * Se aplica por ruta (hoy solo consulta-registro-empresas). Para usarlo en otras rutas hay que
 * revisar antes las pantallas que no están en el menú porque se abren desde otra
 * (por ejemplo, request-details/:id). Ver docs/sdd/consulta-registro-empresas/review.md.
 */
export const menuGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);

  if (!sessionStorage.getItem(SessionStorageItems.SESSION)) {
    return router.createUrlTree(['/' + RoutesApp.LOGIN]);
  }

  const ruta = normalizar(state.url);
  return rutasDelMenu().has(ruta) ? true : router.createUrlTree(['/' + RoutesApp.MAIN_PAGE]);
};

/** 'consulta_registro_empresas', '/consulta-registro-empresas?x=1' → 'consulta-registro-empresas'. */
function normalizar(url: string): string {
  return (url || '')
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, '')
    .replace(/_/g, '-')
    .toLowerCase();
}

function rutasDelMenu(): Set<string> {
  const rutas = new Set<string>();
  let menu: TreeNode[] = [];
  try {
    menu = JSON.parse(sessionStorage.getItem(SessionStorageItems.MENU) || '[]');
  } catch {
    return rutas;
  }
  const recorrer = (nodos: TreeNode[]) =>
    (Array.isArray(nodos) ? nodos : []).forEach(nodo => {
      if (typeof nodo?.data === 'string' && nodo.data.trim()) {
        rutas.add(normalizar(nodo.data));
      }
      recorrer(nodo?.children || []);
    });
  recorrer(menu);
  return rutas;
}
