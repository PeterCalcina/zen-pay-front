import { Pipe, PipeTransform } from '@angular/core';

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return `Bs ${formatMoney(value ?? 0)}`;
  }
}
