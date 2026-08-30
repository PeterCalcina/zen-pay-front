import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { toIsoDate } from '../core/dayjs';
import { DebtsApi } from '../data/debts.api';
import type { Debt } from '../models/debt';
import { Sheet } from '../shared/sheet';
import { parseAmount, roundMoney, splitInstallments } from '../shared/split-installments';
import { UiCheck } from '../ui/forms/ui-check';
import { UiDate } from '../ui/forms/ui-date';
import { UiInput } from '../ui/forms/ui-input';
import { UiStepper } from '../ui/forms/ui-stepper';
import { UiSwitch } from '../ui/forms/ui-switch';

@Component({
  selector: 'app-edit-debt-sheet',
  imports: [FormsModule, ReactiveFormsModule, Sheet, UiCheck, UiDate, UiInput, UiStepper, UiSwitch],
  template: `
    <app-sheet [open]="open()" title="Editar deuda" (closed)="closed.emit()">
      <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
        @if (lockedMoney()) {
          <p class="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Ya hay cobros. Solo podés cambiar el motivo y la fecha.
          </p>
        }
        <div>
          <label class="lbl" for="edit-debt-why">¿Por qué te debe?</label>
          <ui-input id="edit-debt-why" formControlName="description" type="text" maxlength="150" />
        </div>
        <div>
          <label class="lbl" for="edit-debt-amount">Monto</label>
          <ui-input
            id="edit-debt-amount"
            formControlName="totalAmount"
            type="text"
            inputmode="decimal"
            [readonly]="lockedMoney()"
            (input)="resyncRows()"
          />
        </div>
        @if (!form.controls.isInstallment.value) {
          <ui-switch formControlName="hasDueDate" (changed)="onDueToggle()">
            Tiene fecha de vencimiento
          </ui-switch>
          @if (form.controls.hasDueDate.value) {
            <div>
              <label class="lbl" for="edit-debt-date">¿Para cuándo?</label>
              <ui-date id="edit-debt-date" formControlName="dueDate" />
            </div>
          }
        }
        <ui-check formControlName="isInstallment" (changed)="onCuotasToggle()">
          Lo va a pagar en cuotas
        </ui-check>
        @if (form.controls.isInstallment.value) {
          <div>
            <span class="lbl">¿Cuántas cuotas?</span>
            <ui-stepper formControlName="totalInstallments" (changed)="resyncRows()" />
          </div>
          <div class="space-y-3">
            @for (row of rows(); track $index) {
              <div class="rounded-2xl border border-stone-200 p-3">
                <label class="lbl" [for]="'edit-debt-cuota-' + $index">Cuota {{ $index + 1 }}</label>
                <ui-input
                  [id]="'edit-debt-cuota-' + $index"
                  type="text"
                  inputmode="decimal"
                  [readonly]="lockedMoney()"
                  [ngModel]="row.amount"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="editRow($index, $event)"
                />
                <ui-switch
                  [ngModel]="row.hasDue"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="toggleRowDue($index, $event)"
                >
                  Esta cuota tiene vencimiento
                </ui-switch>
                @if (row.hasDue) {
                  <label class="lbl" [for]="'edit-debt-date-' + $index">¿Para cuándo?</label>
                  <ui-date
                    [id]="'edit-debt-date-' + $index"
                    [ngModel]="row.dueDate"
                    [ngModelOptions]="{ standalone: true }"
                    (ngModelChange)="editRowDate($index, $event)"
                  />
                }
              </div>
            }
          </div>
        }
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
export class EditDebtSheet {
  private readonly api = inject(DebtsApi);
  private readonly fb = inject(FormBuilder);

  readonly open = input(false);
  readonly debt = input<Debt | null>(null);
  readonly closed = output<void>();
  readonly saved = output<void>();
  readonly saving = signal(false);
  readonly error = signal('');
  readonly rows = signal<Array<{ amount: string; dueDate: string; hasDue: boolean }>>([]);
  readonly lockedMoney = signal(false);

  readonly form = this.fb.nonNullable.group({
    description: ['', Validators.required],
    totalAmount: ['', Validators.required],
    dueDate: [''],
    hasDueDate: [false],
    isInstallment: [false],
    totalInstallments: [2],
  });

  constructor() {
    effect(() => {
      const current = this.debt();
      if (!current || !this.open()) {
        return;
      }
      const locked = current.payments.length > 0;
      const hasDue =
        !current.isInstallment &&
        (current.hasDueDate || Boolean(toIsoDate(current.dueDate)));
      this.lockedMoney.set(locked);
      this.form.reset({
        description: current.description,
        totalAmount: current.totalAmount.toFixed(2),
        dueDate: toIsoDate(current.dueDate) ?? '',
        hasDueDate: hasDue,
        isInstallment: current.isInstallment,
        totalInstallments: Math.max(2, current.totalInstallments || 2),
      });
      if (locked) {
        this.form.controls.totalAmount.disable({ emitEvent: false });
        this.form.controls.isInstallment.disable({ emitEvent: false });
        this.form.controls.totalInstallments.disable({ emitEvent: false });
      } else {
        this.form.controls.totalAmount.enable({ emitEvent: false });
        this.form.controls.isInstallment.enable({ emitEvent: false });
        this.form.controls.totalInstallments.enable({ emitEvent: false });
      }
      const count = Math.max(2, current.totalInstallments || 2);
      const amounts = current.installments.length
        ? current.installments.map((row) => row.amount.toFixed(2))
        : splitInstallments(current.totalAmount, count).map((value) => value.toFixed(2));
      this.rows.set(
        amounts.map((amount, index) => {
          const dueDate = toIsoDate(current.installments[index]?.dueDate) ?? '';
          return { amount, dueDate, hasDue: Boolean(dueDate) };
        }),
      );
      this.error.set('');
    });
  }

  onDueToggle() {
    if (!this.form.controls.hasDueDate.value) {
      this.form.controls.dueDate.setValue('');
    }
  }

  onCuotasToggle() {
    if (this.lockedMoney()) {
      return;
    }
    if (this.form.controls.isInstallment.value) {
      this.resyncRows();
    }
  }

  resyncRows() {
    if (this.lockedMoney()) {
      return;
    }
    const total = parseAmount(this.form.controls.totalAmount.value);
    const count = Math.max(2, Number(this.form.controls.totalInstallments.value) || 2);
    const prev = this.rows();
    const amounts =
      !Number.isFinite(total) || total <= 0
        ? Array.from({ length: count }, () => '0.00')
        : splitInstallments(total, count).map((value) => value.toFixed(2));
    this.rows.set(
      amounts.map((amount, index) => ({
        amount,
        dueDate: prev[index]?.dueDate ?? '',
        hasDue: prev[index]?.hasDue ?? false,
      })),
    );
  }

  editRow(index: number, value: string) {
    if (this.lockedMoney()) {
      return;
    }
    const next = this.rows().map((row) => ({ ...row }));
    next[index].amount = value;
    if (index < next.length - 1) {
      const total = parseAmount(this.form.controls.totalAmount.value);
      const used = next.slice(0, -1).reduce((sum, row) => sum + (parseAmount(row.amount) || 0), 0);
      next[next.length - 1].amount = Math.max(0, roundMoney(total - used)).toFixed(2);
    }
    this.rows.set(next);
  }

  toggleRowDue(index: number, on: boolean) {
    const next = this.rows().map((row) => ({ ...row }));
    next[index].hasDue = on;
    if (!on) {
      next[index].dueDate = '';
    }
    this.rows.set(next);
  }

  editRowDate(index: number, value: string) {
    const next = this.rows().map((row) => ({ ...row }));
    next[index].dueDate = value;
    next[index].hasDue = Boolean(value) || next[index].hasDue;
    this.rows.set(next);
  }

  submit() {
    const current = this.debt();
    const amount = parseAmount(this.form.controls.totalAmount.value);
    if (!current || this.form.invalid || !Number.isFinite(amount) || amount <= 0) {
      this.form.markAllAsTouched();
      this.error.set('Indicá de qué se trata y un monto mayor a cero.');
      return;
    }

    const value = this.form.getRawValue();
    const installment = value.isInstallment;
    const dated = value.hasDueDate;
    const dates = this.rows().map((row, index) => ({
      number: index + 1,
      dueDate: row.hasDue ? toIsoDate(row.dueDate) ?? null : null,
    }));
    const rows = this.rows()
      .map((row, index) => ({
        number: index + 1,
        amount: parseAmount(row.amount),
        dueDate: row.hasDue ? toIsoDate(row.dueDate) ?? null : null,
      }))
      .filter((row) => Number.isFinite(row.amount) && row.amount > 0);

    this.saving.set(true);
    this.error.set('');
    this.api
      .update(current.id, {
        description: value.description.trim(),
        dueDate: installment
          ? dates.find((row) => row.dueDate)?.dueDate ?? null
          : dated
            ? toIsoDate(value.dueDate) ?? null
            : null,
        ...(this.lockedMoney()
          ? { installments: installment ? dates : undefined }
          : {
              totalAmount: amount,
              isInstallment: installment,
              totalInstallments: installment ? Number(value.totalInstallments) || rows.length : 1,
              installments: installment ? rows : undefined,
            }),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.saved.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(apiErrorMessage(err));
        },
      });
  }
}
