import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ReviewService } from '../../core/services/review-service';
import { Review, CreateReviewDto } from '../../core/models/review.model';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './review.html',
  styleUrl: './review.css',
})
export class ReviewsComponent implements OnInit {
  reviews: Review[] = [];

  newComment: string = '';
  newRating: number = 5;
  isSubmitting: boolean = false;
  isLoading: boolean = true;

  constructor(
    private reviewService: ReviewService,
    private cdr: ChangeDetectorRef, 
  ) {}

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.isLoading = true;
    console.log('جاري طلب تقييمات الموقع من السيرفر...');

    this.reviewService.getSiteReviews().subscribe({
      next: (res) => {
        console.log('الرد الكامل من السيرفر:', res);

       
        if (res && res.data) {
          this.reviews = Array.isArray(res.data) ? res.data : res.data.reviews || [];
        } else {
          this.reviews = [];
        }

        console.log('التقييمات التي سيتم عرضها:', this.reviews);

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        console.error('فشل في تحميل تقييمات الموقع:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  setRating(stars: number): void {
    if (!this.isSubmitting) {
      this.newRating = stars;
    }
  }

  onSubmit(): void {
    const cleanContent = this.newComment.trim();

    if (cleanContent.length < 10) {
      alert(`التعليق قصير جداً (${cleanContent.length} حرف). يجب أن يكون 10 أحرف على الأقل.`);
      return;
    }

    const reviewData: CreateReviewDto = {
      content: cleanContent,
      rating: Math.floor(this.newRating),
    };

    this.isSubmitting = true;
    this.reviewService.submitReview(reviewData).subscribe({
      next: (res) => {
        alert('تم إرسال تقييمك بنجاح! سيظهر بعد مراجعة الإدارة.');
        this.newComment = '';
        this.newRating = 5;
        this.isSubmitting = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting = false;
        const msg = err.error?.errors
          ? err.error.errors[0].msg
          : err.error?.message || 'فشل الإرسال';
        alert('خطأ: ' + msg);
        this.cdr.detectChanges();
      },
    });
  }
}
