import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { DebtorsApi } from '../data/debtors.api';
import type { DebtorListItem } from '../models/debtor';
import { Sheet } from '../shared/sheet';
import { UiInput } from '../ui/forms/ui-input';

@Component({
  selector: 'app-add-person-sheet',
  imports: [ReactiveFormsModule, Sheet, UiInput],
  template: `
    <app-sheet [open]="open()" title="Agregar persona" (closed)="closed.emit()">
        <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
          <div>
            <label class="lbl" for="add-name">Nombre</label>
            <ui-input id="add-name" formControlName="name" type="text" maxlength="50" />
          </div>
          <div>
            <label class="lbl" for="add-phone">Teléfono (opcional)</label>
            <ui-input
              id="add-phone"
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
            {{ saving() ? 'Guardando…' : 'Guardar persona' }}
          </button>
        </form>
    </app-sheet>
  `,
})
export class AddPersonSheet {
  private readonly api = inject(DebtorsApi);
  private readonly fb = inject(FormBuilder);

  readonly open = input(false);
  readonly closed = output<void>();
  readonly created = output<DebtorListItem>();
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    phone: [''],
  });

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Escribí el nombre de la persona.');
      return;
    }

    const { name, phone } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set('');
    this.api.create({ name: name.trim(), phone: phone.trim() || undefined }).subscribe({
      next: (person) => {
        this.saving.set(false);
        this.form.reset({ name: '', phone: '' });
        this.created.emit(person);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
