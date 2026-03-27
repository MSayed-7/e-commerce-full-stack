import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IProductRes, IProductsRes, IProductFilters } from '../models/product.model';
import { IApiResponse, ICategory, IProductResponse, ISubCategory } from '../models/category.model';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private baseApiUrl = environment.apiURL;
  private apiURL = environment.apiURL + 'products/';

  constructor(private _http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getCategories(): Observable<IApiResponse<ICategory[]>> {
    return this._http.get<IApiResponse<ICategory[]>>(`${this.baseApiUrl}categories`);
  }

  getSubCategories(categoryId: string): Observable<IApiResponse<ISubCategory[]>> {
    return this._http.get<IApiResponse<ISubCategory[]>>(
      `${this.baseApiUrl}subcategories?category=${categoryId}`,
    );
  }

  getSubCategoriesByCategoryId(categoryId: string): Observable<IApiResponse<ISubCategory[]>> {
    return this.getSubCategories(categoryId);
  }

  getProducts(params?: Record<string, string>): Observable<IProductsRes> {
    return this._http.get<IProductsRes>(this.apiURL, { params });
  }

  getProductDetailsById(id: string): Observable<IProductRes> {
    return this._http.get<IProductRes>(`${this.apiURL}${id}`);
  }

  getProductDetails(idOrSlug: string, isSlug: boolean = true): Observable<IProductRes> {
    if (isSlug) return this._http.get<IProductRes>(`${this.apiURL}slug/${idOrSlug}`);
    return this._http.get<IProductRes>(`${this.apiURL}${idOrSlug}`);
  }

  createProduct(formData: FormData): Observable<IProductResponse> {
    return this._http.post<IProductResponse>(this.apiURL, formData, {
      headers: this.getAuthHeaders(),
    });
  }

  updateProduct(id: string, formData: FormData): Observable<IApiResponse<null>> {
    return this._http.put<IApiResponse<null>>(`${this.apiURL}${id}`, formData, {
      headers: this.getAuthHeaders(),
    });
  }

  deleteProduct(id: string): Observable<IApiResponse<null>> {
    return this._http.delete<IApiResponse<null>>(`${this.apiURL}${id}`, {
      headers: this.getAuthHeaders(),
    });
  }

  // --- Extra Product Methods ---
  getRelatedProducts(idOrSlug: string, isSlug: boolean = true): Observable<IProductsRes> {
    return this._http.get<IProductsRes>(`${this.apiURL}related/${idOrSlug}`);
  }

  getProductsfilrer(
    filters?: IProductFilters,
    page: number = 1,
    limit: number = 8,
  ): Observable<IProductsRes> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    if (filters) {
      if (filters.search) params = params.set('search', filters.search);
      if (filters.category_id) params = params.set('category_id', filters.category_id);
      if (filters.subcategory_id) params = params.set('subcategory_id', filters.subcategory_id);
    }
    return this._http.get<IProductsRes>(this.apiURL, { params });
  }
}
