import type { Debt } from './debt';

export type DebtorListItem = {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  remainingTotal: number;
  pendingCount: number;
  overdueCount: number;
  dueSoonCount: number;
};

export type DebtorDetail = DebtorListItem & {
  debts: Debt[];
};
