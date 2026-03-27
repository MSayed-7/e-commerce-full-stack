export interface IHero {
  topTitle: string;
  mainTitle: string;
  description: string;
  backgroundImage: string;
  primaryBtnText: string;
  primaryBtnLink: string;
  outlineBtnText: string;
  outlineBtnLink: string;
}

export interface ICategoryItem {
  name: string;
  imageUrl: string;
  link: string;
}

export interface ICategoriesSection {
  title: string;
  items: ICategoryItem[];
}

export interface IHomeSettings {
  _id?: string; 
  hero: IHero;
  categoriesSection: ICategoriesSection;
  createdAt?: string;
  updatedAt?: string;
}
