import { Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth-service';
import { ITokenData } from '../../../core/models/auth.model';
import { CartService } from '../../../core/services/cart-service';
import { Observable } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { IUserProfile } from '../../../core/models/user.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  cartCount: number = 0;
  cartCount$!: Observable<number>;

  constructor(
    private _authService: AuthService,
    private _cartService: CartService,
    private _router: Router,
  ) {}

  userData: IUserProfile | null = null;

  ngOnInit(): void {
    this._cartService.getCartCount().subscribe((count) => {
      this.cartCount = count;
    });

    this._authService.getAuthData().subscribe((data: IUserProfile | null) => {
      this.userData = data;
      console.log('بيانات المستخدم في الهيدر:', this.userData);
    });
  }
  logout() {
    this._authService.logout();
    this._router.navigate(['/login']).then((navigated) => {
      if (!navigated) {
        window.location.href = '/login';
      }
    });
  }
}
