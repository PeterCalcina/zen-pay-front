import { Injectable, signal } from '@angular/core';

const KEY = 'zenpay.token';

@Injectable({ providedIn: 'root' })
export class Session {
  readonly token = signal(localStorage.getItem(KEY));

  setToken(token: string | null) {
    this.token.set(token);
    if (token) {
      localStorage.setItem(KEY, token);
      return;
    }
    localStorage.removeItem(KEY);
  }
}
