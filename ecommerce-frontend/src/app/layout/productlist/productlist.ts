import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../core/services/product-service';
import { IProduct, IProductsRes, IProductFilters } from '../../core/models/product.model';
import { Product } from './product/product';
import { map, Observable, BehaviorSubject, switchMap } from 'rxjs';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { ICategory } from '../../core/models/category.model';
import { CategoryService } from '../../core/services/category-service';
import { ISubcategory } from '../../core/models/subcategory.model';
import { SubcategoryService } from '../../core/services/subcategory-service';
import { IApiResponse } from '../../core/models/user.model';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './productlist.html',
  styleUrls: ['./productlist.css'],
})
export class ProductList implements OnInit {
  categories: ICategory[] = [];
  subcategories: ISubcategory[] = [];
  products!: Observable<IProduct[]>;

  private filterState = new BehaviorSubject<IProductFilters>({});

  currentPage = 1;
  totalPages = 1;
  pages: number[] = [];

  constructor(
    private _productService: ProductService,
    private _categoryService: CategoryService,
    private _subcategoryService: SubcategoryService,
  ) {}

  ngOnInit(): void {
    this.loadProducts();

    this._categoryService.getCategories().subscribe((res) => {
      this.categories = res.data;
    });
  }

  loadProducts(): void {
    this.products = this.filterState.pipe(
      switchMap((filters) => this._productService.getProductsfilrer(filters, this.currentPage, 8)),
      map((res) => {
        this.totalPages = Math.ceil(res.meta.total / res.meta.limit);
        this.pages = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        return res.data;
      }),
    );
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadProducts();
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadProducts();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadProducts();
    }
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterState.next({ ...this.filterState.value, search: value });
    this.currentPage = 1;
    this.loadProducts();
  }

  onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;

    this.filterState.next({
      ...this.filterState.value,
      category_id: value || undefined,
      subcategory_id: undefined,
    });

    if (value) {
      this._subcategoryService.getSubcategoriesByCategory(value).subscribe({
        next: (res: IApiResponse<ISubcategory[]>) => {
          this.subcategories = res.data;
        },
        error: (err: unknown) => {
          console.error('Error loading subcategories', err);
          this.subcategories = [];
        },
      });
    } else {
      this.subcategories = [];
    }

    this.currentPage = 1;
    this.loadProducts();
  }

  onSubcategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;

    this.filterState.next({
      ...this.filterState.value,
      subcategory_id: value || undefined,
    });

    this.currentPage = 1;
    this.loadProducts();
  }
}
