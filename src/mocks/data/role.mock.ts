import { allPerms } from "../../constants/permissions";

export type RoleBackendDto = {
  id: number;
  code: string;
  name: string;
  permisions: string[];
};

export const initialRoles: RoleBackendDto[] = [
  {
    id: 1,
    code: "VT0001",
    name: "Read only Account",
    permisions: ["1.1", "2.1", "3.1"],
  },
  {
    id: 2,
    code: "VT0002",
    name: "Read and download file",
    permisions: ["1.1", "1.2", "2.1", "3.1", "4.1", "5.1"],
  },
  {
    id: 3,
    code: "VT0003",
    name: "Full Access",
    permisions: allPerms(),
  },
  {
    id: 4,
    code: "VT0004",
    name: "Quản lý Hội viên",
    permisions: [
      "3.1",
      "3.2",
      "3.3",
      "3.4",
      "4.1",
      "4.2",
      "4.3",
      "4.4",
      "5.1",
      "5.2",
      "5.3",
      "5.4",
      "6.1",
      "6.2",
      "6.3",
      "6.4",
    ],
  },
  {
    id: 5,
    code: "VT0005",
    name: "Quản lý Tài chính & Hội phí",
    permisions: ["8.1", "8.2", "8.3", "8.4", "9.1", "9.2", "9.3", "9.4"],
  },
];
