import type { Payment } from './payment';

export type DebtStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export type Debt = {
  id: string;
  description: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string | null;
  hasDueDate?: boolean;
  isInstallment: boolean;
  totalInstallments: number;
  status: DebtStatus;
  createdAt: string;
  installments: Array<{
    id: string;
    number: number;
    amount: number;
    dueDate: string | null;
    paid: number;
    remaining: number;
  }>;
  payments: Payment[];
};

export const debtStatusLabel: Record<DebtStatus, string> = {
  PENDING: 'Pendiente',
  PARTIAL: 'Abonado',
  PAID: 'Pagado',
  OVERDUE: 'Atrasado',
};
