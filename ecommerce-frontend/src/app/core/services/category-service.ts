import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IApiResponse, ICategory } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  private apiUrl = `${environment.apiURL}categories`;

  constructor(private http: HttpClient) {}

  getAllCategoriesWithSub(): Observable<IApiResponse<ICategory[]>> {
    return this.http.get<IApiResponse<ICategory[]>>(`${this.apiUrl}/all-with-sub`);
  }

  createCategory(data: { name: string }): Observable<IApiResponse<ICategory>> {
    const token = localStorage.getItem('token');
    const headers = {
      Authorization: `Bearer ${token}`,
    };
    return this.http.post<IApiResponse<ICategory>>(this.apiUrl, data, { headers });
  }

  deleteCategory(id: string): Observable<IApiResponse<void>> {
    const token = localStorage.getItem('token'); // تأكد من المسمى عندك
    const headers = { Authorization: `Bearer ${token}` };
    return this.http.delete<IApiResponse<void>>(`${this.apiUrl}/${id}`, { headers });
  }
  getCategories(): Observable<IApiResponse<ICategory[]>> {
    return this.http.get<IApiResponse<ICategory[]>>(this.apiUrl);
  }
}
