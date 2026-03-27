import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../core/services/order-service';
import { IOrder } from '../../core/models/order.model';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order.html',
  styleUrl: './order.css',
})
export class Orders implements OnInit {
  orders: IOrder[] = [];
  loading = false;
  currentPage = 1;
  totalPages = 1;
  totalOrders = 0;
  limit = 10;

  constructor(
    private orderService: OrderService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(page: number = 1): void {
    this.loading = true;
    this.currentPage = page;

    this.orderService.getOrders(this.currentPage, this.limit).subscribe({
      next: (res) => {
        this.orders = res.data;

        if (res.meta) {
          this.totalOrders = res.meta.total;
          this.totalPages = res.meta.pages;
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;

    this.loadOrders(page);
  }
  changeStatus(orderId: string, status: IOrder['status']): void {
    this.orderService.updateOrderStatus(orderId, status).subscribe({
      next: () => {
        const order = this.orders.find((o) => o._id === orderId);

        if (order) {
          order.status = status;
        }

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error updating order status', err);
      },
    });
  }
}
