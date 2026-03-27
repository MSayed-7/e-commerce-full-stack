import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartService } from '../../core/services/cart-service';
import { ICartItem, ICartResponse } from '../../core/models/cart.model';
import { Observable } from 'rxjs';
import { RouterModule, RouterLink } from '@angular/router';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class CartComponent implements OnInit {
  cart$!: Observable<ICartResponse | null>;

  router: any;
  constructor(private cartService: CartService) {}

  ngOnInit(): void {
    this.cart$ = this.cartService.cart$;
    this.cartService.getCart().subscribe();
  }

  loadCart() {
    this.cart$ = this.cartService.getCart();
  }

  increase(item: ICartItem) {
    this.cartService.updateQuantity(item._id, item.quantity + 1).subscribe({
      next: () => this.loadCart(),
      error: (err) => console.error('خطأ في الزيادة:', err),
    });
  }

  decrease(item: ICartItem) {
    if (item.quantity > 1) {
      this.cartService.updateQuantity(item._id, item.quantity - 1).subscribe({
        next: () => this.loadCart(),
        error: (err) => console.error('خطأ في النقصان:', err),
      });
    }
  }

  remove(item: ICartItem) {
    this.cartService.removeItem(item._id).subscribe({
      next: () => this.loadCart(),
      error: (err) => console.error('خطأ في الحذف:', err),
    });
  }
  goToCheckout() {
    this.router.navigate(['/checkout']);
  }
}
