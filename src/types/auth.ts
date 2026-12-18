export interface LoginApiResponse {
  token?: string;
  requiresTwoFactor?: boolean;
  tempToken?: string;
  fullName: string;
  username?: string;
  roleName?: string;
  avatar?: string | null;
  lastAccess?: string | null;
  canCheckIn?: boolean;
  permisions: string[];
}

export interface VerifyAuthResponse {
  valid?: boolean;
  status?: boolean;
  username?: string;
  fullName?: string;
  phone?: string;
  roleId?: number;
  roleName?: string;
  avatarUrl?: string | null;
  canCheckIn?: boolean;
  permisions?: string[];
}

export interface CurrentUser {
  fullName: string;
  username?: string;
  roleName?: string;
  avatar?: string | null;
  canCheckIn?: boolean;
  permisions: string[];
}

export interface AuthContextType {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (authData: LoginApiResponse, remember?: boolean) => void;
  updateUser: (partial: Partial<CurrentUser>) => void;
  logout: () => Promise<void>;
}
