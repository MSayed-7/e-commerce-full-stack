import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/enviroment';
import { Observable, map } from 'rxjs';
import { IDashboardOverview, ITopProduct } from '../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
@Injectable({ providedIn: 'root' })
export class Dashboard {
  private apiUrl = `${environment.apiURL}admin/dashboard`;
  constructor(private http: HttpClient) {}
  getOverview(): Observable<IDashboardOverview> {
    return this.http.get<{ data: IDashboardOverview }>(this.apiUrl).pipe(map((res) => res.data));
  }

  
  getTopProducts(limit: number = 5): Observable<ITopProduct[]> {
    return this.http
      .get<{ data: ITopProduct[] }>(`${this.apiUrl}/top-products?limit=${limit}`)
      .pipe(map((res) => res.data));
  }
}
