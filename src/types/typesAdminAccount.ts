export type AdminAccount = {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  phone: string;
  roleId: number | null;
  isActive: boolean;
  lastAccess: string;
  password?: string;
  avatar?: string;
};