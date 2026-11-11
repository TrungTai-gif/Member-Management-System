export interface LoginApiResponse {
  token: string;
  fullName: string;
  permisions: string[];
}

export interface CurrentUser {
  fullName: string;
  permisions: string[];
}

export interface AuthContextType {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (authData: LoginApiResponse) => void;
  logout: () => void;
}