import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { DebtorsApi } from '../data/debtors.api';
import type { DebtorDetail } from '../models/debtor';
import { Sheet } from '../shared/sheet';
import { UiInput } from '../ui/forms/ui-input';

@Component({
  selector: 'app-edit-person-sheet',
  imports: [ReactiveFormsModule, Sheet, UiInput],
  template: `
    <app-sheet [open]="open()" title="Editar persona" (closed)="closed.emit()">
        <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
          <div>
            <label class="lbl" for="edit-name">Nombre</label>
            <ui-input id="edit-name" formControlName="name" type="text" maxlength="50" />
          </div>
          <div>
            <label class="lbl" for="edit-phone">Teléfono</label>
            <ui-input
              id="edit-phone"
              formControlName="phone"
              type="tel"
              inputmode="tel"
              maxlength="20"
            />
          </div>
          @if (error()) {
            <p class="text-sm text-red-700">{{ error() }}</p>
          }
          <button class="btn-primary w-full" [disabled]="saving()" type="submit">
            {{ saving() ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </form>
    </app-sheet>
  `,
})
export class EditPersonSheet {
  private readonly api = inject(DebtorsApi);
  private readonly fb = inject(FormBuilder);

  readonly open = input(false);
  readonly person = input<DebtorDetail | null>(null);
  readonly closed = output<void>();
  readonly saved = output<DebtorDetail>();
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    phone: [''],
  });

  constructor() {
    effect(() => {
      const current = this.person();
      if (current && this.open()) {
        this.form.reset({
          name: current.name,
          phone: current.phone ?? '',
        });
        this.error.set('');
      }
    });
  }

  submit() {
    const current = this.person();
    if (!current || this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Escribí el nombre.');
      return;
    }

    const { name, phone } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set('');
    this.api.update(current.id, { name: name.trim(), phone: phone.trim() || undefined }).subscribe({
      next: (person) => {
        this.saving.set(false);
        this.saved.emit(person);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
