import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav
      class="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div class="mx-auto grid max-w-lg grid-cols-2">
        <a
          routerLink="/dashboard"
          routerLinkActive="text-emerald-700"
          class="flex min-h-16 flex-col items-center justify-center gap-1 text-stone-500 transition active:scale-95"
        >
          <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
          </svg>
          <span class="text-sm font-medium">Inicio</span>
        </a>
        <a
          routerLink="/deudores"
          routerLinkActive="text-emerald-700"
          [routerLinkActiveOptions]="{ exact: false }"
          class="flex min-h-16 flex-col items-center justify-center gap-1 text-stone-500 transition active:scale-95"
        >
          <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 20a8 8 0 1 1 16 0" />
          </svg>
          <span class="text-sm font-medium">Personas</span>
        </a>
      </div>
    </nav>
  `,
})
export class BottomNav {}
