import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/services/auth-service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  constructor(
    private _router: Router,
    private _authService: AuthService,
  ) {}
  loginForm: FormGroup = new FormGroup({
    email: new FormControl(''),
    password: new FormControl(''),
  });

  cancel() {
    this._router.navigate(['home']);
  }
  onSubmit() {
    if (this.loginForm.valid) {
      this._authService.login(this.loginForm.value).subscribe({
        next: (res: any) => {
          console.log('بيانات الـ User:', res.user); 

          const userRole = res.user.role;

          if (userRole === 'admin') {
            this._router.navigate(['/dashboard/home']);
          } else {
            this._router.navigate(['/home']);
          }
        },
        error: (err) => {
          console.error('Login failed', err);
          alert(err.error?.message || 'Login failed');
        },
      });
    }
  }
}
