import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, retry, throwError, timeout, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${environment.apiUrl}/`)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const token = authService.getToken();
  let headers = req.headers.set('Accept', 'application/json');
  if (token) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  const canRetry = req.method === 'GET' || req.method === 'HEAD';
  return next(req.clone({ headers })).pipe(
    timeout(environment.apiTimeout),
    retry({
      count: canRetry ? 2 : 0,
      delay: (error, retryCount) => {
        if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
          return timer(retryCount * 1000);
        }
        return throwError(() => error);
      }
    }),
    catchError(error => {
      if (environment.enableLogging) {
        console.error('API Error:', error);
      }
      if (error instanceof HttpErrorResponse && error.status === 401 && token) {
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
