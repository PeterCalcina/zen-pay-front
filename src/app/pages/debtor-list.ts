import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { DebtorsApi } from '../data/debtors.api';
import type { DebtorListItem } from '../models/debtor';
import { EmptyState } from '../shared/empty-state';
import { MoneyPipe } from '../shared/money';
import { Skeleton } from '../shared/skeleton';
import { UiInput } from '../ui/forms/ui-input';
import { AddDebtSheet } from './add-debt.sheet';

@Component({
  selector: 'app-debtor-list',
  imports: [FormsModule, RouterLink, EmptyState, MoneyPipe, Skeleton, AddDebtSheet, UiInput],
  template: `
    <main class="page">
      <header class="mb-5">
        <h1 class="text-3xl font-semibold text-stone-900">Personas que me deben</h1>
        <ui-input
          class="mt-4"
          type="search"
          placeholder="Buscar por nombre o teléfono"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
        />
      </header>

      @if (error()) {
        <p class="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-red-700">{{ error() }}</p>
      }

      @if (loading()) {
        <app-skeleton />
      } @else if (filtered().length === 0) {
        <app-empty-state
          title="No hay personas para mostrar"
          text="Tocá el botón de abajo para registrar una deuda."
        />
      } @else {
        <div class="space-y-3">
          @for (person of filtered(); track person.id) {
            <a class="card-link" [routerLink]="['/deudores', person.id]">
              <div>
                <p class="text-lg font-medium text-stone-900">{{ person.name }}</p>
                <p class="text-sm text-stone-500">
                  {{ person.phone || 'Sin teléfono' }}
                </p>
              </div>
              <p class="text-right">
                <span class="block text-lg font-semibold text-emerald-800">
                  {{ person.remainingTotal | money }}
                </span>
                <span class="text-sm" [class]="person.overdueCount ? 'text-red-700' : 'text-stone-500'">
                  @if (person.overdueCount) {
                    {{ person.overdueCount }} atrasada{{ person.overdueCount === 1 ? '' : 's' }}
                  } @else {
                    {{ person.pendingCount }} pendiente{{ person.pendingCount === 1 ? '' : 's' }}
                  }
                </span>
              </p>
            </a>
          }
        </div>
      }

      <button class="fab" type="button" (click)="sheetOpen.set(true)">
        + Registrar deuda
      </button>
    </main>

    <app-add-debt-sheet
      [open]="sheetOpen()"
      [people]="people()"
      (closed)="sheetOpen.set(false)"
      (created)="onCreated($event)"
    />
  `,
})
export class DebtorListPage implements OnInit {
  private readonly api = inject(DebtorsApi);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly people = signal<DebtorListItem[]>([]);
  readonly sheetOpen = signal(false);
  readonly query = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) {
      return this.people();
    }
    return this.people().filter(
      (person) =>
        person.name.toLowerCase().includes(q) || (person.phone ?? '').includes(q),
    );
  });

  ngOnInit() {
    this.api.list().subscribe({
      next: (people) => {
        this.people.set(people);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  onCreated(debtorId: string) {
    this.sheetOpen.set(false);
    void this.router.navigate(['/deudores', debtorId]);
  }
}
