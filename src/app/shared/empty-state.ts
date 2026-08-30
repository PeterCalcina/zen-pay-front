import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
      <p class="text-lg font-medium text-stone-800">{{ title() }}</p>
      @if (text()) {
        <p class="mt-2 text-stone-500">{{ text() }}</p>
      }
    </div>
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly text = input('');
}
