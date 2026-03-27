export interface IProduct {
  _id: string;
  name: string;
  price: number;
  image_url: string;
  stock_quantity: number;
}

export interface ICartItem {
  _id: string;
  product_id: IProduct;
  quantity: number;
  unit_price: number;
}

export interface ICartData {
  items: ICartItem[];
  cart_total: number;
  item_count: number;
  price_alerts: any[];
}

export interface ICartResponse {
  items: any;
  success: boolean;
  message: string;
  data: ICartData;
}
export interface IPriceAlert {
  product_id: string;
  product_name: string;
  old_price: number;
  new_price: number;
}

export interface ICart {
  cart_id: string;
  items: ICartItem[];
  item_count: number;
  cart_total: number;
  price_alerts: IPriceAlert[];
}

export interface IAddCartItem {
  product_id: string;
  quantity: number;
}
