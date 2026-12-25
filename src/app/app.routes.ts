import type { Routes } from '@angular/router';
import {
  inSomeWorkspace,
  inWorkspace,
  sessionKnown,
  signedIn,
  signedOut,
  workspacesKnown,
} from './shell/guards';

export const routes: Routes = [
  { path: 'sign-in', canActivate: [signedOut], loadComponent: () => import('./start/sign-in') },
  { path: 'register', canActivate: [signedOut], loadComponent: () => import('./start/register') },
  {
    path: 'new-password',
    canActivate: [signedOut],
    loadComponent: () => import('./start/new-password'),
  },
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
    canActivate: [signedIn, inSomeWorkspace],
    loadComponent: () => import('./shell/shell'),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./you/my-tasks') },
      { path: 'notifications', loadComponent: () => import('./you/notifications') },
      { path: 'profile', loadComponent: () => import('./you/profile') },
      { path: 'more', loadComponent: () => import('./shell/more') },
      {
        path: 'w/:workspace',
        canActivate: [inWorkspace],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'projects' },
          { path: 'projects', loadComponent: () => import('./workspace/projects') },
          { path: 'people', loadComponent: () => import('./workspace/members') },
          { path: 'teams', loadComponent: () => import('./workspace/teams') },
          { path: 'roles', loadComponent: () => import('./workspace/roles') },
          { path: 'activity', loadComponent: () => import('./workspace/activity') },
          { path: 'settings', loadComponent: () => import('./workspace/settings') },
          {
            path: ':project',
            loadComponent: () => import('./project/project'),
            children: [
              { path: '', pathMatch: 'full', loadComponent: () => import('./project/board') },
              { path: 'list', loadComponent: () => import('./project/list') },
              { path: 'activity', loadComponent: () => import('./project/activity') },
              { path: 'access', loadComponent: () => import('./project/access') },
              { path: 'settings', loadComponent: () => import('./project/settings') },
            ],
          },
        ],
      },
      { path: '**', loadComponent: () => import('./missing') },
    ],
  },
];
