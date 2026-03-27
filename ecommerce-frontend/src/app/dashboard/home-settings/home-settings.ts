import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HomeSettingsService } from '../../core/services/home-settings.service';
import { IHomeSettings } from '../../core/models/home-settings.model';

@Component({
  selector: 'app-home-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home-settings.html',
  styleUrl: './home-settings.css',
})
export class HomeSettingsComponent implements OnInit {
  settings: IHomeSettings = {
    hero: {
      topTitle: '',
      mainTitle: '',
      description: '',
      backgroundImage: '',
      primaryBtnText: '',
      primaryBtnLink: '',
      outlineBtnText: '',
      outlineBtnLink: '',
    },
    categoriesSection: {
      title: '',
      items: [],
    },
  };
  heroFile?: File;
  catFiles: (File | undefined)[] = [undefined, undefined];

  constructor(private _homeService: HomeSettingsService) {}

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings() {
    this._homeService.getSettings().subscribe({
      next: (res) => {
        this.settings = res.data;
      },
    });
  }

  onFileSelected(event: any, type: string, index?: number) {
    const file = event.target.files[0];
    if (type === 'hero') this.heroFile = file;
    if (type === 'cat' && index !== undefined) this.catFiles[index] = file;
  }


  addCategoryItem() {
    if (!this.settings.categoriesSection.items) {
      this.settings.categoriesSection.items = [];
    }
    this.settings.categoriesSection.items.push({
      name: '',
      link: '/productlist',
      imageUrl: '',
    });
    this.catFiles.push(undefined); 
  }

  removeCategoryItem(index: number) {
    if (confirm('هل أنت متأكد من حذف هذا القسم من العرض؟')) {
      this.settings.categoriesSection.items.splice(index, 1);
      this.catFiles.splice(index, 1);
    }
  }

  saveSettings() {
    const formData = new FormData();

    formData.append('hero', JSON.stringify(this.settings.hero));
    formData.append('categoriesSection', JSON.stringify(this.settings.categoriesSection));

    if (this.heroFile) formData.append('heroBackgroundImage', this.heroFile);

    this.catFiles.forEach((file, index) => {
      if (file) {
        formData.append(`categoryImage_${index}`, file);
      }
    });

    this._homeService.updateSettings(formData).subscribe({
      next: () => alert('تم حفظ التعديلات بنجاح'),
      error: (err) => alert('خطأ في الحفظ'),
    });
  }
}
