import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap } from '@angular/router';
import { ProductService } from '../../core/services/product-service';
import { CartService } from '../../core/services/cart-service';
import { ReviewService } from '../../core/services/review-service';
import { IProduct } from '../../core/models/product.model';
import { CreateReviewDto, Review, ReviewApiResponse } from '../../core/models/review.model';
import { environment } from '../../../environments/enviroment';

@Component({
  selector: 'app-productdetails',
  templateUrl: './productdetails.html',
  styleUrls: ['./productdetails.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
})
export class Productdetails implements OnInit {
  myProduct!: IProduct;
  slugOrId = '';
  staticLink = environment.staticFilesURL;
  products!: IProduct[];
  reviews: Review[] = [];
  averageRating = 0;
  totalReviews = 0;
  newComment = '';
  newRating = 5;
  isSubmitting = false;

  constructor(
    private _activatedRoute: ActivatedRoute,
    private _productService: ProductService,
    private _cartService: CartService,
    private _cdr: ChangeDetectorRef,
    private reviewService: ReviewService,
  ) {}

  ngOnInit(): void {
    this._activatedRoute.paramMap.subscribe((paramMap: ParamMap) => {
      this.slugOrId = paramMap.get('slug') || paramMap.get('id')!;
      const isSlug = !!paramMap.get('slug');

      this._productService.getProductDetails(this.slugOrId, isSlug).subscribe(
        (res) => {
          this.myProduct = res.data;

          if (this.myProduct?._id) this.loadReviews();

          this._productService
            .getRelatedProducts(this.slugOrId, isSlug)
            .subscribe((productsRes) => {
              this.products = productsRes.data;
              this._cdr.detectChanges();
            });
        },
        (err) => {
          alert('المنتج غير موجود أو الرابط خاطئ.');
        },
      );
    });
  }

  confirmPurchase(): void {
    if (!this.myProduct) return;

    this._cartService.addToCart(this.myProduct._id).subscribe(() => {
      alert('Product added to cart');
    });
  }

  loadReviews(): void {
    this.reviewService
      .getApprovedReviews(this.myProduct._id)
      .subscribe((res: ReviewApiResponse) => {
        if (res.success) {
          this.reviews = res.data.reviews;
          this.averageRating = res.data.summary.average_rating;
          this.totalReviews = res.data.summary.total_reviews;

          const pendingKey = `pending_rev_${this.myProduct._id}`;
          const savedPending = localStorage.getItem(pendingKey);
          if (savedPending) {
            const pendingObj = JSON.parse(savedPending);
            const alreadyExists = this.reviews.some((r) => r._id === pendingObj._id);
            if (!alreadyExists) this.reviews.unshift(pendingObj);
          }
          this._cdr.detectChanges();
        }
      });
  }

  setRating(val: number): void {
    this.newRating = val;
  }

  submitReview(): void {
    if (!this.newComment || this.newComment.length < 10) {
      alert('التعليق يجب أن يكون 10 أحرف على الأقل');
      return;
    }

    this.isSubmitting = true;

    const userData = localStorage.getItem('user');
    const currentUser = userData ? JSON.parse(userData) : null;

    const reviewData: CreateReviewDto = {
      product_id: this.myProduct._id,
      content: this.newComment,
      rating: this.newRating,
    };

    this.reviewService.submitReview(reviewData).subscribe({
      next: (res: ReviewApiResponse) => {
        const newReview: Review = {
          _id: res.data?._id || 'temp-' + Date.now(),
          content: this.newComment,
          rating: this.newRating,
          created_at: new Date().toISOString(),
          status: 'pending',
          user_id: {
            _id: currentUser?._id || '',
            name: currentUser?.name || currentUser?.username || 'أنت',
            image_url: currentUser?.image_url || '',
          },
          product_id: {
            _id: this.myProduct._id,
            name: this.myProduct.name,
            slug: this.myProduct.slug,
            image_url: this.myProduct.image_url,
          },
        };

        localStorage.setItem(`pending_rev_${this.myProduct._id}`, JSON.stringify(newReview));
        this.reviews.unshift(newReview);
        this.newComment = '';
        this.newRating = 5;
        this.isSubmitting = false;
        this._cdr.detectChanges();
      },
      error: (err) => {
        this.isSubmitting = false;
        alert(err.error?.message || 'حدث خطأ أثناء إرسال التقييم');
      },
    });
  }
}
