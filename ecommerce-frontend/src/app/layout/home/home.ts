import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ProductService } from '../../core/services/product-service';
import { IProduct } from '../../core/models/product.model';
import { HomeSettingsService } from '../../core/services/home-settings.service';

@Component({
  selector: 'app-home',
  standalone: true,

  imports: [RouterLink, CommonModule, CurrencyPipe],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  products: IProduct[] = [];
  homeData: any;

  constructor(
    private _productService: ProductService,
    private cdr: ChangeDetectorRef,
    private _homeService: HomeSettingsService,
  ) {}

  ngOnInit(): void {
    this.getLatestProducts();
    this._homeService.getSettings().subscribe((res) => {
      this.homeData = res.data;
    });
  }

  getLatestProducts(): void {
    this._productService.getProducts().subscribe({
      next: (res) => {
        this.products = res.data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching products', err),
    });
  }
}
