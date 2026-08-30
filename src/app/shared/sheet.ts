import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-sheet',
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center md:items-center">
        <button
          class="absolute inset-0 bg-stone-950/40"
          type="button"
          aria-label="Cerrar"
          (click)="closed.emit()"
        ></button>
        <section
          class="sheet-panel relative w-full max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl md:max-w-md md:rounded-3xl md:p-6"
        >
          <div class="mx-auto mb-3 h-1.5 w-12 rounded-full bg-stone-200 md:hidden"></div>
          <h2 class="mb-4 text-xl font-semibold text-stone-900">{{ title() }}</h2>
          <ng-content />
        </section>
      </div>
    }
  `,
})
export class Sheet {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly closed = output<void>();
}
