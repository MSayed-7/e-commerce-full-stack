import { Component, Input } from '@angular/core';
import { IProduct } from '../../../core/models/product.model';
import { environment } from '../../../../environments/enviroment';
import { RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './product.html',
  styleUrl: './product.css',
})
export class Product {
  private _id(_id: any) {
    throw new Error('Method not implemented.');
  }
  @Input() myProduct!: IProduct;
  staticURL = environment.staticFilesURL;
}
