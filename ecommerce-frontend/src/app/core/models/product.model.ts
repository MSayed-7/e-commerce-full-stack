export interface IProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  stock_quantity: number;
  image_url: string;
  slug: string;
  category_id: {
    _id: string;
    name: string;
    slug: string;
  };
}

export interface IProductsRes {
  meta: any;
  message: string;
  data: IProduct[];
}

export interface IProductRes {
  success: boolean;
  message: string;
  data: IProduct;
}

export interface IProductFilters {
  search?: string;
  category_id?: string;
  subcategory_id?: string;
  min_price?: number;
  max_price?: number;
}
export interface Product1 {
  _id: string;
  name: string;
  price: number;
  description: string;
  image_url: string;
  stock_quantity: number;
  slug?: string;
}
