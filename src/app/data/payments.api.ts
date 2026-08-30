import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PaymentsApi {
  private readonly http = inject(HttpClient);

  create(input: {
    debtId: string;
    amountPaid: number;
    notes?: string;
    installmentNumber?: number;
  }) {
    return this.http.post(`${environment.apiUrl}/payments`, input);
  }

  update(
    id: string,
    input: { amountPaid: number; notes?: string; installmentNumber?: number },
  ) {
    return this.http.patch(`${environment.apiUrl}/payments/${id}`, input);
  }

  remove(id: string) {
    return this.http.delete(`${environment.apiUrl}/payments/${id}`);
  }
}
