export interface ICategory {
  _id: string;
  name: string;
  slug: string;
}
export interface ICategoriesRes {
  success: boolean;
  data: ICategory[];
}
export interface ISubCategory {
  _id: string;
  name: string;
  slug: string;
  category_id: string;
}

export interface IApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
export interface IProduct {
  _id: string;
  name: string;
  price: number;
  stock_quantity: number;
  image: string;
  category_id: string;
  subcategory_id?: string;
  description?: string;
}

export interface IProductResponse {
  success: boolean;
  message: string;
  data: IProduct;
}
