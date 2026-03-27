import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ProductService } from '../../core/services/product-service'; 
import { IProduct, IProductsRes } from '../../core/models/product.model';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css',
})
export class ProductList implements OnInit {
  products: IProduct[] = [];
  loading: boolean = false;

  currentPage: number = 1;
  totalPages: number = 1;
  totalProducts: number = 0;
  limit: number = 10;

  constructor(
    private _productService: ProductService,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadProducts(this.currentPage);
  }

  loadProducts(page: number = 1): void {
    this.loading = true;
    this.currentPage = page;

    this._cdr.detectChanges();

    const params = {
      page: page.toString(),
      limit: this.limit.toString(),
    };

    this._productService.getProducts(params).subscribe({
      next: (res: IProductsRes) => {
        this.products = res.data || [];

        if (res.meta) {
          this.totalProducts = res.meta.totalDocuments || res.meta.total || 0;
          this.totalPages = res.meta.totalPages || Math.ceil(this.totalProducts / this.limit);
        }

        this.loading = false;
        this._cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        console.error('Error loading products:', err);
        this._cdr.detectChanges();
      },
    });
  }

  deleteProduct(id: string): void {
    if (confirm('هل أنت متأكد من رغبتك في حذف هذا المنتج؟')) {
      this._productService.deleteProduct(id).subscribe({
        next: (res) => {
          this.products = this.products.filter((p) => p._id !== id);
          this.totalProducts--;

          this.totalPages = Math.ceil(this.totalProducts / this.limit);

          alert('تم حذف المنتج بنجاح');
          this._cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Delete failed:', err);
          alert(err.error?.message || 'فشل عملية الحذف، تأكد من الصلاحيات');
          this._cdr.detectChanges();
        },
      });
    }
  }

  updateUrl(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = 'https://ui-avatars.com/api/?name=Product&background=random';
  }
}
