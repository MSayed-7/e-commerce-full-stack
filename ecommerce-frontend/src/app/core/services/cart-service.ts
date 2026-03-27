import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, tap, Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import {
  ICartResponse,
  ICartData,
  ICartItem,
  IAddCartItem,
  IPriceAlert,
} from '../models/cart.model';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private apiURL = environment.apiURL + 'cart';
  private sessionKey = 'session_id';

  private cartCount = new BehaviorSubject<number>(0);
  private cartSubject = new BehaviorSubject<ICartResponse>({
    success: true,
    message: '',
    items: [],
    data: {
      items: [],
      cart_total: 0,
      item_count: 0,
      price_alerts: [],
    },
  });

  cart$ = this.cartSubject.asObservable();

  constructor(private _http: HttpClient) {
    this.ensureSessionId();
  }

  
  private ensureSessionId() {
    let session = localStorage.getItem(this.sessionKey);
    if (!session) {
      session = crypto.randomUUID();
      localStorage.setItem(this.sessionKey, session);
    }
  }

  private getSessionId(): string {
    return localStorage.getItem(this.sessionKey) ?? '';
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      'X-Session-Id': this.getSessionId(),
    });
  }

  
  getCart(): Observable<ICartResponse> {
    return this._http.get<ICartResponse>(this.apiURL, { headers: this.headers() }).pipe(
      tap((res) => {
        this.cartSubject.next(res);
        this.cartCount.next(res.data.item_count);
      }),
    );
  }

  
  addToCart(productId: string, quantity: number = 1): Observable<ICartResponse> {
    const current = this.cartCount.value;
    this.cartCount.next(current + quantity);

    const payload: IAddCartItem = { product_id: productId, quantity };

    return this._http
      .post<ICartResponse>(`${this.apiURL}/items`, payload, { headers: this.headers() })
      .pipe(
        tap((res) => {
          this.cartSubject.next(res);
          this.cartCount.next(res.data.item_count);
        }),
      );
  }

  
  updateQuantity(itemId: string, quantity: number): Observable<ICartResponse> {
    const current = this.cartSubject.value;

    if (current) {
      const item = current.data.items.find((i) => i._id === itemId);
      if (item) {
        item.quantity = quantity;
        this.cartSubject.next({ ...current });
      }
    }

    return this._http
      .patch<ICartResponse>(
        `${this.apiURL}/items/${itemId}`,
        { quantity },
        { headers: this.headers() },
      )
      .pipe(
        tap((res) => {
          this.cartSubject.next(res);
          this.cartCount.next(res.data.item_count);
        }),
      );
  }

  
  removeItem(itemId: string): Observable<ICartResponse> {
    const current = this.cartSubject.value;

    if (current) {
      current.data.items = current.data.items.filter((i) => i._id !== itemId);
      current.data.item_count = current.data.items.length;
      this.cartSubject.next({ ...current });
    }

    return this._http
      .delete<ICartResponse>(`${this.apiURL}/items/${itemId}`, { headers: this.headers() })
      .pipe(
        tap((res) => {
          this.cartSubject.next(res);
          this.cartCount.next(res.data.item_count);
        }),
      );
  }

  
  clearCart(): Observable<ICartResponse> {
    return this._http.delete<ICartResponse>(this.apiURL, { headers: this.headers() }).pipe(
      tap(() => {
        const emptyCartData: ICartData = {
          items: [],
          cart_total: 0,
          item_count: 0,
          price_alerts: [],
        };
        this.cartSubject.next({
          success: true,
          message: 'Cart cleared',
          items: [],
          data: emptyCartData,
        });
        this.cartCount.next(0);
      }),
    );
  }

  
  getCartCount(): Observable<number> {
    return this.cartCount.asObservable();
  }

  
  mergeCart(): Observable<ICartResponse> {
    return this._http
      .post<ICartResponse>(`${this.apiURL}/merge`, { session_id: this.getSessionId() })
      .pipe(
        tap((res) => {
          this.cartSubject.next(res);
          this.cartCount.next(res.data.item_count);
        }),
      );
  }
}
