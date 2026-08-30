import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { dueUrgency, formatDate } from '../core/dayjs';
import { DebtorsApi } from '../data/debtors.api';
import { DebtsApi } from '../data/debts.api';
import { PaymentsApi } from '../data/payments.api';
import { debtStatusLabel, type Debt } from '../models/debt';
import type { DebtorDetail, DebtorListItem } from '../models/debtor';
import type { Payment } from '../models/payment';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { EmptyState } from '../shared/empty-state';
import { MoneyPipe } from '../shared/money';
import { Skeleton } from '../shared/skeleton';
import { debtFilterLabels, debtMatchesFilter, type DebtFilter } from './debt-filters';
import { AddDebtSheet } from './add-debt.sheet';
import { AddPaymentSheet } from './add-payment.sheet';
import { EditDebtSheet } from './edit-debt.sheet';
import { EditPersonSheet } from './edit-person.sheet';

type Ask = { title: string; text: string; ok: string; run: () => void };

@Component({
  selector: 'app-debtor-detail',
  imports: [
    RouterLink,
    EmptyState,
    MoneyPipe,
    Skeleton,
    AddDebtSheet,
    AddPaymentSheet,
    EditDebtSheet,
    EditPersonSheet,
    ConfirmDialog,
  ],
  template: `
    <main class="page">
      <a class="mb-4 inline-flex min-h-12 items-center text-stone-600" routerLink="/deudores">
        ← Personas
      </a>

      @if (notice()) {
        <p class="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">{{ notice() }}</p>
      }
      @if (error()) {
        <p class="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-red-700">{{ error() }}</p>
      }

      @if (loading()) {
        <app-skeleton [count]="2" />
      } @else if (person(); as current) {
        <header class="mb-6">
          <h1 class="text-3xl font-semibold text-stone-900">{{ current.name }}</h1>
          <p class="mt-1 text-stone-500">{{ current.phone || 'Sin teléfono' }}</p>
          <div class="mt-3 flex flex-wrap gap-4 text-sm font-medium">
            <button class="btn-fill text-emerald-800" type="button" (click)="editOpen.set(true)">
              Editar
            </button>
            <button class="btn-fill text-red-700" type="button" (click)="askRemovePerson()">
              Borrar
            </button>
          </div>
          <p class="mt-4 text-2xl font-semibold text-emerald-800">
            {{ current.remainingTotal | money }}
            <span class="block text-sm font-normal text-stone-500">lo que falta</span>
          </p>
        </header>

        <div class="mb-4">
          <button class="btn-secondary w-full" type="button" (click)="debtOpen.set(true)">
            Agregar deuda
          </button>
        </div>

        @if (current.debts.length === 0) {
          <app-empty-state
            title="Aún no hay deudas"
            text="Registrá lo que te debe esta persona."
          />
        } @else {
          <div class="mb-4 flex flex-wrap gap-2">
            @for (chip of chips(); track chip.id) {
              <button
                class="min-h-10 rounded-full px-3 text-sm font-medium"
                [class]="
                  filter() === chip.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white text-stone-700 shadow-sm'
                "
                type="button"
                (click)="filter.set(chip.id)"
              >
                {{ chip.label }}
                <span class="tabular-nums opacity-80">{{ chip.count }}</span>
              </button>
            }
          </div>
          @if (visible().length === 0) {
            <app-empty-state title="Nada en este filtro" [text]="emptyFilterText()" />
          } @else {
          <div class="space-y-4">
            @for (debt of visible(); track debt.id) {
              <article [class]="cardClass(debt)">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <h2 class="text-lg font-medium text-stone-900">{{ debt.description }}</h2>
                    @if (dueHint(debt); as hint) {
                      <p [class]="hint.cls">{{ hint.text }}</p>
                    }
                  </div>
                  @if (debt.status !== 'PENDING') {
                    <span
                      class="shrink-0 rounded-full px-3 py-1 text-sm font-medium"
                      [class]="statusClass(debt.status)"
                    >
                      {{ labels[debt.status] }}
                    </span>
                  }
                </div>

                <div class="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <p class="text-xs text-stone-500">Falta</p>
                    <p class="text-2xl font-semibold text-stone-900">
                      {{ debt.remainingAmount | money }}
                    </p>
                  </div>
                  <p class="text-sm text-stone-500">de {{ debt.totalAmount | money }}</p>
                </div>

                @if (debt.isInstallment && debt.installments.length) {
                  <section class="mt-4">
                    <h3 class="text-xs font-semibold tracking-wide text-stone-400 uppercase">
                      Cuotas
                    </h3>
                    <ul class="mt-2 space-y-2">
                      @for (row of debt.installments; track row.id) {
                        <li
                          class="flex items-start justify-between gap-3 rounded-2xl bg-stone-900/[0.04] px-3 py-2 text-sm"
                        >
                          <div class="min-w-0">
                            <p class="font-medium text-stone-800">Cuota {{ row.number }}</p>
                            @if (row.dueDate && row.remaining > 0) {
                              <p class="text-xs text-stone-500">Vence {{ formatDate(row.dueDate) }}</p>
                            }
                          </div>
                          <div class="shrink-0 text-right">
                            @if (row.remaining <= 0) {
                              <p class="font-medium text-emerald-800">Pagada</p>
                              <p class="text-xs text-stone-500">{{ row.amount | money }}</p>
                            } @else if (row.remaining < row.amount) {
                              <p class="font-medium text-stone-900">
                                Falta {{ row.remaining | money }}
                              </p>
                              <p class="text-xs text-stone-500">de {{ row.amount | money }}</p>
                            } @else {
                              <p class="font-medium text-stone-900">{{ row.amount | money }}</p>
                              <p class="text-xs text-stone-500">Pendiente</p>
                            }
                          </div>
                        </li>
                      }
                    </ul>
                  </section>
                }

                @if (debt.payments.length) {
                  <section class="mt-4">
                    <h3 class="text-xs font-semibold tracking-wide text-stone-400 uppercase">
                      Cobros
                    </h3>
                    <ul class="mt-1 divide-y divide-stone-200/80">
                      @for (payment of debt.payments; track payment.id) {
                        <li class="flex items-start justify-between gap-3 py-3 text-sm">
                          <div class="min-w-0">
                            <p class="text-stone-700">
                              {{ formatDate(payment.paymentDate) }}
                              @if (payment.installmentNumber) {
                                · cuota {{ payment.installmentNumber }}
                              }
                            </p>
                            @if (payment.notes) {
                              <p class="text-stone-500">{{ payment.notes }}</p>
                            }
                            <div class="mt-1 flex gap-3 text-xs font-medium">
                              <button class="btn-fill text-emerald-800" type="button" (click)="openEditPay(payment)">
                                Editar
                              </button>
                              <button class="btn-fill text-red-700" type="button" (click)="askUndoPay(payment.id)">
                                Deshacer
                              </button>
                            </div>
                          </div>
                          <p class="shrink-0 font-medium text-stone-900">
                            {{ payment.amountPaid | money }}
                          </p>
                        </li>
                      }
                    </ul>
                  </section>
                }

                <div class="mt-3 flex flex-wrap gap-4 border-t border-stone-200/70 pt-3 text-sm font-medium">
                  @if (debt.remainingAmount > 0) {
                    <button class="btn-fill text-emerald-800" type="button" (click)="openPayment(debt.id)">
                      Registrar cobro
                    </button>
                  }
                  <button class="btn-fill text-emerald-800" type="button" (click)="openEditDebt(debt.id)">
                    Editar deuda
                  </button>
                  <button class="btn-fill text-red-700" type="button" (click)="askRemoveDebt(debt.id)">
                    Borrar
                  </button>
                </div>
              </article>
            }
          </div>
          }
        }

        <button
          class="fab"
          type="button"
          [disabled]="current.remainingTotal <= 0"
          (click)="openPayment()"
        >
          + Registrar cobro
        </button>
      }

      @if (person(); as current) {
        <app-add-debt-sheet
          [open]="debtOpen()"
          [debtorId]="current.id"
          [people]="people()"
          (closed)="debtOpen.set(false)"
          (created)="onSaved('¡Deuda guardada con éxito!')"
        />
        <app-add-payment-sheet
          [open]="payOpen()"
          [debts]="current.debts"
          [payment]="editingPay()"
          [lockedDebtId]="payDebtId()"
          (closed)="closePay()"
          (created)="onSaved(editingPay() ? '¡Cobro actualizado!' : '¡Cobro guardado con éxito!')"
        />
        <app-edit-person-sheet
          [open]="editOpen()"
          [person]="current"
          (closed)="editOpen.set(false)"
          (saved)="onEdited($event)"
        />
        <app-edit-debt-sheet
          [open]="editDebtOpen()"
          [debt]="editingDebt()"
          (closed)="editDebtOpen.set(false)"
          (saved)="onSaved('¡Deuda actualizada!')"
        />
      }

      <app-confirm-dialog
        [open]="!!ask()"
        [title]="ask()?.title || ''"
        [text]="ask()?.text || ''"
        [confirmLabel]="ask()?.ok || 'Sí'"
        (closed)="ask.set(null)"
        (confirmed)="runAsk()"
      />
    </main>
  `,
})
export class DebtorDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(DebtorsApi);
  private readonly debtsApi = inject(DebtsApi);
  private readonly paymentsApi = inject(PaymentsApi);

  readonly labels = debtStatusLabel;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly notice = signal('');
  readonly person = signal<DebtorDetail | null>(null);
  readonly debtOpen = signal(false);
  readonly payOpen = signal(false);
  readonly editOpen = signal(false);
  readonly editDebtOpen = signal(false);
  readonly editingDebtId = signal('');
  readonly editingPay = signal<Payment | null>(null);
  readonly payDebtId = signal('');
  readonly people = signal<DebtorListItem[]>([]);
  readonly ask = signal<Ask | null>(null);
  readonly filter = signal<DebtFilter>('open');
  readonly editingDebt = computed(
    () => this.person()?.debts.find((debt) => debt.id === this.editingDebtId()) ?? null,
  );
  readonly visible = computed(() => {
    const current = this.filter();
    return (this.person()?.debts ?? []).filter((debt) => debtMatchesFilter(debt, current));
  });
  readonly chips = computed(() => {
    const debts = this.person()?.debts ?? [];
    const selected = this.filter();
    return (['all', 'open', 'late', 'soon', 'paid'] as const)
      .map((id) => ({
        id,
        label: debtFilterLabels[id],
        count: debts.filter((debt) => debtMatchesFilter(debt, id)).length,
      }))
      .filter((chip) => chip.id === 'all' || chip.id === selected || chip.count > 0);
  });
  readonly emptyFilterText = computed(() => {
    if (this.filter() === 'open') {
      return 'No le falta pagar nada. Tocá Pagadas o Todas para ver el historial.';
    }
    if (this.filter() === 'late') {
      return 'Ninguna está atrasada.';
    }
    if (this.filter() === 'soon') {
      return 'Nada vence esta semana.';
    }
    if (this.filter() === 'paid') {
      return 'Todavía no hay deudas saldadas.';
    }
    return 'Probá otro filtro.';
  });

  ngOnInit() {
    this.route.paramMap.subscribe(() => {
      this.reload();
    });
  }

  formatDate = formatDate;

  cardClass(debt: Debt) {
    const tone = debt.status === 'PAID' ? 'none' : dueUrgency(debt.dueDate);
    if (tone === 'late') {
      return 'rounded-3xl bg-red-50 p-5 shadow-sm ring-1 ring-red-100';
    }
    if (tone === 'soon') {
      return 'rounded-3xl bg-amber-50 p-5 shadow-sm ring-1 ring-amber-100';
    }
    return 'rounded-3xl bg-white p-5 shadow-sm';
  }

  dueHint(debt: Debt) {
    if (debt.status === 'PAID') {
      return debt.isInstallment
        ? { text: `${debt.totalInstallments} cuotas`, cls: 'mt-1 text-sm text-stone-500' }
        : null;
    }
    const urgency = dueUrgency(debt.dueDate);
    const parts: string[] = [];
    if (debt.dueDate) {
      parts.push(
        urgency === 'late'
          ? `Venció el ${formatDate(debt.dueDate)}`
          : `Vence el ${formatDate(debt.dueDate)}`,
      );
    }
    if (debt.isInstallment) {
      parts.push(`${debt.totalInstallments} cuotas`);
    }
    if (!parts.length) {
      return null;
    }
    const cls =
      urgency === 'late'
        ? 'mt-1 text-sm font-medium text-red-800'
        : urgency === 'soon'
          ? 'mt-1 text-sm font-medium text-amber-900'
          : 'mt-1 text-sm text-stone-500';
    return { text: parts.join(' · '), cls };
  }

  statusClass(status: string) {
    if (status === 'PAID') {
      return 'bg-emerald-50 text-emerald-800';
    }
    if (status === 'OVERDUE') {
      return 'bg-red-50 text-red-700';
    }
    if (status === 'PARTIAL') {
      return 'bg-amber-50 text-amber-800';
    }
    return 'bg-stone-100 text-stone-700';
  }

  openPayment(debtId = '') {
    this.editingPay.set(null);
    this.payDebtId.set(debtId);
    this.payOpen.set(true);
  }

  openEditPay(payment: Payment) {
    this.editingPay.set(payment);
    this.payDebtId.set('');
    this.payOpen.set(true);
  }

  closePay() {
    this.payOpen.set(false);
    this.editingPay.set(null);
    this.payDebtId.set('');
  }

  openEditDebt(id: string) {
    this.editingDebtId.set(id);
    this.editDebtOpen.set(true);
  }

  onSaved(message: string) {
    this.debtOpen.set(false);
    this.closePay();
    this.editDebtOpen.set(false);
    this.notice.set(message);
    this.reload();
  }

  askUndoPay(id: string) {
    this.ask.set({
      title: '¿Deshacer este cobro?',
      text: 'Vuelve a sumarse a lo que falta.',
      ok: 'Deshacer',
      run: () =>
        this.paymentsApi.remove(id).subscribe({
          next: () => this.onSaved('Cobro deshecho.'),
          error: (err: HttpErrorResponse) => this.error.set(apiErrorMessage(err)),
        }),
    });
  }

  askRemoveDebt(id: string) {
    this.ask.set({
      title: '¿Borrar esta deuda?',
      text: 'Se van también los cobros de esta deuda.',
      ok: 'Borrar',
      run: () =>
        this.debtsApi.remove(id).subscribe({
          next: () => this.onSaved('Deuda borrada.'),
          error: (err: HttpErrorResponse) => this.error.set(apiErrorMessage(err)),
        }),
    });
  }

  askRemovePerson() {
    const current = this.person();
    if (!current) {
      return;
    }
    this.ask.set({
      title: `¿Borrar a ${current.name}?`,
      text: 'Se borra la persona y todo lo que le anotaste.',
      ok: 'Borrar',
      run: () =>
        this.api.remove(current.id).subscribe({
          next: () => void this.router.navigateByUrl('/deudores'),
          error: (err: HttpErrorResponse) => this.error.set(apiErrorMessage(err)),
        }),
    });
  }

  runAsk() {
    const next = this.ask();
    this.ask.set(null);
    next?.run();
  }

  onEdited(person: DebtorDetail) {
    this.editOpen.set(false);
    this.person.set(person);
    this.notice.set('Datos actualizados.');
  }

  private reload() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      return;
    }
    this.loading.set(true);
    this.reloadPeople();
    this.api.findOne(id).subscribe({
      next: (person) => {
        this.person.set(person);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  private reloadPeople() {
    this.api.list().subscribe({
      next: (people) => this.people.set(people),
    });
  }
}
