import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, firstValueFrom } from 'rxjs';
import { CartService } from '../../core/services/cart-service';
import { OrderService } from '../../core/services/order-service';
import { AuthService } from '../../core/services/auth-service';
import { Router } from '@angular/router';
import { ICartResponse } from '../../core/models/cart.model';
import { IAddress } from '../../core/models/order.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.html',
  styleUrls: ['./checkout.css'],
})
export class CheckoutComponent implements OnInit {
  cart$!: Observable<ICartResponse>;
  address: IAddress = { street: '', city: '', country: '', zip: '' };
  phone: string = '';
  loading: boolean = false;

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.cart$ = this.cartService.getCart();
  }

  async confirmOrder(): Promise<void> {
    this.loading = true;

    try {
      const cartResponse = await firstValueFrom(this.cart$);

      const cartItems = cartResponse?.data?.items || [];

      if (cartItems.length === 0) {
        alert('Your cart is empty. Please add items before placing an order.');
        this.loading = false;
        return;
      }

      if (!this.address.city || !this.address.country) {
        alert('City and Country are required.');
        this.loading = false;
        return;
      }

      if (!this.phone || this.phone.trim() === '') {
        alert('رقم الهاتف مطلوب لإتمام الطلب');
        this.loading = false;
        return;
      }

      const phoneRegex = /^\+?[0-9]{7,15}$/;
      if (!phoneRegex.test(this.phone)) {
        alert('رقم الهاتف غير صحيح، يرجى إدخال رقم صالح');
        this.loading = false;
        return;
      }

      const token = this.authService.getToken();
      if (!token) {
        alert('You must be logged in to place an order.');
        this.router.navigate(['/login']);
        return;
      }

      console.log('Placing order with:', { phone: this.phone, address: this.address });

      const order = await firstValueFrom(this.orderService.placeOrder(this.phone, this.address));

      console.log('Order placed successfully:', order);

      await firstValueFrom(this.cartService.clearCart());

      this.router.navigate(['/account']);
    } catch (err: any) {
      console.error('Order failed:', err);

      const errorMessage = err.error?.message || err.message || 'Order failed.';
      alert(errorMessage);
    } finally {
      this.loading = false;
    }
  }
}
