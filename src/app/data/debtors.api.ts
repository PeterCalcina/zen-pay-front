import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import type { DebtorDetail, DebtorListItem } from '../models/debtor';

@Injectable({ providedIn: 'root' })
export class DebtorsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/debtors`;

  list() {
    return this.http.get<DebtorListItem[]>(this.url);
  }

  findOne(id: string) {
    return this.http.get<DebtorDetail>(`${this.url}/${id}`);
  }

  create(input: { name: string; phone?: string }) {
    return this.http.post<DebtorListItem>(this.url, input);
  }

  update(id: string, input: { name: string; phone?: string }) {
    return this.http.patch<DebtorDetail>(`${this.url}/${id}`, input);
  }

  merge(ids: [string, string]) {
    return this.http.post<DebtorDetail>(`${this.url}/merge`, { ids });
  }

  remove(id: string) {
    return this.http.delete(`${this.url}/${id}`);
  }
}
