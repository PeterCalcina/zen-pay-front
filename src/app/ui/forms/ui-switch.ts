import { Component, input, output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'ui-switch',
  template: `
    <button
      class="ui-switch"
      type="button"
      role="switch"
      [attr.aria-checked]="on"
      [disabled]="disabled"
      (click)="toggle()"
      (blur)="touched()"
    >
      <span class="ui-switch-track" [class.is-on]="on">
        <span class="ui-switch-knob"></span>
      </span>
      <span class="ui-switch-text"><ng-content /></span>
    </button>
  `,
  styleUrl: './ui-switch.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiSwitch, multi: true }],
})
export class UiSwitch implements ControlValueAccessor {
  readonly changed = output<boolean>();

  on = false;
  disabled = false;
  private onChange: (value: boolean) => void = () => undefined;
  private touchedFn: () => void = () => undefined;

  writeValue(value: boolean | null) {
    this.on = Boolean(value);
  }

  registerOnChange(fn: (value: boolean) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.touchedFn = fn;
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
  }

  toggle() {
    if (this.disabled) {
      return;
    }
    this.on = !this.on;
    this.onChange(this.on);
    this.changed.emit(this.on);
  }

  touched() {
    this.touchedFn();
  }
}
