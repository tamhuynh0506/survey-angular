import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, Observable, switchMap } from 'rxjs';

import { User } from '@/app/interfaces/user.interface';
import { LOGIN_URL, REFRESH_TOKEN_URL } from '@/app/constants/api/auth-url.constant'
import { ME_URL } from '@/app/constants/api/user-url.constant';
import { LoginRequest ,LoginResponse, RefreshTokenResponse } from '@/app/interfaces/auth.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private _user = signal<User | null>(this.loadUser());
  user = this._user.asReadonly();

  isLoggedIn = computed(() => !!this._user());

  constructor(private http: HttpClient) { }

  login(credentials: LoginRequest): Observable<User | null> {
    return this.http.post<LoginResponse>(LOGIN_URL, credentials).pipe(
      tap((res: LoginResponse) => {
        localStorage.setItem('accessToken', res.accessToken);
        localStorage.setItem('refreshToken', res.refreshToken || '');
      }),
      switchMap(() => this.fetchCurrentUser())
    );
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    this.setUser(null)
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  setToken(newRefreshToken: string) {
    localStorage.setItem('refreshToken', newRefreshToken || '');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  refreshToken(): Observable<RefreshTokenResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return new Observable(observer => {
        observer.complete();
      });
    }

    return this.http.post<RefreshTokenResponse>(REFRESH_TOKEN_URL, { refreshToken }).pipe(
      tap((res: RefreshTokenResponse) => {
        localStorage.setItem('accessToken', res.newRefreshToken);
      })
    );
  }

  fetchCurrentUser() {
    return this.http.get<User>(ME_URL).pipe(
      tap(user => this.setUser(user))
    );
  }

  setUser(user: User | null) {
    this._user.set(user);
    localStorage.setItem('user', JSON.stringify(user));
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  }
}
