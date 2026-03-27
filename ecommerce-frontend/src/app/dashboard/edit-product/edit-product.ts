import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ProductService } from '../../core/services/product-service';
import { IProductRes } from '../../core/models/product.model';
import { ICategory, ISubCategory, IApiResponse } from '../../core/models/category.model';

@Component({
  selector: 'app-edit-product',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-product.html',
})
export class EditProduct implements OnInit {
  productId: string | null = null;
  categories: ICategory[] = [];
  subCategories: ISubCategory[] = [];
  imagePreview: string | null = null;
  selectedFile: File | null = null;

  editForm = new FormGroup({
    name: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    price: new FormControl<number | null>(null, [Validators.required]),
    stock_quantity: new FormControl<number | null>(null, [Validators.required]),
    category_id: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    subcategory_id: new FormControl<string>('', { nonNullable: true }),
    description: new FormControl<string>('', { nonNullable: true }),
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private _productService: ProductService,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id');
    this.loadCategories();
    if (this.productId) {
      this.loadProductData(this.productId);
    }
  }

  loadCategories(): void {
    this._productService.getCategories().subscribe({
      next: (res) => {
        this.categories = res.data;
        this._cdr.detectChanges();
      },
    });
  }

  loadProductData(id: string): void {
    this._productService.getProductDetailsById(id).subscribe({
      next: (res: IProductRes) => {
        const p = res.data;
        this.editForm.patchValue({
          name: p.name,
          price: p.price,
          stock_quantity: p.stock_quantity,
          category_id: p.category_id._id, 
          description: p.description,
        });

        this.imagePreview = p.image_url;

        
        this.loadSubCategories(p.category_id._id);
        this._cdr.detectChanges();
      },
    });
  }

  onCategoryChange(event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const categoryId = selectElement.value;
    if (categoryId) {
      this.subCategories = []; 
      this.editForm.get('subcategory_id')?.setValue(''); 
      this.loadSubCategories(categoryId);
    }
  }

  loadSubCategories(categoryId: string): void {
    
    this._productService.getSubCategoriesByCategoryId(categoryId).subscribe({
      next: (res: IApiResponse<ISubCategory[]>) => {
        this.subCategories = res.data;
        this._cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching subcategories:', err);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.[0]) {
      this.selectedFile = input.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result as string;
        this._cdr.detectChanges();
      };
      reader.readAsDataURL(this.selectedFile);
    }
  }

  onSubmit(): void {
    if (this.editForm.valid && this.productId) {
      const formData = new FormData();

      
      formData.append('name', this.editForm.controls.name.value ?? '');
      formData.append('price', String(this.editForm.controls.price.value ?? 0));
      formData.append('stock_quantity', String(this.editForm.controls.stock_quantity.value ?? 0));
      formData.append('category_id', this.editForm.controls.category_id.value ?? '');
      formData.append('subcategory_id', this.editForm.controls.subcategory_id.value ?? '');
      formData.append('description', this.editForm.controls.description.value ?? '');

      if (this.selectedFile) {
        formData.append('image', this.selectedFile);
      }

      this._productService.updateProduct(this.productId, formData).subscribe({
        next: () => {
          alert('Product updated successfully');
          this.router.navigate(['/dashboard/products']);
        },
        error: (err: HttpErrorResponse) => {
          alert(err.error?.message || 'Update failed');
        },
      });
    }
  }
}
