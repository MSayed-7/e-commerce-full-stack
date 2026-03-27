import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../core/services/category-service';
import { SubcategoryService } from '../../core/services/subcategory-service';
import { IApiResponse, ICategory, ISubcategory } from '../../core/models/user.model';

@Component({
  selector: 'app-edit-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-categories.html',
  styleUrl: './edit-categories.css',
})
export class EditCategories implements OnInit {
  categories: ICategory[] = [];
  currentSubcategories: ISubcategory[] = [];

  selectedParentId: string = '';
  newSubName: string = '';

  constructor(
    private _categoryService: CategoryService,
    private _subCategoryService: SubcategoryService,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadMainCategories();
  }

  loadMainCategories(): void {
    this._categoryService.getCategories().subscribe((res: IApiResponse<ICategory[]>) => {
      this.categories = res.data;
      this._cdr.detectChanges();
    });
  }

  onMainCategoryChange(): void {
    if (this.selectedParentId) {
      this._subCategoryService
        .getSubcategoriesByCategory(this.selectedParentId)
        .subscribe((res: IApiResponse<ISubcategory[]>) => {
          this.currentSubcategories = res.data;
          this._cdr.detectChanges();
        });
    } else {
      this.currentSubcategories = [];
    }
  }

  openAddMainModal(): void {
    const name = prompt('أدخل اسم الفئة الرئيسية الجديدة:');
    if (name && name.trim()) {
      this._categoryService.createCategory({ name }).subscribe(() => {
        this.loadMainCategories();
      });
    }
  }

  addSubCategory(): void {
    if (!this.newSubName.trim() || !this.selectedParentId) return;

    this._subCategoryService
      .createSubcategory({
        name: this.newSubName,
        category_id: this.selectedParentId,
      })
      .subscribe(() => {
        this.newSubName = '';
        this.onMainCategoryChange(); 
      });
  }

  deleteCategory(id: string): void {
    if (
      confirm(
        'هل أنت متأكد من حذف الفئة الرئيسية؟ ملاحظة: لن يتم الحذف إذا كان هناك فئات فرعية أو منتجات مرتبطة بها.',
      )
    ) {
      this._categoryService.deleteCategory(id).subscribe({
        next: (res) => {
          alert('تم حذف الفئة الرئيسية بنجاح');
          this.loadMainCategories(); 
        },
        error: (err: any) => {
          alert(err.error?.message || 'حدث خطأ أثناء الحذف');
        },
      });
    }
  }

  deleteSubCategory(id: string): void {
    if (confirm('هل تريد حذف هذه الفئة الفرعية؟')) {
      this._subCategoryService.deleteSubcategory(id).subscribe({
        next: (res) => {
          alert('تم حذف الفئة الفرعية');
          this.onMainCategoryChange(); 
        },
        error: (err: any) => {
          alert(err.error?.message || 'فشلت عملية الحذف');
        },
      });
    }
  }
}
