import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export type CreateDebtInput = {
  debtorId?: string;
  personName?: string;
  personPhone?: string;
  description: string;
  totalAmount: number;
  dueDate?: string | null;
  isInstallment?: boolean;
  totalInstallments?: number;
  installments?: Array<{ number: number; amount: number; dueDate?: string | null }>;
};

export type UpdateDebtInput = {
  description?: string;
  dueDate?: string | null;
  totalAmount?: number;
  isInstallment?: boolean;
  totalInstallments?: number;
  installments?: Array<{ number: number; amount?: number; dueDate?: string | null }>;
};

@Injectable({ providedIn: 'root' })
export class DebtsApi {
  private readonly http = inject(HttpClient);

  create(input: CreateDebtInput) {
    return this.http.post<{ debtorId: string }>(`${environment.apiUrl}/debts`, input);
  }

  update(id: string, input: UpdateDebtInput) {
    return this.http.patch(`${environment.apiUrl}/debts/${id}`, input);
  }

  remove(id: string) {
    return this.http.delete(`${environment.apiUrl}/debts/${id}`);
  }
}
