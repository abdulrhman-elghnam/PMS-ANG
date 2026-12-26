import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Session } from './session.service';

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
