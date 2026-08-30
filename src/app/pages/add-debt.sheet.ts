import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { formatDate, toIsoDate } from '../core/dayjs';
import { DebtsApi } from '../data/debts.api';
import type { DebtorListItem } from '../models/debtor';
import { formatMoney } from '../shared/money';
import { Sheet } from '../shared/sheet';
import { parseAmount, roundMoney, splitInstallments } from '../shared/split-installments';
import { UiCheck } from '../ui/forms/ui-check';
import { UiDate } from '../ui/forms/ui-date';
import { UiInput } from '../ui/forms/ui-input';
import { UiStepper } from '../ui/forms/ui-stepper';
import { UiSwitch } from '../ui/forms/ui-switch';

@Component({
  selector: 'app-add-debt-sheet',
  imports: [FormsModule, ReactiveFormsModule, Sheet, UiCheck, UiDate, UiInput, UiStepper, UiSwitch],
  template: `
    <app-sheet [open]="open()" [title]="sheetTitle()" (closed)="closed.emit()">
        <form class="space-y-4" [formGroup]="form" (ngSubmit)="onSubmit()">
          @if (form.controls.isInstallment.value) {
            <div class="grid grid-cols-2 gap-2 rounded-2xl bg-stone-100 p-1">
              <button
                class="min-h-12 rounded-xl text-sm font-medium transition active:scale-95"
                [class]="step() === 1 ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'"
                type="button"
                (click)="goDeuda()"
              >
                La deuda
              </button>
              <button
                class="min-h-12 rounded-xl text-sm font-medium transition active:scale-95"
                [class]="step() === 2 ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'"
                type="button"
                (click)="goCuotas()"
              >
                Las cuotas
              </button>
            </div>
          }

          <div class="space-y-4" [class.hidden]="step() !== 1">
            @if (!lockedId()) {
              <div class="relative">
                <label class="lbl" for="debt-who">¿Quién te debe?</label>
                <ui-input
                  id="debt-who"
                  type="text"
                  maxlength="50"
                  [ngModel]="personName()"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="onName($event)"
                  (focused)="onFocus()"
                  (blurred)="onBlur()"
                />
                @if (showList() && suggestions().length) {
                  <ul class="absolute z-10 mt-1 w-full overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg">
                    @for (person of suggestions(); track person.id) {
                      <li>
                      <button
                        class="flex min-h-12 w-full flex-col justify-center px-4 py-2 text-left text-stone-800 active:bg-stone-100"
                        type="button"
                        (mousedown)="pick(person); $event.preventDefault()"
                      >
                        <span class="font-medium">{{ person.name }}</span>
                        @if (person.phone) {
                          <span class="text-sm text-stone-500">{{ person.phone }}</span>
                        }
                      </button>
                      </li>
                    }
                  </ul>
                }
                @if (picked(); as current) {
                  <p class="mt-2 text-sm text-emerald-700">
                    Se anota en {{ current.name }}
                    @if (current.phone) {
                      · {{ current.phone }}
                    }
                  </p>
                } @else if (personName().trim()) {
                  <p class="mt-2 text-sm text-stone-500">Persona nueva: {{ personName() }}</p>
                }
              </div>
            }

            <div>
              <label class="lbl" for="debt-why">¿Por qué te debe?</label>
              <ui-input id="debt-why" formControlName="description" type="text" maxlength="150" />
            </div>
            <div>
              <label class="lbl" for="debt-amount">Monto</label>
              <ui-input
                id="debt-amount"
                formControlName="totalAmount"
                type="text"
                inputmode="decimal"
                placeholder="0.00"
                (input)="resyncRows()"
              />
            </div>
            @if (!form.controls.isInstallment.value) {
              <ui-switch formControlName="hasDueDate" (changed)="onDueToggle()">
                Tiene fecha de vencimiento
              </ui-switch>
              @if (form.controls.hasDueDate.value) {
                <div>
                  <label class="lbl" for="debt-date">¿Para cuándo?</label>
                  <ui-date id="debt-date" formControlName="dueDate" />
                </div>
              }
            }
            <ui-check formControlName="isInstallment" (changed)="onCuotasToggle()">
              Lo va a pagar en cuotas
            </ui-check>
          </div>
          @if (openedCuotas()) {
          <div class="space-y-4" [class.hidden]="step() !== 2">
            <button
              class="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2 text-left active:scale-[0.99]"
              type="button"
              (click)="goDeuda()"
            >
              <dl class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <div>
                  <dt class="text-stone-400">Quién</dt>
                  <dd class="font-medium text-stone-900">{{ breakdown().who }}</dd>
                </div>
                <div>
                  <dt class="text-stone-400">Por qué</dt>
                  <dd class="font-medium text-stone-900">{{ breakdown().why }}</dd>
                </div>
                <div>
                  <dt class="text-stone-400">Total</dt>
                  <dd class="font-medium text-stone-900">{{ breakdown().money }}</dd>
                </div>
                @if (form.controls.hasDueDate.value) {
                  <div>
                    <dt class="text-stone-400">Vence</dt>
                    <dd class="font-medium text-stone-900">{{ breakdown().date }}</dd>
                  </div>
                }
              </dl>
            </button>

            <div>
              <span class="lbl">¿Cuántas cuotas?</span>
              <ui-stepper formControlName="totalInstallments" (changed)="resyncRows()" />
            </div>
            <div class="space-y-3">
              @for (row of rows(); track $index) {
                <div class="rounded-2xl border border-stone-200 p-3">
                  <label class="lbl" [for]="'debt-cuota-' + $index">Cuota {{ $index + 1 }}</label>
                  <ui-input
                    [id]="'debt-cuota-' + $index"
                    type="text"
                    inputmode="decimal"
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
                    <label class="lbl" [for]="'debt-cuota-date-' + $index">¿Para cuándo?</label>
                    <ui-date
                      [id]="'debt-cuota-date-' + $index"
                      [ngModel]="row.dueDate"
                      [ngModelOptions]="{ standalone: true }"
                      (ngModelChange)="editRowDate($index, $event)"
                    />
                  }
                </div>
              }
              <p class="text-xs text-stone-500">Si no cierra exacto, la última queda con el resto.</p>
            </div>
          </div>
          }

          @if (error()) {
            <p class="text-sm text-red-700">{{ error() }}</p>
          }

          <div class="flex gap-3">
            @if (step() === 2) {
              <button class="btn-secondary flex-1" type="button" (click)="goDeuda()">
                Cambiar los datos
              </button>
            }
            <button class="btn-primary flex-1" [disabled]="saving()" type="submit">
              {{ submitLabel() }}
            </button>
          </div>
        </form>
    </app-sheet>
  `,
})
export class AddDebtSheet {
  private readonly api = inject(DebtsApi);
  private readonly fb = inject(FormBuilder);

  readonly open = input(false);
  readonly debtorId = input('');
  readonly people = input<DebtorListItem[]>([]);
  readonly closed = output<void>();
  readonly created = output<string>();
  readonly saving = signal(false);
  readonly error = signal('');
  readonly personName = signal('');
  readonly picked = signal<DebtorListItem | null>(null);
  readonly showList = signal(false);
  readonly rows = signal<Array<{ amount: string; dueDate: string; hasDue: boolean }>>([
    { amount: '0.00', dueDate: '', hasDue: false },
    { amount: '0.00', dueDate: '', hasDue: false },
  ]);
  readonly step = signal<1 | 2>(1);
  readonly openedCuotas = signal(false);

  readonly lockedId = computed(() => this.debtorId());
  readonly suggestions = computed(() => {
    const q = this.personName().trim().toLowerCase();
    if (!q || this.picked()) {
      return [];
    }
    return this.people()
      .filter(
        (person) =>
          person.name.toLowerCase().includes(q) || (person.phone ?? '').includes(q),
      )
      .slice(0, 6);
  });

  readonly who = computed(() => {
    const picked = this.picked();
    if (picked) {
      return picked.name;
    }
    const typed = this.personName().trim();
    if (typed) {
      return typed;
    }
    const id = this.lockedId();
    return this.people().find((person) => person.id === id)?.name || 'Esta persona';
  });

  readonly sheetTitle = computed(() =>
    this.step() === 2 ? 'Cómo te van a pagar' : 'Registrar deuda',
  );

  readonly submitLabel = computed(() => {
    if (this.saving()) {
      return 'Guardando…';
    }
    if (this.form.controls.isInstallment.value && this.step() === 1) {
      return 'Seguir a las cuotas';
    }
    return 'Guardar deuda';
  });

  readonly breakdown = signal({
    who: 'Esta persona',
    why: '—',
    money: '—',
    date: 'Sin fecha',
    count: '2',
  });

  readonly form = this.fb.nonNullable.group({
    description: ['', Validators.required],
    totalAmount: ['', Validators.required],
    dueDate: [''],
    hasDueDate: [false],
    isInstallment: [false],
    totalInstallments: [2],
  });

  onName(value: string) {
    this.personName.set(value);
    this.picked.set(null);
    this.showList.set(true);
  }

  onFocus() {
    if (this.personName().trim() && !this.picked()) {
      this.showList.set(true);
    }
  }

  onBlur() {
    this.showList.set(false);
  }

  pick(person: DebtorListItem) {
    this.picked.set(person);
    this.personName.set(person.name);
    this.showList.set(false);
  }

  onDueToggle() {
    if (!this.form.controls.hasDueDate.value) {
      this.form.controls.dueDate.setValue('');
    }
    this.refreshBreakdown();
  }

  onCuotasToggle() {
    if (this.form.controls.isInstallment.value) {
      this.goCuotas();
      return;
    }
    this.goDeuda();
  }

  goDeuda() {
    this.step.set(1);
    this.error.set('');
  }

  goCuotas() {
    this.form.controls.isInstallment.setValue(true);
    const count = Math.max(2, Number(this.form.controls.totalInstallments.value) || 2);
    this.form.controls.totalInstallments.setValue(count);
    this.resyncRows();
    this.step.set(2);
    this.openedCuotas.set(true);
    this.error.set('');
  }

  resyncRows() {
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
    this.refreshBreakdown();
  }

  private refreshBreakdown() {
    const amount = parseAmount(this.form.controls.totalAmount.value);
    const date = this.form.controls.hasDueDate.value ? this.form.controls.dueDate.value : '';
    this.breakdown.set({
      who: this.who(),
      why: this.form.controls.description.value.trim() || 'Sin detalle',
      money: Number.isFinite(amount) && amount > 0 ? `Bs ${formatMoney(amount)}` : 'Sin monto',
      date: date ? formatDate(date) : 'Aún no',
      count: String(Math.max(2, Number(this.form.controls.totalInstallments.value) || 2)),
    });
  }

  editRow(index: number, value: string) {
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

  onSubmit() {
    if (this.form.controls.isInstallment.value && this.step() === 1) {
      this.goCuotas();
      return;
    }
    this.submit();
  }

  submit() {
    const amount = parseAmount(this.form.controls.totalAmount.value);
    const locked = this.lockedId();
    const selected = this.picked();
    const name = this.personName().trim();

    if (!locked && !selected && !name) {
      this.error.set('Escribí el nombre de la persona.');
      this.goDeuda();
      return;
    }
    if (this.form.invalid || !Number.isFinite(amount) || amount <= 0) {
      this.form.markAllAsTouched();
      this.error.set('Indicá de qué se trata y un monto mayor a cero.');
      this.goDeuda();
      return;
    }

    const installment = this.form.controls.isInstallment.value;
    const dated = this.form.controls.hasDueDate.value;
    const rows = this.rows()
      .map((row, index) => ({
        number: index + 1,
        amount: parseAmount(row.amount),
        dueDate: row.hasDue ? toIsoDate(row.dueDate) : undefined,
      }))
      .filter((row) => Number.isFinite(row.amount) && row.amount > 0);

    this.saving.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    this.api
      .create({
        debtorId: locked || selected?.id,
        personName: locked || selected ? undefined : name,
        description: value.description.trim(),
        totalAmount: amount,
        dueDate: installment
          ? rows.find((row) => row.dueDate)?.dueDate
          : dated
            ? toIsoDate(value.dueDate)
            : undefined,
        isInstallment: installment,
        totalInstallments: installment ? Number(value.totalInstallments) || rows.length : 1,
        installments: installment ? rows : undefined,
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.resetForm();
          this.created.emit(res.debtorId);
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(apiErrorMessage(err));
        },
      });
  }

  private resetForm() {
    this.form.reset({
      description: '',
      totalAmount: '',
      dueDate: '',
      hasDueDate: false,
      isInstallment: false,
      totalInstallments: 2,
    });
    this.personName.set('');
    this.picked.set(null);
    this.rows.set([
      { amount: '0.00', dueDate: '', hasDue: false },
      { amount: '0.00', dueDate: '', hasDue: false },
    ]);
    this.openedCuotas.set(false);
    this.step.set(1);
  }
}
