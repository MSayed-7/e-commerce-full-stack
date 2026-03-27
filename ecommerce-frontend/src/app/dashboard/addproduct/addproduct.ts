import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../../app/core/services/product-service';
import { CommonModule } from '@angular/common';
import {
  IApiResponse,
  ICategory,
  ISubCategory,
  IProductResponse,
} from '../../core/models/category.model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-addproduct',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './addproduct.html',
  styleUrl: './addproduct.css',
})
export class AddProduct implements OnInit {
  categories: ICategory[] = [];
  subCategories: ISubCategory[] = [];
  selectedFile: File | null = null;
  imagePreview: string | null = null;

  productForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    price: new FormControl('', [Validators.required]),
    stock_quantity: new FormControl('', [Validators.required]),
    category_id: new FormControl<string>('', [Validators.required]),
    subcategory_id: new FormControl<string>(''),
    description: new FormControl(''),
  });

  constructor(
    private _productService: ProductService,
    private _cdr: ChangeDetectorRef,
  ) {}
  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this._productService.getCategories().subscribe({
      next: (res: IApiResponse<ICategory[]>) => {
        console.log('Categories received:', res);
        this.categories = res.data;
        this._cdr.detectChanges();
      },

      error: (err: HttpErrorResponse) => console.error(err),
    });
  }

  onCategoryChange(event: Event): void {
    const element = event.target as HTMLSelectElement;
    const categoryId = element.value;

    if (categoryId) {
      this._productService.getSubCategories(categoryId).subscribe({
        next: (res: IApiResponse<ISubCategory[]>) => {
          this.subCategories = res.data;
          this._cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => console.error(err),
      });
    }
  }

  onFileSelected(event: Event): void {
    const element = event.target as HTMLInputElement;
    const file = element.files?.[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result as string;
        this._cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    if (this.productForm.valid && this.selectedFile) {
      const formData = new FormData();

      
      formData.append('name', this.productForm.controls.name.value ?? '');
      formData.append('price', String(this.productForm.controls.price.value ?? 0));
      formData.append(
        'stock_quantity',
        String(this.productForm.controls.stock_quantity.value ?? 0),
      );
      formData.append('category_id', this.productForm.controls.category_id.value ?? '');
      formData.append('subcategory_id', this.productForm.controls.subcategory_id.value ?? '');
      formData.append('description', this.productForm.controls.description.value ?? '');
      formData.append('image', this.selectedFile);

      this._productService.createProduct(formData).subscribe({
        next: (res: IProductResponse) => {
          
          alert(res.message);
          this.productForm.reset();
          this.imagePreview = null;
          this._cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          
          const errorMessage = err.error?.message || 'Something went wrong';
          alert(errorMessage);
        },
      });
    }
  }
}
