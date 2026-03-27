import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/enviroment';
import { Observable, map } from 'rxjs';
import { IDashboardOverview, ITopProduct } from '../models/dashboard.model';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  
  private apiUrl = `${environment.apiURL}admin/dashboard`;

  constructor(private http: HttpClient) {}
  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  getOverview(): Observable<IDashboardOverview> {
    return this.http
      .get<{ success: boolean; data: IDashboardOverview }>(this.apiUrl, {
        headers: this.getAuthHeaders(),
      })
      .pipe(map((res) => res.data));
  }

  getTopProducts(limit: number = 5): Observable<ITopProduct[]> {
    return this.http
      .get<{ success: boolean; data: ITopProduct[] }>(`${this.apiUrl}/top-products?limit=${limit}`)
      .pipe(map((res) => res.data));
  }

  
}
