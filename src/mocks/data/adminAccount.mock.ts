export type AdminAccountBackendDto = {
  userName: string;
  username: string;
  fullName: string;
  email?: string;
  phone: string;
  roleId: number;
  role: number;
  isActive: boolean;
  lastAccess: string | null;
  avatarUrl: string | null;
  password?: string;
};

export const initialAdminAccounts: AdminAccountBackendDto[] = [
  {
    userName: "cuongnv.tg@ut.edu.vn",
    username: "cuongnv.tg@ut.edu.vn",
    fullName: "Nguyễn Viết Cường",
    email: "cuongnv.tg@ut.edu.vn",
    phone: "0908765674",
    roleId: 3,
    role: 3,
    isActive: true,
    lastAccess: "2026-11-22T08:00:00Z",
    avatarUrl: null,
    password: "abc123!",
  },
  {
    userName: "vophuongnghi@gmail.com",
    username: "vophuongnghi@gmail.com",
    fullName: "Võ Phương Nghi",
    email: "vophuongnghi@gmail.com",
    phone: "0903123456",
    roleId: 3,
    role: 3,
    isActive: true,
    lastAccess: "2026-11-21T14:30:00Z",
    avatarUrl: null,
    password: "abc123!",
  },
  {
    userName: "admin.hca@alta.com.vn",
    username: "admin.hca@alta.com.vn",
    fullName: "Trần Văn Quản Trị",
    email: "admin.hca@alta.com.vn",
    phone: "0912345678",
    roleId: 3,
    role: 3,
    isActive: true,
    lastAccess: "2026-11-22T02:15:00Z",
    avatarUrl: null,
    password: "Password123!",
  },
  {
    userName: "ketoan.hca@alta.com.vn",
    username: "ketoan.hca@alta.com.vn",
    fullName: "Lê Thị Thu Thảo",
    email: "ketoan.hca@alta.com.vn",
    phone: "0934567890",
    roleId: 5,
    role: 5,
    isActive: true,
    lastAccess: "2026-11-20T11:20:00Z",
    avatarUrl: null,
    password: "Password123!",
  },
  {
    userName: "hoivien.hca@alta.com.vn",
    username: "hoivien.hca@alta.com.vn",
    fullName: "Phạm Minh Tuấn",
    email: "hoivien.hca@alta.com.vn",
    phone: "0978901234",
    roleId: 4,
    role: 4,
    isActive: false,
    lastAccess: "2026-11-15T09:10:00Z",
    avatarUrl: null,
    password: "Password123!",
  },
];
