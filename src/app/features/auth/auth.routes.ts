import type { Routes } from '@angular/router';
import { sessionKnown, signedOut } from '@core/auth/auth.guard';

export default [
  {
    path: 'sign-in',
    canActivate: [signedOut],
    loadComponent: () => import('./pages/sign-in.page'),
  },
  {
    path: 'register',
    canActivate: [signedOut],
    loadComponent: () => import('./pages/register.page'),
  },
  {
    path: 'new-password',
    canActivate: [sessionKnown],
    loadComponent: () => import('./pages/new-password.page'),
  },
] satisfies Routes;
