import type { Routes } from '@angular/router';
import { sessionKnown, signedIn } from '@core/auth/auth.guard';
import { inSomeWorkspace, inWorkspace, workspacesKnown } from '@core/workspace/workspace.guard';
import authRoutes from '@features/auth/auth.routes';

export const routes: Routes = [
  ...authRoutes,
  {
    path: 'invitation',
    canActivate: [sessionKnown],
    loadChildren: () => import('@features/invitations/invitations.routes'),
  },
  {
    path: 'new-workspace',
    canActivate: [signedIn, workspacesKnown],
    loadChildren: () =>
      import('@features/workspaces/workspaces.routes').then((slice) => slice.newWorkspaceRoutes),
  },
  {
    path: '',
    canActivate: [signedIn, inSomeWorkspace],
    loadComponent: () => import('@layout/shell.component'),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadChildren: () => import('@features/my-tasks/my-tasks.routes'),
      },
      {
        path: 'notifications',
        loadChildren: () => import('@features/notifications/notifications.routes'),
      },
      { path: 'profile', loadChildren: () => import('@features/profile/profile.routes') },
      { path: 'more', loadComponent: () => import('@layout/more.page') },
      {
        path: 'w/:workspace',
        canActivate: [inWorkspace],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'projects' },
          { path: 'people', loadChildren: () => import('@features/members/members.routes') },
          { path: 'teams', loadChildren: () => import('@features/teams/teams.routes') },
          { path: 'roles', loadChildren: () => import('@features/roles/roles.routes') },
          { path: 'activity', loadChildren: () => import('@features/activity/activity.routes') },
          {
            path: 'settings',
            loadChildren: () =>
              import('@features/workspaces/workspaces.routes').then(
                (slice) => slice.workspaceSettingsRoutes,
              ),
          },
          { path: '', loadChildren: () => import('@features/projects/projects.routes') },
        ],
      },
      { path: '**', loadComponent: () => import('@shared/components/missing.component') },
    ],
  },
];
