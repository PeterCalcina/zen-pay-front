import { dueUrgency } from '../core/dayjs';
import type { Debt } from '../models/debt';

export type DebtFilter = 'all' | 'open' | 'late' | 'soon' | 'paid';

export const debtFilterLabels: Record<DebtFilter, string> = {
  all: 'Todas',
  open: 'Por cobrar',
  late: 'Atrasadas',
  soon: 'Esta semana',
  paid: 'Pagadas',
};

export function debtMatchesFilter(debt: Debt, filter: DebtFilter): boolean {
  if (filter === 'open') {
    return debt.remainingAmount > 0;
  }
  if (filter === 'paid') {
    return debt.remainingAmount <= 0;
  }
  if (filter === 'late') {
    return (
      debt.remainingAmount > 0 &&
      (debt.status === 'OVERDUE' || dueUrgency(debt.dueDate) === 'late')
    );
  }
  if (filter === 'soon') {
    return debt.remainingAmount > 0 && dueUrgency(debt.dueDate) === 'soon';
  }
  return true;
}
