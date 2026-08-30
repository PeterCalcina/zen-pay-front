import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-side-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="flex h-dvh w-64 flex-col border-r border-stone-200 bg-white px-4 py-6">
      <p class="px-3 text-xs font-semibold tracking-[0.2em] text-emerald-700 uppercase">ZenPay</p>
      <p class="mt-1 px-3 text-lg font-semibold text-stone-900">Cobros</p>
      <nav class="mt-8 flex flex-1 flex-col gap-2">
        <a
          routerLink="/dashboard"
          routerLinkActive="bg-emerald-50 text-emerald-800"
          class="flex min-h-12 items-center rounded-2xl px-3 text-base font-medium text-stone-600 transition active:scale-95"
        >
          Inicio
        </a>
        <a
          routerLink="/deudores"
          routerLinkActive="bg-emerald-50 text-emerald-800"
          class="flex min-h-12 items-center rounded-2xl px-3 text-base font-medium text-stone-600 transition active:scale-95"
        >
          Personas que me deben
        </a>
      </nav>
      <button
        class="min-h-12 rounded-2xl px-3 text-left text-stone-500 transition active:scale-95"
        type="button"
        (click)="logout.emit()"
      >
        Salir
      </button>
    </aside>
  `,
})
export class SideNav {
  readonly logout = output<void>();
}
