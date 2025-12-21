import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpErrorResponse,
  HttpResponse
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, throwError, switchMap, catchError, finalize, map } from 'rxjs';
import { AuthService } from '@/app/services/auth.service';
import { SpinnerService } from '@/app/services/spinner.service';
import { Router } from '@angular/router';
import {
  LOGIN_URL,
  REFRESH_TOKEN_URL,
  REGISTER_URL
} from '@/app/constants/api/auth-url.constant';
import { ApiResponse } from '@/app/interfaces/api-response.interface';

let isRefreshing = false;

export const appInterceptor: HttpInterceptorFn = (
  req: HttpRequest<any>,
  next: HttpHandlerFn
): Observable<HttpEvent<any>> => {

  const authService = inject(AuthService);
  const spinner = inject(SpinnerService);
  const router = inject(Router);

  spinner.show();

  const publicEndpoints = [
    LOGIN_URL,
    REFRESH_TOKEN_URL,
    REGISTER_URL,
    '/api/forgot-password',
    '/api/reset-password',
    '/api/verify-email',
    '/api/refresh-token'
  ];

  const isPublicEndpoint = publicEndpoints.some(endpoint =>
    req.url.includes(endpoint)
  );

  let request = req;

  // Add Authorization header only for protected endpoints
  if (!isPublicEndpoint) {
    const accessToken = authService.getAccessToken();
    if (accessToken) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${accessToken}`
        }
      });
    }
  }

  return next(request).pipe(
    map(event => {
      if (event instanceof HttpResponse) {
        const body = event.body as ApiResponse<unknown>;

        // Standard backend response
        if (body && 'status' in body && 'data' in body) {
          if (body.status >= 400) {
            throw new Error(body.message);
          }

          // Unwrap `data`
          return event.clone({
            body: body.data ?? null
          });
        }
      }
      return event;
    }),

    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isPublicEndpoint) {
        return handle401Error(request, next, authService, router);
      }

      if (error.status >= 500) {
        console.error('Server error:', error);
      }

      return throwError(() => error);
    }),

    finalize(() => spinner.hide())
  );
};

function handle401Error(
  req: HttpRequest<any>,
  next: HttpHandlerFn,
  authService: AuthService,
  router: Router
): Observable<HttpEvent<any>> {

  if (!isRefreshing) {
    isRefreshing = true;

    return authService.refreshToken().pipe(
      switchMap((res: any) => {
        isRefreshing = false;

        const newToken = res.newRefreshToken;

        authService.setToken(newToken);

        const clonedReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${newToken}`
          }
        });

        return next(clonedReq);
      }),

      catchError(err => {
        isRefreshing = false;
        authService.logout();
        router.navigate(['/login']);
        return throwError(() => err);
      })
    );
  }

  return throwError(() => new Error('Token refresh in progress'));
}
