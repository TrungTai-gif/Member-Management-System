import type { AdminAccount } from "../types/typesAdminAccount";
import profileAvatar from "../assets/images/committee-member-avatar.png";

export const initialAdminAccounts: AdminAccount[] = [
  {
    id: 1,
    username: "user1@gmail.com",
    fullName: "Người dùng 1",
    phone: "0944141498",
    role: "Vai trò 2",
    isActive: true,
    lastAccess: "25/07/2021 19:00:00",
    avatar: profileAvatar,
  },
  {
    id: 2,
    username: "user2@gmail.com",
    fullName: "Người dùng 2",
    phone: "0326597203",
    role: "",
    isActive: true,
    lastAccess: "25/07/2021 19:00:00",
    avatar: profileAvatar,
  },
  {
    id: 3,
    username: "user3@gmail.com",
    fullName: "Người dùng 3",
    phone: "0799749165",
    role: "Vai trò 3",
    isActive: false,
    lastAccess: "25/07/2021 19:00:00",
    avatar: profileAvatar,
  },
  {
    id: 4,
    username: "user4@gmail.com",
    fullName: "Người dùng 4",
    phone: "0326597413",
    role: "Vai trò 2",
    isActive: false,
    lastAccess: "25/07/2021 19:00:00",
    avatar: profileAvatar,
  },
];