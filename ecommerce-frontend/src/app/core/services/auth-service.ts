import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { IUserProfile, IProfileResponse } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiURL = environment.apiURL + 'auth';

  private currentUserSubject = new BehaviorSubject<IUserProfile | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  router: any;

  constructor(private _http: HttpClient) {
    this.authInit();
  }

  authInit(): void {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      this.currentUserSubject.next(JSON.parse(savedUser));
    }
  }

  getAuthData(): Observable<IUserProfile | null> {
    return this.currentUser$;
  }

  public get currentUserValue(): IUserProfile | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  isLoggedInWithRole(role: string): boolean {
    const user = this.currentUserValue;
    return this.isLoggedIn() && user?.role === role;
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  login(credentials: any): Observable<any> {
    return this._http.post<any>(`${this.apiURL}/login`, credentials).pipe(
      tap((res: any) => {
        if (res.token) {
          localStorage.setItem('token', res.token);
          localStorage.setItem('user', JSON.stringify(res.user));
          this.currentUserSubject.next(res.user);
        }
      }),
    );
  }

  register(userData: any): Observable<any> {
    return this._http.post<any>(`${this.apiURL}/register`, userData).pipe(
      tap((res: any) => {
        const data = res.data;
        if (data?.token) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
          this.currentUserSubject.next(data.user);
        }
      }),
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('session_id');
    this.currentUserSubject.next(null);
  }


  updateProfile(userData: any): Observable<any> {
    const userId = this.currentUserValue?._id;
    const token = this.getToken(); 

    if (!token) {
      console.error('No token found!');
      return new Observable();
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    return this._http
      .patch<any>(`${environment.apiURL}users/${userId}`, userData, { headers })
      .pipe(
        tap((res) => {
          if (res && res.data) {
            const updatedUser = { ...this.currentUserValue, ...res.data };
            this.currentUserSubject.next(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
          }
        }),
      );
  }
}
