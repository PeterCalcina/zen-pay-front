import { Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  template: `
    <div class="space-y-3">
      @for (item of items; track item) {
        <div class="h-24 animate-pulse rounded-3xl bg-white/80"></div>
      }
    </div>
  `,
})
export class Skeleton {
  readonly count = input(3);

  get items() {
    return Array.from({ length: this.count() }, (_, index) => index);
  }
}
