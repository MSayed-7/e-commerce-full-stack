import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IOrder, IOrdersResponse, IAddress, IOrderResponse } from '../models/order.model';
import { AuthService } from './auth-service';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private apiURL = environment.apiURL + 'orders';

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();

    if (!token) {
      throw new Error('User not authenticated');
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'X-Session-Id': localStorage.getItem('session_id') ?? '',
    });
  }

  placeOrder(phone: string, address: IAddress): Observable<IOrder> {
    return this.http.post<IOrder>(this.apiURL, { phone, address }, { headers: this.getHeaders() });
  }

  getMyOrders(): Observable<IOrdersResponse> {
    return this.http.get<IOrdersResponse>(this.apiURL, {
      headers: this.getHeaders(),
    });
  }

  cancelOrder(orderId: string): Observable<IOrder> {
    return this.http.patch<IOrder>(
      `${this.apiURL}/${orderId}/cancel`,
      {},
      { headers: this.getHeaders() },
    );
  }

  getOrders(page: number = 1, limit: number = 10, status?: string): Observable<IOrdersResponse> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<IOrdersResponse>(this.apiURL, {
      headers: this.getHeaders(),
      params,
    });
  }

  getOrderById(orderId: string): Observable<IOrder> {
    return this.http.get<IOrder>(`${this.apiURL}/${orderId}`, {
      headers: this.getHeaders(),
    });
  }

  updateOrderStatus(orderId: string, status: IOrder['status']): Observable<IOrder> {
    return this.http.patch<IOrder>(
      `${this.apiURL}/${orderId}/status`,
      { status },
      { headers: this.getHeaders() },
    );
  }
  updateOrderItem(
    orderId: string,
    productId: string,
    quantity: number,
  ): Observable<IOrderResponse> {
    return this.http.patch<IOrderResponse>(
      `${this.apiURL}/${orderId}/items/${productId}`,
      { quantity },
      { headers: this.getHeaders() },
    );
  }

  removeItem(orderId: string, productId: string): Observable<IOrderResponse> {
    return this.http.delete<IOrderResponse>(
      `${this.apiURL}/${orderId}/items/${productId}`,
      { headers: this.getHeaders() }, 
    );
  }
}
