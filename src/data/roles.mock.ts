import type { Role } from "../types/typesRole";
import {
  systemPermissionGroups,
  allPerms,
  groupPerms,
  viewPerms,
} from "../constants/permissions";

export { systemPermissionGroups };

// Dữ liệu vai trò mẫu theo chức năng dự án.
export const initialRoles: Role[] = [
  {
    id: 1,
    code: "VT0001",
    name: "Quản trị viên",
    permissionIds: allPerms(),
  },
  {
    id: 2,
    code: "VT0002",
    name: "Quản lý hội viên",
    permissionIds: groupPerms([1, 12]),
  },
  {
    id: 3,
    code: "VT0003",
    name: "Quản lý câu lạc bộ",
    permissionIds: groupPerms([2]),
  },
  {
    id: 4,
    code: "VT0004",
    name: "Quản lý ban chấp hành",
    permissionIds: groupPerms([3]),
  },
  {
    id: 5,
    code: "VT0005",
    name: "Quản lý khách hàng doanh nghiệp",
    permissionIds: groupPerms([4]),
  },
  {
    id: 6,
    code: "VT0006",
    name: "Quản lý khách hàng cá nhân",
    permissionIds: groupPerms([5]),
  },
  {
    id: 7,
    code: "VT0007",
    name: "Nhân viên tiếp nhận hồ sơ",
    permissionIds: groupPerms([1, 4, 5]),
  },
  {
    id: 8,
    code: "VT0008",
    name: "Nhân viên tra cứu",
    permissionIds: viewPerms([1, 2, 3, 4, 5, 6]),
  },
];
