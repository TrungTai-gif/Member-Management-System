export type AdminAccount = {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  phone: string;
  role: string;
  isActive: boolean;
  lastAccess: string;
  password?: string;
  avatar?: string;
};