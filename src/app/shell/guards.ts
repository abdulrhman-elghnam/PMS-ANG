import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Session } from '../server/session';
import { Workspaces } from './workspaces';

export const signedIn: CanActivateFn = async (_, { url }) => {
  const [session, router] = [inject(Session), inject(Router)];
  if (await session.start()) return true;
  return router.createUrlTree(['/sign-in'], { queryParams: url === '/' ? {} : { next: url } });
};

export const signedOut: CanActivateFn = async () => {
  const [session, router] = [inject(Session), inject(Router)];
  return !(await session.start()) || router.createUrlTree(['/']);
};

export const sessionKnown: CanActivateFn = async () => {
  await inject(Session).start();
  return true;
};

export const workspacesKnown: CanActivateFn = async () => {
  const [session, workspaces] = [inject(Session), inject(Workspaces)];
  if (await session.start()) await session.insist(() => workspaces.start());
  return true;
};

export const inSomeWorkspace: CanActivateFn = async () => {
  const [session, workspaces, router] = [inject(Session), inject(Workspaces), inject(Router)];
  if (!(await session.start())) return true;
  await session.insist(() => workspaces.start());
  return !!workspaces.current() || router.createUrlTree(['/new-workspace']);
};

export const inWorkspace: CanActivateFn = async ({ params }) => {
  const [session, workspaces, router] = [inject(Session), inject(Workspaces), inject(Router)];
  if (!(await session.start())) return true;
  await session.insist(() => workspaces.start());
  return workspaces.enter(String(params['workspace'])) || router.createUrlTree(['/missing']);
};
