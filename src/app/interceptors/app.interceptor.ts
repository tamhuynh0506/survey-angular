import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse,
  HttpResponse
} from '@angular/common/http';
import { Observable, throwError, switchMap, catchError, finalize, tap, map } from 'rxjs';
import { AuthService } from '@/app/services/auth.service'
import { SpinnerService } from '@/app/services/spinner.service';
import { Router } from '@angular/router';
import { LOGIN_URL, REFRESH_TOKEN_URL, REGISTER_URL } from '@/app/constants/api/auth-url.constant';
import { ApiResponse } from '@/app/interfaces/api-response.interface'

@Injectable()
export class AppInterceptor implements HttpInterceptor {

  private isRefreshing = false;

  constructor(
    private authService: AuthService,
    private spinner: SpinnerService,
    private router: Router
  ) { }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    this.spinner.show();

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

    // Only add auth headers to protected endpoints
    if (!isPublicEndpoint) {
      const accessToken = this.authService.getAccessToken();
      if (accessToken) {
        request = req.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`
          }
        });
      }
    }

    return next.handle(request).pipe(
      map((event) => {
        if (event instanceof HttpResponse) {
          const body = event.body as ApiResponse<unknown>;

          // Backend returned our standard format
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
        // Only handle 401 for protected routes
        if (error.status === 401 && !isPublicEndpoint) {
          return this.handle401Error(request, next);
        }

        if (error.status >= 500) {
          console.error('Server error:', error);
        }

        return throwError(() => error);
      }),
      finalize(() => this.spinner.hide())
    );
  }

  private handle401Error(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {

    if (!this.isRefreshing) {
      this.isRefreshing = true;

      return this.authService.refreshToken().pipe(
        switchMap((res: any) => {
          this.isRefreshing = false;

          const newToken = res.newRefreshToken;
          // Update token in auth service
          this.authService.setToken(newToken);

          const clonedReq = req.clone({
            setHeaders: {
              Authorization: `Bearer ${newToken}`
            }
          });

          return next.handle(clonedReq);
        }),

        catchError(err => {
          this.isRefreshing = false;
          this.authService.logout();

          this.router.navigate(['/login']);

          return throwError(() => err);
        })
      );
    }

    // If already refreshing, wait and retry with current token
    return throwError(() => new Error('Token refresh in progress'));
  }
}
