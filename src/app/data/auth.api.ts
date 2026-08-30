import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Session } from '../core/session';
import type { Profile } from '../models/profile';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly session = inject(Session);

  login(identifier: string, password: string) {
    return this.http
      .post<{ accessToken: string; profile: Profile }>(`${environment.apiUrl}/auth/login`, {
        identifier,
        password,
      })
      .pipe(tap((res) => this.session.setToken(res.accessToken)));
  }

  me() {
    return this.http.get<{ profile: Profile }>(`${environment.apiUrl}/auth/me`);
  }

  logout() {
    this.session.setToken(null);
  }
}
