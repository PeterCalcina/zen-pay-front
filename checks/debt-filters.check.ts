import { dueUrgency } from '../src/app/core/dayjs.ts';

type Filter = 'all' | 'open' | 'late' | 'soon' | 'paid';

function matches(
  debt: { remainingAmount: number; status: string; dueDate: string | null },
  filter: Filter,
) {
  if (filter === 'open') {
    return debt.remainingAmount > 0;
  }
  if (filter === 'paid') {
    return debt.remainingAmount <= 0;
  }
  if (filter === 'late') {
    return debt.remainingAmount > 0 && (debt.status === 'OVERDUE' || dueUrgency(debt.dueDate) === 'late');
  }
  if (filter === 'soon') {
    return debt.remainingAmount > 0 && dueUrgency(debt.dueDate) === 'soon';
  }
  return true;
}

const open = { remainingAmount: 80, status: 'PARTIAL', dueDate: null };
const paid = { remainingAmount: 0, status: 'PAID', dueDate: null };
const late = { remainingAmount: 50, status: 'OVERDUE', dueDate: '2020-01-01' };
const soon = {
  remainingAmount: 50,
  status: 'PENDING',
  dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
};

if (!matches(open, 'open') || matches(paid, 'open')) {
  throw new Error('por cobrar');
}
if (!matches(paid, 'paid') || matches(open, 'paid')) {
  throw new Error('pagadas');
}
if (!matches(late, 'late') || matches(soon, 'late')) {
  throw new Error('atrasadas');
}
if (!matches(soon, 'soon') || matches(late, 'soon')) {
  throw new Error('esta semana');
}

console.log('ok');
