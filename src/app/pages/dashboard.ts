import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { AuthApi } from '../data/auth.api';
import { DebtorsApi } from '../data/debtors.api';
import type { DebtorDetail, DebtorListItem } from '../models/debtor';
import { EmptyState } from '../shared/empty-state';
import { MoneyPipe } from '../shared/money';
import { Skeleton } from '../shared/skeleton';
import { AddDebtSheet } from './add-debt.sheet';
import { MergePeopleSheet } from './merge-people.sheet';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, EmptyState, MoneyPipe, Skeleton, AddDebtSheet, MergePeopleSheet],
  template: `
    <main class="page">
      <header class="mb-6 flex items-start justify-between gap-4">
        <div>
          <p class="text-sm text-stone-500">Hola</p>
          <h1 class="text-3xl font-semibold text-stone-900">{{ greeting() }}</h1>
        </div>
        <button class="min-h-12 text-stone-500 md:hidden" type="button" (click)="exit()">
          Salir
        </button>
      </header>

      @if (error()) {
        <p class="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-red-700">{{ error() }}</p>
      }

      @if (loading()) {
        <app-skeleton [count]="2" />
      } @else {
        <section class="grid gap-4 md:grid-cols-2">
          <article class="rounded-3xl bg-emerald-700 px-5 py-6 text-white shadow-sm">
            <p class="text-sm text-emerald-100">Total por cobrar</p>
            <p class="mt-2 text-4xl font-semibold tracking-tight">{{ total() | money }}</p>
          </article>
          <article class="rounded-3xl bg-white px-5 py-6 shadow-sm">
            <p class="text-sm text-stone-500">Personas pendientes</p>
            <p class="mt-2 text-4xl font-semibold text-stone-900">{{ pendingPeople() }}</p>
          </article>
        </section>

        @if (latePeople().length || soonPeople().length) {
          <section class="mt-8 space-y-3">
            <h2 class="text-lg font-semibold text-stone-900">Fechas</h2>
            @if (latePeople().length) {
              <div class="rounded-3xl bg-red-50 px-5 py-4">
                <p class="text-sm font-medium text-red-800">Atrasadas</p>
                <ul class="mt-2 space-y-2">
                  @for (person of latePeople(); track person.id) {
                    <li>
                      <a class="flex justify-between text-red-900" [routerLink]="['/deudores', person.id]">
                        <span>{{ person.name }}</span>
                        <span>{{ person.overdueCount }} vencida{{ person.overdueCount === 1 ? '' : 's' }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </div>
            }
            @if (soonPeople().length) {
              <div class="rounded-3xl bg-amber-50 px-5 py-4">
                <p class="text-sm font-medium text-amber-900">Esta semana</p>
                <ul class="mt-2 space-y-2">
                  @for (person of soonPeople(); track person.id) {
                    <li>
                      <a class="flex justify-between text-amber-950" [routerLink]="['/deudores', person.id]">
                        <span>{{ person.name }}</span>
                        <span>{{ person.dueSoonCount }} por vencer</span>
                      </a>
                    </li>
                  }
                </ul>
              </div>
            }
          </section>
        }

        <section class="mt-8">
          <div class="mb-3 flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-stone-900">Personas que me deben</h2>
            <a
              class="inline-flex min-h-12 items-center rounded-2xl bg-emerald-50 px-3 font-medium text-emerald-800"
              routerLink="/deudores"
            >
              Ver todas
            </a>
          </div>
          @if (people().length >= 2) {
            <button
              class="btn-secondary mb-3 w-full"
              type="button"
              (click)="mergeOpen.set(true)"
            >
              Personas duplicadas
            </button>
          }
          @if (people().length === 0) {
            <app-empty-state
              title="Todavía no hay nadie"
              text="Registrá una deuda y aparece acá."
            />
          } @else {
            <div class="space-y-3">
              @for (person of preview(); track person.id) {
                <a
                  class="card-link"
                  [routerLink]="['/deudores', person.id]"
                >
                  <div>
                    <p class="text-lg font-medium text-stone-900">{{ person.name }}</p>
                    <p class="text-sm text-stone-500">
                      @if (person.phone) {
                        {{ person.phone }} ·
                      }
                      {{ person.pendingCount }} {{ person.pendingCount === 1 ? 'deuda' : 'deudas' }}
                    </p>
                  </div>
                  <p class="text-lg font-semibold text-emerald-800">{{ person.remainingTotal | money }}</p>
                </a>
              }
            </div>
          }
        </section>
      }

      <button class="fab" type="button" (click)="debtOpen.set(true)">+ Registrar deuda</button>
    </main>

    <app-add-debt-sheet
      [open]="debtOpen()"
      [people]="people()"
      (closed)="debtOpen.set(false)"
      (created)="onCreated($event)"
    />
    <app-merge-people-sheet
      [open]="mergeOpen()"
      [people]="people()"
      (closed)="mergeOpen.set(false)"
      (merged)="onMerged($event)"
    />
  `,
})
export class DashboardPage implements OnInit {
  private readonly auth = inject(AuthApi);
  private readonly debtors = inject(DebtorsApi);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly name = signal('de nuevo');
  readonly people = signal<DebtorListItem[]>([]);

  readonly total = computed(() =>
    this.people().reduce((sum, person) => sum + person.remainingTotal, 0),
  );
  readonly pendingPeople = computed(
    () => this.people().filter((person) => person.remainingTotal > 0).length,
  );
  readonly preview = computed(() => this.people().slice(0, 4));
  readonly latePeople = computed(() => this.people().filter((person) => person.overdueCount > 0));
  readonly soonPeople = computed(() => this.people().filter((person) => person.dueSoonCount > 0));
  readonly greeting = computed(() => this.name());
  readonly debtOpen = signal(false);
  readonly mergeOpen = signal(false);

  exit() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  onCreated(debtorId: string) {
    this.debtOpen.set(false);
    void this.router.navigate(['/deudores', debtorId]);
  }

  onMerged(person: DebtorDetail) {
    this.mergeOpen.set(false);
    void this.router.navigate(['/deudores', person.id]);
  }

  ngOnInit() {
    this.auth.me().subscribe({
      next: (res) => this.name.set(res.profile.fullName || 'de nuevo'),
      error: () => this.name.set('de nuevo'),
    });

    this.debtors.list().subscribe({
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
}
