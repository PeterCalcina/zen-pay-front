import { Component, output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'ui-check',
  template: `
    <button
      class="ui-check"
      type="button"
      role="checkbox"
      [attr.aria-checked]="checked"
      [disabled]="disabled"
      (click)="toggle()"
      (blur)="touched()"
    >
      <span class="ui-check-box" [class.is-on]="checked"></span>
      <span class="ui-check-text"><ng-content /></span>
    </button>
  `,
  styleUrl: './ui-check.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiCheck, multi: true }],
})
export class UiCheck implements ControlValueAccessor {
  readonly changed = output<boolean>();

  checked = false;
  disabled = false;
  private onChange: (value: boolean) => void = () => undefined;
  private touchedFn: () => void = () => undefined;

  writeValue(value: boolean | null) {
    this.checked = Boolean(value);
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
    this.checked = !this.checked;
    this.onChange(this.checked);
    this.changed.emit(this.checked);
  }

  touched() {
    this.touchedFn();
  }
}
