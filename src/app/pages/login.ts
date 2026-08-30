import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { AuthApi } from '../data/auth.api';
import { UiInput } from '../ui/forms/ui-input';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, UiInput],
  template: `
    <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <p class="text-sm font-semibold tracking-[0.2em] text-emerald-700 uppercase">ZenPay</p>
      <h1 class="mt-2 text-3xl font-semibold text-stone-900">
        Hola, qué gusto tenerte aquí otra vez
      </h1>
      <p class="mt-2 text-stone-600">Ingresa con tu número de celular o CI.</p>

      <form class="mt-8 space-y-4" [formGroup]="form" (ngSubmit)="submit()">
        <div>
          <label class="lbl" for="login-id">Celular o CI</label>
          <ui-input
            id="login-id"
            formControlName="identifier"
            type="text"
            inputmode="numeric"
            autocomplete="username"
          />
        </div>
        <div>
          <label class="lbl" for="login-pass">Contraseña</label>
          <ui-input
            id="login-pass"
            formControlName="password"
            type="password"
            autocomplete="current-password"
          />
        </div>

        @if (error()) {
          <p class="rounded-2xl bg-red-50 px-4 py-3 text-red-700">{{ error() }}</p>
        }

        <button class="btn-primary w-full" [disabled]="saving()" type="submit">
          {{ saving() ? 'Entrando…' : 'Entrar' }}
        </button>
        <p class="text-center text-sm text-stone-500">
          Las cuentas las crea quien administra. Acá no se registra nadie.
        </p>
      </form>
    </main>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    identifier: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Falta el celular o CI, y la contraseña.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const { identifier, password } = this.form.getRawValue();
    this.auth.login(identifier.trim(), password).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigateByUrl('/dashboard');
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
