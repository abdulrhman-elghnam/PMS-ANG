import type { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Language } from '../language/language';
import { Session } from './session';

export const serverRequests: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const language = inject(Language);

  const send = () => {
    const headers: Record<string, string> = { 'Accept-Language': language.code() };
    if (session.token) headers['Authorization'] = `Bearer ${session.token}`;
    return next(
      request.clone({
        url: environment.server + request.url,
        withCredentials: true,
        setHeaders: headers,
      }),
    );
  };

  if (request.url.startsWith('/auth/')) return send();

  const used = session.token;
  return send().pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error);
      const renewed = session.token === used ? session.renew() : Promise.resolve(true);
      return from(renewed).pipe(switchMap((ok) => (ok ? send() : throwError(() => error))));
    }),
  );
};
