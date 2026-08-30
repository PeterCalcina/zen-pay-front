import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
        <button
          class="absolute inset-0 bg-stone-950/40"
          type="button"
          aria-label="Cerrar"
          (click)="closed.emit()"
        ></button>
        <section
          class="sheet-panel relative w-full rounded-t-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl md:max-w-md md:rounded-3xl md:p-6"
        >
          <div class="mx-auto mb-3 h-1.5 w-12 rounded-full bg-stone-200 md:hidden"></div>
          <h2 class="text-xl font-semibold text-stone-900">{{ title() }}</h2>
          <p class="mt-2 text-stone-600">{{ text() }}</p>
          <div class="mt-5 flex gap-3">
            <button class="btn-secondary flex-1" type="button" (click)="closed.emit()">
              {{ cancelLabel() }}
            </button>
            <button
              class="flex-1 min-h-12 rounded-2xl px-4 text-base font-semibold text-white transition active:scale-95"
              [class]="danger() ? 'bg-red-700' : 'bg-emerald-700'"
              type="button"
              (click)="confirmed.emit()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly text = input('');
  readonly confirmLabel = input('Sí');
  readonly cancelLabel = input('Cancelar');
  readonly danger = input(true);
  readonly closed = output<void>();
  readonly confirmed = output<void>();
}
