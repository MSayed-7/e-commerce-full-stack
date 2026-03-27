export interface IDashboardOverview {
  sales: {
    total_revenue: number;
    revenue_this_month: number;
    revenue_today: number;
  };
  orders: {
    total: number;
    this_month: number;
    pending: number;
  };
  users: {
    total: number;
    new_this_month: number;
  };
  products: {
    total: number;
    low_stock: number;
  };
}

export interface ITopProduct {
  product_name: string;
  total_quantity: number;
  total_revenue: number;
  order_count: number;
}
