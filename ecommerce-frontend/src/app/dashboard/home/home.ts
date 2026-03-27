import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IDashboardOverview, ITopProduct } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard-service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  stats: IDashboardOverview | null = null;
  topProducts: ITopProduct[] = [];
  loading: boolean = true;
  constructor(
    private _dashboardService: DashboardService,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }
  loadDashboardData(): void {
    this._dashboardService.getOverview().subscribe({
      next: (data) => {
        this.stats = data;
        this.loading = false;

        
        this._cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this._cdr.detectChanges();
      },
    });
  }
}
