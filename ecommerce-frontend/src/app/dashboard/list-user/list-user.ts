import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from '../../core/services/user-service';
import { IUser } from '../../core/models/user.model';

@Component({
  selector: 'app-list-user',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './list-user.html',
  styleUrls: ['./list-user.css'],
})
export class ListUser implements OnInit {
  users!: IUser[];

  constructor(
    private _userService: UserService,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers() {
    this._userService.getAllUsers().subscribe((res) => {
      this.users = res.data.map((u: any) => ({ ...u, isActive: u.is_active }));
      this._cdr.detectChanges();
    });
  }

  trackById(index: number, user: IUser) {
    return user._id;
  }

  toggleUserStatus(user: IUser) {
    const newStatus = !user.isActive;

    this._userService.updateUserStatus(user._id, newStatus).subscribe({
      next: (res: any) => {
        user.isActive = res.data.isActive;
        this._cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Failed to update user status', err);
      },
    });
  }
}
