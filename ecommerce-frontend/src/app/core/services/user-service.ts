import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/enviroment';
import { IUsersRes } from '../models/user.model';
import { AuthService } from './auth-service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private apiURL = environment.apiURL + 'users';

  constructor(
    private _http: HttpClient,
    private _authService: AuthService,
  ) {}

  getAllUsers(): Observable<IUsersRes> {
    const token = this._authService.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
    return this._http.get<IUsersRes>(this.apiURL, { headers });
  }

  updateUserStatus(userId: string, isActive: boolean) {
    const token = this._authService.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    return this._http.patch<{ data: any }>(
      `${this.apiURL}/${userId}/status`,
      { isActive },
      { headers },
    );
  }
}
