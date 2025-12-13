import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError, switchMap, catchError, finalize, tap } from 'rxjs';
import { AuthService } from '@/app/services/auth.service'
import { SpinnerService } from '@/app/services/spinner.service';
import { Router } from '@angular/router';
import { LOGIN_URL, REFRESH_TOKEN_URL, REGISTER_URL } from '@/app/constants/api/authUrl.constant';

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
      const token = this.authService.getToken();
      if (token) {
        request = req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
            'X-App': 'AngularApp'
          }
        });
      }
    }

    return next.handle(request).pipe(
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
              Authorization: `Bearer ${newToken}`,
              'X-App': 'AngularApp'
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
