import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_URL } from '../config/api-url.token';
import { Language } from '../language/language.service';

export const apiInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    request.clone({
      url: inject(API_URL) + request.url,
      withCredentials: true,
      setHeaders: { 'Accept-Language': inject(Language).code() },
    }),
  );
