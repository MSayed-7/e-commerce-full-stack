export interface ISubcategory {
  _id: string;
  name: string;
  slug: string;
  category_id: string;
}

export interface ISubcategoriesRes {
  success: boolean;
  data: ISubcategory[];
}
