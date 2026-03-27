export interface IOrderItem {
  _id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface IAddress {
  street?: string;
  city: string;
  country: string;
  zip?: string;
}

export interface IOrder {
  _id: string;
  user_id: string | any;
  total_amount: number;
  status:
    | 'Pending'
    | 'Prepared'
    | 'Shipped'
    | 'Delivered'
    | 'Rejected'
    | 'CancelledByUser'
    | 'CancelledByAdmin';
  phone: string;
  address: IAddress;
  items: IOrderItem[];
  is_cancellable: boolean;
  created_at: string;
  updated_at: string;
}

export interface IOrdersResponse {
  success: boolean;
  message: string;
  data: IOrder[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}


export interface IOrderResponse {
  success: boolean;
  message: string;
  data: IOrder;
}
