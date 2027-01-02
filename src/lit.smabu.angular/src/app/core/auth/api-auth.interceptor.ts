import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../../api/generated/smabu-api-client';

export const apiAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const apiBase = new URL(inject(API_BASE_URL));
  const requestUrl = new URL(request.url, globalThis.location.origin);
  const basePath = apiBase.pathname.replace(/\/+$/, '');
  const isApiRequest =
    requestUrl.origin === apiBase.origin &&
    (basePath === '' || requestUrl.pathname === basePath || requestUrl.pathname.startsWith(`${basePath}/`));

  if (!isApiRequest) {
    return next(request);
  }

  const auth = inject(AuthService);
  if (!auth.isAuthenticated()) {
    return next(request);
  }

  return from(auth.acquireApiToken()).pipe(
    switchMap((token) => next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }))),
  );
};
