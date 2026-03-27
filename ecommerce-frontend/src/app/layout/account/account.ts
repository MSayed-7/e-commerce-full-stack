import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderService } from '../../core/services/order-service';
import { AuthService } from '../../core/services/auth-service';
import { IOrder, IOrdersResponse } from '../../core/models/order.model';
import { IUserProfile, IProfileResponse } from '../../core/models/user.model';
import { Observable } from 'rxjs';
import { ChangeDetectorRef } from '@angular/core';
import { IProduct } from '../../core/models/product.model';
@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account implements OnInit {
  orders: IOrder[] = [];
  userProfile: IUserProfile | null = null;
  loading: boolean = false;
  isEditing: boolean = false;
  profileForm!: FormGroup;
  orders$!: Observable<IOrdersResponse>;
  myProduct!: IProduct;

  constructor(
    private orderService: OrderService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.getUserData();
    this.loadOrders();
    this.orders$ = this.orderService.getMyOrders();
  }

  initForm(): void {
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: [{ value: '', disabled: true }, [Validators.email]],
      phone: [''],
      gender: ['prefer_not_to_say'],
      password: ['', [Validators.minLength(6)]],
    });
  }

  getUserData(): void {
    this.userProfile = this.authService.currentUserValue;
    if (this.userProfile) {
      this.profileForm.patchValue({
        name: this.userProfile.name,
        email: this.userProfile.email,
        phone: this.userProfile.phone || '',
      });
    }
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) this.getUserData();
  }

  saveProfile(): void {
    if (this.profileForm.valid) {
      this.loading = true;

      const formValues = { ...this.profileForm.value };
      if (!formValues.password) delete formValues.password; 

      this.authService.updateProfile(formValues).subscribe({
        next: (res: any) => {
          this.userProfile = res.data;
          this.isEditing = false;
          this.loading = false;
          this.profileForm.patchValue({ password: '' }); 
          alert('تم تحديث البيانات بنجاح');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          alert(err.error?.message || 'فشل التحديث');
        },
      });
    }
  }

  loadOrders(): void {
    this.loading = true;
    this.orderService.getMyOrders().subscribe({
      next: (response: IOrdersResponse) => {
        this.orders = response.data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: Error) => {
        console.error('Error fetching orders:', err);
        this.orders = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  cancelOrder(order: IOrder): void {
    if (!order.is_cancellable) return;
    this.orderService.cancelOrder(order._id).subscribe({
      next: () => {
        order.status = 'CancelledByUser';
        order.is_cancellable = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => alert(err.error?.message),
    });
    this.cdr.detectChanges();
  }

  updateItemQuantity(orderId: string, productId: string, newQty: number) {
    if (newQty < 1) return;
    this.loading = true;
    this.orderService.updateOrderItem(orderId, productId, newQty).subscribe({
      next: (res: any) => {
        const idx = this.orders.findIndex((o) => o._id === orderId);
        if (idx !== -1) {
          this.orders[idx] = res.data;
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        alert(err.error?.message || 'حدث خطأ ما');
      },
    });
  }

  removeItemFromOrder(orderId: string, productId: string) {
    if (!confirm('هل تريد حذف هذا المنتج نهائياً من الطلب؟')) return;
    this.loading = true;

    this.orderService.removeItem(orderId, productId).subscribe({
      next: (res: any) => {
        const idx = this.orders.findIndex((o) => o._id === orderId);
        if (idx !== -1) {
          this.orders[idx] = res.data; 
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        alert(err.error?.message || 'فشل حذف المنتج');
      },
    });
  }
  getOrderStatusClass(status: string): string {
    switch (status) {
      case 'Pending':
        return 'badge-pending';
      case 'Prepared':
        return 'badge-prepared';
      case 'Shipped':
        return 'badge-shipped';
      case 'Delivered':
        return 'badge-delivered';
      case 'Rejected':
        return 'badge-rejected';
      case 'CancelledByUser':
      case 'CancelledByAdmin':
        return 'badge-cancelled';
      default:
        return 'bg-secondary';
    }
  }
  getStatusTranslation(status: string): string {
    const translations: { [key: string]: string } = {
      Pending: 'قيد الانتظار',
      Prepared: 'جاري التجهيز',
      Shipped: 'تم الشحن',
      Delivered: 'تم التوصيل',
      Rejected: 'تم الرفض',
      CancelledByUser: 'ملغي (من قبلك)',
      CancelledByAdmin: 'ملغي (من الإدارة)',
    };
    return translations[status] || status;
  }
}
