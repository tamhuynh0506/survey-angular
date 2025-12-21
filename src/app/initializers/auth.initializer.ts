import { AuthService } from '@/app/services/auth.service';
import { firstValueFrom, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

export function authInitializer(
  authService: AuthService
) {
  return async () => {
    try {
      await firstValueFrom(
        authService.refreshToken().pipe(
          switchMap(() => authService.fetchCurrentUser()),
          catchError(() => {
            authService.setUser(null);
            return of(null);
          })
        )
      );
    } catch {
      authService.setUser(null);
    }
  };
}
