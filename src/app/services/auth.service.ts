import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, Observable } from 'rxjs';

import { LOGIN_URL, REFRESH_TOKEN_URL } from '@/app/constants/api/authUrl.constant'

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private http: HttpClient) { }

  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(LOGIN_URL, credentials).pipe(
      tap((res: any) => {
        localStorage.setItem('accessToken', res.data.accessToken);
        localStorage.setItem('refreshToken', res.data.refreshToken || '');
      })
    );
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  getToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  setToken(newRefreshToken: string) {
    localStorage.setItem('refreshToken', newRefreshToken || '');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  refreshToken(): Observable<any> {
    const refreshToken = this.getRefreshToken();

    return this.http.post(REFRESH_TOKEN_URL, { refreshToken }).pipe(
      tap((res: any) => {
        localStorage.setItem('accessToken', res.data.newRefreshToken);
      })
    );
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }
}
