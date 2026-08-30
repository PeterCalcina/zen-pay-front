import { Component, ElementRef, computed, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { dayjs } from '../../core/dayjs';
import { buildDateCells } from './ui-date-cells';
import { placeFloat, type FloatBox } from './ui-float';

const WEEK = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

@Component({
  selector: 'ui-date',
  template: `
    <button
      class="ui-control ui-date-trigger"
      type="button"
      [id]="id()"
      [disabled]="disabled"
      [attr.popovertarget]="disabled ? null : panelId"
      (click)="place($event)"
    >
      <span [class.ui-date-empty]="!display()">{{ display() || 'Elegí la fecha' }}</span>
      <svg class="ui-date-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </svg>
    </button>
    <div
      #panel
      class="ui-float ui-date-panel"
      [id]="panelId"
      [attr.popover]="'auto'"
      [style.top.px]="box().top"
      [style.left.px]="box().left"
      [style.width.px]="box().width"
      [style.max-height.px]="box().maxHeight"
    >
      <div class="ui-date-nav">
        <button class="ui-date-nav-btn" type="button" (click)="shift(-1)">‹</button>
        <p class="ui-date-month">{{ monthTitle() }}</p>
        <button class="ui-date-nav-btn" type="button" (click)="shift(1)">›</button>
      </div>
      <div class="ui-date-week">
        @for (name of week; track name) {
          <span>{{ name }}</span>
        }
      </div>
      <div class="ui-date-grid">
        @for (cell of cells(); track $index) {
          <button
            class="ui-date-day"
            type="button"
            [disabled]="!cell.iso"
            [class.is-today]="cell.today"
            [class.is-selected]="cell.selected"
            (click)="pick(cell.iso)"
          >
            {{ cell.day }}
          </button>
        }
      </div>
      <div class="ui-date-bar">
        <button class="ui-date-bar-btn" type="button" (click)="clear()">Limpiar</button>
        <button class="ui-date-bar-btn is-primary" type="button" (click)="pick(todayIso())">Hoy</button>
      </div>
    </div>
  `,
  styleUrl: './ui-date.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: UiDate, multi: true }],
})
export class UiDate implements ControlValueAccessor {
  readonly id = input('');
  readonly panelId = `ui-date-${crypto.randomUUID()}`;
  readonly week = WEEK;
  readonly box = signal<FloatBox>({ top: 0, left: 0, width: 0, maxHeight: 360 });
  readonly view = signal(dayjs().startOf('month'));
  readonly iso = signal('');

  readonly display = computed(() => {
    const value = this.iso();
    return value ? dayjs(value).format('DD/MM/YYYY') : '';
  });

  readonly monthTitle = computed(() => {
    const view = this.view();
    return `${MONTHS[view.month()]} ${view.year()}`;
  });

  readonly cells = computed(() => buildDateCells(this.view(), this.iso(), this.todayIso()));

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  disabled = false;
  private changed: (value: string) => void = () => undefined;
  private touchedFn: () => void = () => undefined;

  writeValue(value: string | Date | null) {
    const next = value ? dayjs(value) : null;
    this.iso.set(next?.isValid() ? next.format('YYYY-MM-DD') : '');
    if (next?.isValid()) {
      this.view.set(next.startOf('month'));
    }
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

  place(event: Event) {
    if (this.disabled) {
      return;
    }
    this.box.set(placeFloat(event.currentTarget as HTMLElement, 360));
    this.touchedFn();
  }

  shift(delta: number) {
    this.view.update((view) => view.add(delta, 'month'));
  }

  pick(iso: string | null) {
    if (!iso) {
      return;
    }
    this.iso.set(iso);
    this.changed(iso);
    this.panel()?.nativeElement.hidePopover();
  }

  clear() {
    this.iso.set('');
    this.changed('');
    this.panel()?.nativeElement.hidePopover();
  }

  todayIso() {
    return dayjs().format('YYYY-MM-DD');
  }
}
