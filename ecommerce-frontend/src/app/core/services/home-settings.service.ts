import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IApiResponse } from '../models/user.model';
import { IHomeSettings } from '../models/home-settings.model';

@Injectable({
  providedIn: 'root',
})
export class HomeSettingsService {
  private apiUrl = `${environment.apiURL}home-settings`;

  constructor(private http: HttpClient) {}

  getSettings(): Observable<IApiResponse<IHomeSettings>> {
    return this.http.get<IApiResponse<IHomeSettings>>(this.apiUrl);
  }

  updateSettings(formData: FormData): Observable<IApiResponse<IHomeSettings>> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.put<IApiResponse<IHomeSettings>>(this.apiUrl, formData, { headers });
  }
}
