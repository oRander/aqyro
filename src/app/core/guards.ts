import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth.service';

/** Precisa estar logado e com o cadastro completo. */
export const appGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  const me = await auth.ensureLoaded();
  if (!me) return router.parseUrl('/entrar');
  if (!me.onboarded) return router.parseUrl('/cadastro');
  return true;
};

/** Tela de cadastro: precisa estar logado. */
export const signedInGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return (await auth.ensureLoaded()) ? true : router.parseUrl('/entrar');
};

/** Tela de login: quem já entrou vai direto pro feed. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  const me = await auth.ensureLoaded();
  if (!me) return true;
  return router.parseUrl(me.onboarded ? '/' : '/cadastro');
};
