import type { Routes } from '@angular/router';
import {
  inSomeWorkspace,
  sessionKnown,
  signedIn,
  signedOut,
  workspacesKnown,
} from './shell/guards';

export const routes: Routes = [
  { path: 'sign-in', canActivate: [signedOut], loadComponent: () => import('./start/sign-in') },
  { path: 'register', canActivate: [signedOut], loadComponent: () => import('./start/register') },
  {
    path: 'invitation',
    canActivate: [sessionKnown],
    loadComponent: () => import('./start/invitation'),
  },
  {
    path: 'new-workspace',
    canActivate: [signedIn, workspacesKnown],
    loadComponent: () => import('./start/new-workspace'),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [signedIn, inSomeWorkspace],
    loadComponent: () => import('./missing'),
  },
  { path: '**', loadComponent: () => import('./missing') },
];
