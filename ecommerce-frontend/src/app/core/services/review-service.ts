
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { ReviewApiResponse, CreateReviewDto } from '../models/review.model';

@Injectable({
  providedIn: 'root',
})
export class ReviewService {
  private apiUrl = `${environment.apiURL}reviews`;

  constructor(private http: HttpClient) {}

  getApprovedReviews(productId: string): Observable<ReviewApiResponse> {
    return this.http.get<ReviewApiResponse>(`${this.apiUrl}/product/${productId}`);
  }

  submitReview(data: CreateReviewDto): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
    return this.http.post<any>(`${this.apiUrl}`, data, { headers });
  }

  getSiteReviews(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/site-reviews`);
  }
  getAllReviewsForAdmin(status?: string): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    let url = `${this.apiUrl}`;
    if (status) url += `?status=${status}`;
    return this.http.get<any>(url, { headers });
  }

  moderateReview(reviewId: string, status: 'approved' | 'rejected'): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http.patch<any>(`${this.apiUrl}/${reviewId}/moderate`, { status }, { headers });
  }

  deleteReview(reviewId: string): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http.delete<any>(`${this.apiUrl}/${reviewId}`, { headers });
  }
}
