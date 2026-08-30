import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../core/api-error';
import { DebtorsApi } from '../data/debtors.api';
import type { DebtorDetail, DebtorListItem } from '../models/debtor';
import { Sheet } from '../shared/sheet';
import { UiInput } from '../ui/forms/ui-input';

@Component({
  selector: 'app-merge-people-sheet',
  imports: [FormsModule, Sheet, UiInput],
  template: `
    <app-sheet [open]="open()" title="Personas duplicadas" (closed)="closed.emit()">
      <p class="mb-4 text-sm text-stone-600">
        Elegí las dos fichas que son la misma persona. Se queda la más antigua, con todas las deudas.
      </p>
      <ui-input
        type="search"
        placeholder="Buscar nombre o teléfono"
        [ngModel]="query()"
        (ngModelChange)="query.set($event)"
      />
      <ul class="mt-3 max-h-64 space-y-2 overflow-y-auto">
        @for (person of options(); track person.id) {
          <li>
            <button
              class="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 text-left transition"
              [class]="
                selected().includes(person.id)
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-transparent bg-stone-50 text-stone-800'
              "
              type="button"
              (click)="toggle(person.id)"
            >
              <span>
                <span class="block font-medium">{{ person.name }}</span>
                @if (person.phone) {
                  <span class="block text-sm opacity-80">{{ person.phone }}</span>
                }
              </span>
              @if (selected().includes(person.id)) {
                <svg class="h-6 w-6 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 12.5 10 17.5 19 7" />
                </svg>
              }
            </button>
          </li>
        }
      </ul>
      <p class="mt-3 text-sm text-stone-500">
        @if (selected().length === 0) {
          Tocá dos nombres.
        } @else if (selected().length === 1) {
          Elegí la otra ficha.
        } @else {
          Listas para juntar.
        }
      </p>
      @if (error()) {
        <p class="mt-2 text-sm text-red-700">{{ error() }}</p>
      }
      <button
        class="btn-primary mt-3 w-full"
        [disabled]="saving() || selected().length !== 2"
        type="button"
        (click)="confirm()"
      >
        {{ saving() ? 'Juntando…' : 'Juntar en una sola' }}
      </button>
    </app-sheet>
  `,
})
export class MergePeopleSheet {
  private readonly api = inject(DebtorsApi);

  readonly open = input(false);
  readonly people = input<DebtorListItem[]>([]);
  readonly closed = output<void>();
  readonly merged = output<DebtorDetail>();
  readonly query = signal('');
  readonly selected = signal<string[]>([]);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly options = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.people().filter(
      (person) =>
        !q ||
        person.name.toLowerCase().includes(q) ||
        (person.phone ?? '').includes(q),
    );
  });

  toggle(id: string) {
    const current = this.selected();
    if (current.includes(id)) {
      this.selected.set(current.filter((item) => item !== id));
      return;
    }
    if (current.length >= 2) {
      this.selected.set([current[1], id]);
      return;
    }
    this.selected.set([...current, id]);
  }

  confirm() {
    const ids = this.selected();
    if (ids.length !== 2) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.api.merge([ids[0], ids[1]]).subscribe({
      next: (person) => {
        this.saving.set(false);
        this.selected.set([]);
        this.merged.emit(person);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
