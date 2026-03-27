export interface IUser {
  isActive: any;
  _id: string;
  name: string;
  role: string;
}
export interface IUsersRes {
  message: string;
  data: IUser[];
}
export interface IUserProfile {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
}

export interface IProfileResponse {
  success: boolean;
  message: string;
  data: IUserProfile;
}
export interface ICategory {
  _id: string;
  name: string;
  slug: string;
  subcategories?: ISubcategory[]; 
}

export interface ISubcategory {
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
