import { Component, input, output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'ui-stepper',
  template: `
    <div class="ui-stepper">
      <button class="ui-stepper-btn" type="button" [disabled]="disabled || value <= min()" (click)="nudge(-1)">
        −
      </button>
      <p class="ui-stepper-value">{{ value }}</p>
      <button class="ui-stepper-btn" type="button" [disabled]="disabled || value >= max()" (click)="nudge(1)">
        +
      </button>
    </div>
  `,
  styleUrl: './ui-stepper.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiStepper, multi: true }],
})
export class UiStepper implements ControlValueAccessor {
  readonly min = input(2);
  readonly max = input(36);
  readonly changed = output<number>();

  value = 2;
  disabled = false;
  private onChange: (value: number) => void = () => undefined;

  writeValue(value: number | null) {
    this.value = Number(value) || this.min();
  }

  registerOnChange(fn: (value: number) => void) {
    this.onChange = fn;
  }

  registerOnTouched() {
    return;
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
  }

  nudge(delta: number) {
    const next = Math.min(this.max(), Math.max(this.min(), this.value + delta));
    this.value = next;
    this.onChange(next);
    this.changed.emit(next);
  }
}
