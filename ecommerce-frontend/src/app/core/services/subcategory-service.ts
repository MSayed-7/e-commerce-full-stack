import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IApiResponse, ISubcategory } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class SubcategoryService {
  private apiUrl = `${environment.apiURL}subcategories`;

  constructor(private http: HttpClient) {}

  createSubcategory(data: { name: string; category_id: string }): Observable<any> {
    const token = localStorage.getItem('token'); 
    const headers = { Authorization: `Bearer ${token}` };

    return this.http.post<any>(this.apiUrl, data, { headers });
  }

  deleteSubcategory(id: string): Observable<IApiResponse<void>> {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    return this.http.delete<IApiResponse<void>>(`${this.apiUrl}/${id}`, { headers });
  }
  getSubcategoriesByCategory(categoryId: string): Observable<IApiResponse<ISubcategory[]>> {
    return this.http.get<IApiResponse<ISubcategory[]>>(`${this.apiUrl}/category/${categoryId}`);
  }
}
