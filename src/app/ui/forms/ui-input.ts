import { Component, input, output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'ui-input',
  template: `
    <input
      class="ui-control ui-input"
      [id]="id()"
      [type]="type()"
      [attr.inputmode]="inputmode() || null"
      [attr.autocomplete]="autocomplete() || null"
      [attr.maxlength]="maxlength() || null"
      [placeholder]="placeholder()"
      [disabled]="disabled"
      [readOnly]="readonly()"
      [value]="value"
      (input)="onInput($event)"
      (focus)="focused.emit()"
      (blur)="onBlur()"
    />
  `,
  styleUrl: './ui-input.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiInput, multi: true }],
})
export class UiInput implements ControlValueAccessor {
  readonly id = input('');
  readonly type = input('text');
  readonly inputmode = input('');
  readonly autocomplete = input('');
  readonly maxlength = input<number | string>('');
  readonly placeholder = input('');
  readonly readonly = input(false);
  readonly focused = output<void>();
  readonly blurred = output<void>();

  value = '';
  disabled = false;
  private changed: (value: string) => void = () => undefined;
  private touchedFn: () => void = () => undefined;

  writeValue(value: string | null) {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void) {
    this.changed = fn;
  }

  registerOnTouched(fn: () => void) {
    this.touchedFn = fn;
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
  }

  onInput(event: Event) {
    this.value = (event.target as HTMLInputElement).value;
    this.changed(this.value);
  }

  onBlur() {
    this.touchedFn();
    this.blurred.emit();
  }
}
