import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReviewService } from '../../core/services/review-service';
import { Review } from '../../core/models/review.model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-admin-reviews',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './db-review.html',
  styleUrl: './db-review.css',
})
export class AdminReviewsComponent implements OnInit {
  reviews: Review[] = [];
  isLoading: boolean = true;
  filterStatus: string = 'pending'; 

  constructor(
    private reviewService: ReviewService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(status: string = this.filterStatus): void {
    this.filterStatus = status;
    this.isLoading = true;
    this.reviewService.getAllReviewsForAdmin(status).subscribe({
      next: (res) => {
        this.reviews = res.data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  updateStatus(reviewId: string, newStatus: 'approved' | 'rejected'): void {
    this.reviewService.moderateReview(reviewId, newStatus).subscribe({
      next: () => {
        alert(`تم ${newStatus === 'approved' ? 'الموافقة على' : 'رفض'} التعليق بنجاح`);
        this.reviews = this.reviews.filter((r) => r._id !== reviewId);
      },
      error: (err: HttpErrorResponse) => {
        alert(err.error?.message || 'فشل تحديث الحالة');
      },
    });
  }
}
