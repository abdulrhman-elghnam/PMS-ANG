import type { Routes } from '@angular/router';

export const newWorkspaceRoutes: Routes = [
  { path: '', loadComponent: () => import('./pages/new-workspace.page') },
];

export const workspaceSettingsRoutes: Routes = [
  { path: '', loadComponent: () => import('./pages/workspace-settings.page') },
];
