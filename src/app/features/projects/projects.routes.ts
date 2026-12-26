import type { Routes } from '@angular/router';

export default [
  { path: 'projects', loadComponent: () => import('./pages/projects.page') },
  {
    path: ':project',
    loadComponent: () => import('./pages/project.page'),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/board.page') },
      { path: 'list', loadComponent: () => import('./pages/list.page') },
      { path: 'activity', loadComponent: () => import('./pages/project-activity.page') },
      { path: 'access', loadComponent: () => import('./pages/access.page') },
      { path: 'settings', loadComponent: () => import('./pages/project-settings.page') },
    ],
  },
] satisfies Routes;
