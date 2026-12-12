export type AdminAccount = {
  id: number | string;
  username: string;
  fullName: string;
  email?: string;
  phone: string;
  roleId: number | null;
  isActive: boolean;
  twoFactorEnabled?: boolean;
  lastAccess: string;
  password?: string;
  avatar?: string;
};
