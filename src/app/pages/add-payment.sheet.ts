import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { PaymentsApi } from '../data/payments.api';
import type { Debt } from '../models/debt';
import type { Payment } from '../models/payment';
import { formatMoney } from '../shared/money';
import { Sheet } from '../shared/sheet';
import { parseAmount } from '../shared/split-installments';
import { UiInput } from '../ui/forms/ui-input';
import { UiSelect } from '../ui/forms/ui-select';

@Component({
  selector: 'app-add-payment-sheet',
  imports: [ReactiveFormsModule, Sheet, UiInput, UiSelect],
  template: `
    <app-sheet [open]="open()" [title]="sheetTitle()" (closed)="closed.emit()">
      <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
        @if (lockedDebt(); as debt) {
          <p class="rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-700">
            {{ debt.description }}
            · falta Bs {{ roomLabel(debt) }}
          </p>
        } @else if (!editing()) {
          <div>
            <label class="lbl" for="pay-debt">¿De qué cobro?</label>
            <ui-select
              id="pay-debt"
              formControlName="debtId"
              placeholder="Elegí la deuda"
              [options]="debtSelect()"
              (changed)="onDebtPicked()"
            />
          </div>
        }
        @if (cuotaSelect().length) {
          <div>
            <label class="lbl" for="pay-cuota">¿Qué cuota te pagó?</label>
            <ui-select
              id="pay-cuota"
              formControlName="installmentNumber"
              placeholder="Elegí la cuota"
              [options]="cuotaSelect()"
            />
            <p class="mt-1 text-xs text-stone-500">
              Si te dan menos, queda anotado en esa cuota. El resto de esa cuota sigue pendiente.
            </p>
          </div>
        }
        <div>
          <label class="lbl" for="pay-amount">Monto cobrado</label>
          <ui-input
            id="pay-amount"
            formControlName="amountPaid"
            type="text"
            inputmode="decimal"
            placeholder="0.00"
          />
        </div>
        <div>
          <label class="lbl" for="pay-notes">Nota (opcional)</label>
          <ui-input id="pay-notes" formControlName="notes" type="text" maxlength="150" />
        </div>
        @if (error()) {
          <p class="text-sm text-red-700">{{ error() }}</p>
        }
        <button class="btn-primary w-full" [disabled]="saving() || !selectedDebt()" type="submit">
          {{ saving() ? 'Guardando…' : editing() ? 'Guardar cambios' : 'Guardar cobro' }}
        </button>
      </form>
    </app-sheet>
  `,
})
export class AddPaymentSheet {
  private readonly api = inject(PaymentsApi);
  private readonly fb = inject(FormBuilder);

  readonly open = input(false);
  readonly debts = input<Debt[]>([]);
  readonly payment = input<Payment | null>(null);
  readonly lockedDebtId = input('');
  readonly closed = output<void>();
  readonly created = output<void>();
  readonly saving = signal(false);
  readonly error = signal('');
  readonly debtId = signal('');

  readonly form = this.fb.nonNullable.group({
    debtId: ['', Validators.required],
    amountPaid: ['', Validators.required],
    notes: [''],
    installmentNumber: [''],
  });

  readonly editing = computed(() => this.payment());

  readonly sheetTitle = computed(() => (this.editing() ? 'Editar cobro' : 'Registrar cobro'));

  readonly selectedDebt = computed(() => {
    const id = this.debtId();
    return this.debts().find((debt) => debt.id === id) ?? null;
  });

  readonly lockedDebt = computed(() => {
    if (this.payment()) {
      return null;
    }
    const id = this.lockedDebtId();
    return id ? this.debts().find((debt) => debt.id === id) ?? null : null;
  });

  readonly debtSelect = computed(() =>
    this.usableDebts().map((debt) => ({
      value: debt.id,
      label: `${debt.description} · falta Bs ${formatMoney(this.roomOn(debt))}`,
    })),
  );

  readonly cuotaOptions = computed(() => {
    const debt = this.selectedDebt();
    const current = this.payment();
    if (!debt?.isInstallment) {
      return [];
    }
    return debt.installments
      .map((row) => ({
        ...row,
        remaining: row.remaining + (current?.installmentNumber === row.number ? current.amountPaid : 0),
      }))
      .filter((row) => row.remaining > 0);
  });

  readonly cuotaSelect = computed(() =>
    this.cuotaOptions().map((row) => ({
      value: row.number,
      label: `Cuota ${row.number} · falta Bs ${formatMoney(row.remaining)}`,
    })),
  );

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const current = this.payment();
      this.error.set('');
      if (current) {
        this.form.reset({
          debtId: current.debtId,
          amountPaid: current.amountPaid.toFixed(2),
          notes: current.notes ?? '',
          installmentNumber: current.installmentNumber ? String(current.installmentNumber) : '',
        });
        this.debtId.set(current.debtId);
        return;
      }
      const locked = this.lockedDebt();
      const first = locked ?? this.usableDebts()[0];
      this.form.reset({
        debtId: first?.id ?? '',
        amountPaid: '',
        notes: '',
        installmentNumber: '',
      });
      this.debtId.set(first?.id ?? '');
    });
    effect(() => {
      if (!this.open() || this.payment()) {
        return;
      }
      const options = this.cuotaOptions();
      const current = Number(this.form.controls.installmentNumber.value);
      if (!options.length) {
        this.form.controls.installmentNumber.setValue('');
        return;
      }
      if (!current || !options.some((row) => row.number === current)) {
        this.form.controls.installmentNumber.setValue(String(options[0].number));
      }
    });
  }

  onDebtPicked() {
    this.debtId.set(this.form.controls.debtId.value);
  }

  usableDebts() {
    return this.debts().filter((debt) => this.roomOn(debt) > 0);
  }

  roomOn(debt: Debt) {
    const current = this.payment();
    return debt.remainingAmount + (current?.debtId === debt.id ? current.amountPaid : 0);
  }

  roomLabel(debt: Debt) {
    return formatMoney(this.roomOn(debt));
  }

  submit() {
    const amount = parseAmount(this.form.controls.amountPaid.value);
    if (this.form.invalid || !Number.isFinite(amount) || amount <= 0) {
      this.form.markAllAsTouched();
      this.error.set('Indicá cuánto te pagaron.');
      return;
    }

    const cuotas = this.cuotaOptions();
    const cuota = Number(this.form.controls.installmentNumber.value) || undefined;
    if (cuotas.length && !cuota) {
      this.error.set('Elegí qué cuota te pagó.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    const current = this.payment();
    const request = current
      ? this.api.update(current.id, {
          amountPaid: amount,
          notes: value.notes.trim() || undefined,
          installmentNumber: cuota,
        })
      : this.api.create({
          debtId: value.debtId,
          amountPaid: amount,
          notes: value.notes.trim() || undefined,
          installmentNumber: cuota,
        });

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.patchValue({ amountPaid: '', notes: '' });
        this.created.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
