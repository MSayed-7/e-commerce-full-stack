import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Home as LayoutHome } from './layout/home/home';
import { ProductList } from './layout/productlist/productlist';
import { Account } from './layout/account/account';
import { Dashboard } from './dashboard/dashboard';
import { Home } from './dashboard/home/home';
import { AddProduct } from './dashboard/addproduct/addproduct';
import { Login } from './login/login';
import { NotFound } from './not-found/not-found';
import { Productdetails } from './layout/productdetails/productdetails';
import { ListUser } from './dashboard/list-user/list-user';
import { authGuard } from './core/guards/auth-guard';
import { adminGuard } from './core/guards/admin-guard';
import { CartComponent } from './layout/cart/cart';
import { CheckoutComponent } from './layout/checkout/checkout';
import { ReviewsComponent } from './layout/review/review';
import { About } from './layout/about/about';
import { Contact } from './layout/contact/contact';
import { Faqs } from './layout/faqs/faqs';
import { Register } from './register/register';
import { ProductList as DashboardProductList } from './dashboard/product-list/product-list';
import { EditProduct } from './dashboard/edit-product/edit-product';
import { Orders } from './dashboard/order/order';
import { AdminReviewsComponent } from './dashboard/db-review/db-review';
import { EditCategories } from './dashboard/edit-categories/edit-categories';
import { HomeSettingsComponent } from './dashboard/home-settings/home-settings';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: LayoutHome },
      { path: 'productlist', component: ProductList },
      { path: 'account', component: Account, canActivate: [authGuard] },
      { path: 'product/:slug', component: Productdetails },
      { path: 'cart', component: CartComponent },
      { path: 'checkout', component: CheckoutComponent },
      { path: 'review', component: ReviewsComponent },
      { path: 'about-us', component: About },
      { path: 'contact-us', component: Contact },
      { path: 'faqs', component: Faqs },
      { path: 'review', component: ReviewsComponent },
    ],
  },
  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: Home },
      { path: 'addproduct', component: AddProduct },
      { path: 'userslist', component: ListUser },
      { path: 'products', component: DashboardProductList },
      { path: 'edit-product/:id', component: EditProduct },
      { path: 'orders', component: Orders },
      { path: 'app-admin-review', component: AdminReviewsComponent },
      { path: 'edit-categories', component: EditCategories },
      { path: 'home-settings', component: HomeSettingsComponent },
    ],
  },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: '**', component: NotFound },
];
