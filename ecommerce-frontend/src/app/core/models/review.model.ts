export interface Review {
  _id: string;
  user_id: {
    _id: string;
    name: string;
    image_url?: string;
  };
  product_id: {
    _id: string;
    name: string;
    slug: string;
    image_url?: string;
  };
  content: string;
  rating: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface ReviewSummary {
  average_rating: number;
  total_reviews: number;
  rating_breakdown: { [key: number]: number };
}
export interface ReviewApiResponse {
  success: boolean;
  data: {
    _id: string;
    reviews: Review[];
    summary: {
      average_rating: number;
      total_reviews: number;
      rating_breakdown: { [key: number]: number };
    };
  };
}
export interface CreateReviewDto {
  product_id?: string;
  content: string;
  rating: number;
}
