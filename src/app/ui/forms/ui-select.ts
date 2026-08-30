import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { placeFloat, type FloatBox } from './ui-float';

export type SelectOption = { value: string | number; label: string };

@Component({
  selector: 'ui-select',
  template: `
    <button
      class="ui-control ui-select-trigger"
      type="button"
      [id]="id()"
      [disabled]="disabled"
      [attr.popovertarget]="disabled ? null : panelId"
      (click)="place($event)"
    >
      <span [class.ui-select-empty]="!label()">{{ label() || placeholder() }}</span>
      <svg class="ui-select-caret" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M5 8l5 5 5-5" />
      </svg>
    </button>
    <ul
      #panel
      class="ui-float ui-select-panel"
      [id]="panelId"
      [attr.popover]="'auto'"
      [style.top.px]="box().top"
      [style.left.px]="box().left"
      [style.width.px]="box().width"
      [style.max-height.px]="box().maxHeight"
    >
      @for (opt of options(); track opt.value) {
        <li>
          <button class="ui-select-option" type="button" [class.is-selected]="isPicked(opt)" (click)="pick(opt)">
            {{ opt.label }}
          </button>
        </li>
      }
    </ul>
  `,
  styleUrl: './ui-select.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiSelect, multi: true }],
})
export class UiSelect implements ControlValueAccessor {
  readonly id = input('');
  readonly placeholder = input('Elegí una opción');
  readonly options = input<SelectOption[]>([]);
  readonly changed = output<string>();
  readonly panelId = `ui-select-${crypto.randomUUID()}`;
  readonly box = signal<FloatBox>({ top: 0, left: 0, width: 0, maxHeight: 240 });
  readonly picked = signal('');
  readonly label = computed(() => {
    const current = this.picked();
    return this.options().find((opt) => String(opt.value) === current)?.label ?? '';
  });

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  disabled = false;
  private onChange: (value: string) => void = () => undefined;
  private touchedFn: () => void = () => undefined;

  writeValue(value: string | number | null) {
    this.picked.set(value == null ? '' : String(value));
  }

  registerOnChange(fn: (value: string) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.touchedFn = fn;
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
  }

  place(event: Event) {
    if (this.disabled) {
      return;
    }
    this.box.set(placeFloat(event.currentTarget as HTMLElement, Math.min(320, this.options().length * 48 + 16)));
    this.touchedFn();
  }

  isPicked(opt: SelectOption) {
    return String(opt.value) === this.picked();
  }

  pick(opt: SelectOption) {
    const next = String(opt.value);
    this.picked.set(next);
    this.onChange(next);
    this.changed.emit(next);
    this.panel()?.nativeElement.hidePopover();
  }
}
