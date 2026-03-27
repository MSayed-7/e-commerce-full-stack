
export interface ILoginData {
  email: string;
  password: string;
}


export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  phone?: string;
}


export interface IAuthResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: IUser;
  };
}


export interface ITokenData {
  id: string; 
  role: string;
  iat: number;
  exp: number;
  name: string;
}
