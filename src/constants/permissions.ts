import type { PermissionGroup } from "../types/typesRole";

// Danh mục tất cả nhóm chức năng và quyền trong hệ thống.
export const systemPermissionGroups: PermissionGroup[] = [
  // 1. Trang chu
  {
    id: 1,
    name: "Chức năng trang chủ",
    permissions: [
      { id: "1.1", title: "Xem danh sách" },
      { id: "1.2", title: "Tải tập tin" },
      { id: "1.3", title: "Xóa hồ sơ" },
      { id: "1.4", title: "Cập nhật hồ sơ" },
      { id: "1.5", title: "Thêm hồ sơ" },
    ],
  },

  // 2. Cau lac bo
  {
    id: 2,
    name: "Chức năng câu lạc bộ",
    permissions: [
      { id: "2.1", title: "Xem danh sách" },
      { id: "2.2", title: "Xóa câu lạc bộ" },
      { id: "2.3", title: "Cập nhật câu lạc bộ" },
      { id: "2.4", title: "Quản lý thành viên" },
      { id: "2.5", title: "Thêm câu lạc bộ" },
    ],
  },

  // 3. Ban chap hanh
  {
    id: 3,
    name: "Chức năng ban chấp hành",
    permissions: [
      { id: "3.1", title: "Xem danh sách" },
      { id: "3.2", title: "Xóa câu BCH" },
      { id: "3.3", title: "Cập nhật BCH" },
      { id: "3.4", title: "Thêm BCH" },
    ],
  },

  // 4. Khach hang doanh nghiep
  {
    id: 4,
    name: "Chức năng khách hàng doanh nghiệp",
    permissions: [
      { id: "4.1", title: "Xem danh sách" },
      { id: "4.2", title: "Xóa KH" },
      { id: "4.3", title: "Cập nhật KH" },
      { id: "4.4", title: "Thêm KHDN" },
    ],
  },

  // 5. Khach hang ca nhan
  {
    id: 5,
    name: "Chức năng khách hàng cá nhân",
    permissions: [
      { id: "5.1", title: "Xem danh sách" },
      { id: "5.2", title: "Xóa KH" },
      { id: "5.3", title: "Cập nhật KH" },
      { id: "5.4", title: "Thêm KHCN" },
    ],
  },

  // 6. Doi tac
  {
    id: 6,
    name: "Chức năng đối tác",
    permissions: [
      { id: "6.1", title: "Xem danh sách" },
      { id: "6.2", title: "Xóa đối tác" },
      { id: "6.3", title: "Cập nhật đối tác" },
      { id: "6.4", title: "Thêm đối tác" },
    ],
  },

  // 7. Hoat dong
  {
    id: 7,
    name: "Chức năng hoạt động",
    permissions: [
      { id: "7.1", title: "Xem danh sách" },
      { id: "7.2", title: "Xóa hoạt động" },
      { id: "7.3", title: "Cập nhật hoạt động" },
      { id: "7.4", title: "Thêm hoạt động" },
    ],
  },

  // 8. Hoi phi
  {
    id: 8,
    name: "Chức năng hội phí",
    permissions: [
      { id: "8.1", title: "Xem danh sách" },
      { id: "8.2", title: "Thêm hội phí" },
    ],
  },

  // 9. Tai tro
  {
    id: 9,
    name: "Chức năng tài trợ",
    permissions: [
      { id: "9.1", title: "Xem danh sách" },
      { id: "9.2", title: "Xóa tài trợ" },
      { id: "9.3", title: "Thêm tài trợ" },
    ],
  },

  // 10. Thong bao
  {
    id: 10,
    name: "Chức năng thông báo",
    permissions: [
      { id: "10.1", title: "Xem danh sách" },
      { id: "10.2", title: "Xóa thông báo" },
      { id: "10.3", title: "Cập nhật thông báo" },
      { id: "10.4", title: "Thêm thông báo" },
    ],
  },

  // 11. Lich
  {
    id: 11,
    name: "Chức năng lịch",
    permissions: [
      { id: "11.1", title: "Xem danh sách" },
      { id: "11.2", title: "Hủy lịch" },
      { id: "11.3", title: "Cập nhật lịch" },
      { id: "11.4", title: "Thêm lịch" },
    ],
  },

  // 12. Hang thanh vien
  {
    id: 12,
    name: "Chức năng cài đặt - Hạng thành viên",
    permissions: [
      { id: "12.1", title: "Xem danh sách hạng thành viên" },
      { id: "12.2", title: "Cập nhật hạng thành viên" },
    ],
  },

  // 13. Quan ly vai tro
  {
    id: 13,
    name: "Chức năng cài đặt - Quản lý vai trò",
    permissions: [
      { id: "13.1", title: "Xem danh sách vai trò" },
      { id: "13.2", title: "Xóa vai trò" },
      { id: "13.3", title: "Cập nhật vai trò" },
      { id: "13.4", title: "Thêm vai trò" },
    ],
  },

  // 14. Tai khoan quan tri
  {
    id: 14,
    name: "Chức năng cài đặt - Tài khoản quản trị",
    permissions: [
      { id: "14.1", title: "Xem danh sách tài khoản quản trị" },
      { id: "14.2", title: "Xóa tài khoản" },
      { id: "14.3", title: "Cập nhật tài khoản" },
      { id: "14.4", title: "Thêm tài khoản" },
    ],
  },

  // 15. Nganh
  {
    id: 15,
    name: "Chức năng cài đặt - Danh mục ngành",
    permissions: [
      { id: "15.1", title: "Xem danh sách ngành" },
      { id: "15.2", title: "Xóa ngành" },
      { id: "15.3", title: "Cập nhật ngành" },
      { id: "15.4", title: "Thêm ngành" },
    ],
  },

  // 16. Linh vuc
  {
    id: 16,
    name: "Chức năng cài đặt - Danh mục lĩnh vực",
    permissions: [
      { id: "16.1", title: "Xem danh sách lĩnh vực" },
      { id: "16.2", title: "Xóa lĩnh vực" },
      { id: "16.3", title: "Cập nhật lĩnh vực" },
      { id: "16.4", title: "Thêm lĩnh vực" },
    ],
  },

  // 17. Thi truong
  {
    id: 17,
    name: "Chức năng cài đặt - Danh mục thị trường",
    permissions: [
      { id: "17.1", title: "Xem danh sách thị trường" },
      { id: "17.2", title: "Xóa thị trường" },
      { id: "17.3", title: "Cập nhật thị trường" },
      { id: "17.4", title: "Thêm thị trường" },
    ],
  },

  // 18. Khach hang muc tieu
  {
    id: 18,
    name: "Chức năng cài đặt - Danh mục khách hàng mục tiêu",
    permissions: [
      { id: "18.1", title: "Xem danh sách khách hàng mục tiêu" },
      { id: "18.2", title: "Xóa KHMT" },
      { id: "18.3", title: "Cập nhật KHMT" },
      { id: "18.4", title: "Thêm KHMT" },
    ],
  },

  // 19. Chung chi
  {
    id: 19,
    name: "Chức năng cài đặt - Danh mục chứng chỉ",
    permissions: [
      { id: "19.1", title: "Xem danh sách chứng chỉ" },
      { id: "19.2", title: "Xóa chứng chỉ" },
      { id: "19.3", title: "Cập nhật chứng chỉ" },
      { id: "19.4", title: "Thêm chứng chỉ" },
    ],
  },

  // 20. To chuc
  {
    id: 20,
    name: "Chức năng cài đặt - Danh mục tổ chức",
    permissions: [
      { id: "20.1", title: "Xem danh sách tổ chức" },
      { id: "20.2", title: "Xóa tổ chức" },
      { id: "20.3", title: "Cập nhật tổ chức" },
      { id: "20.4", title: "Thêm tổ chức" },
    ],
  },

  // 21. Doanh nghiep
  {
    id: 21,
    name: "Chức năng cài đặt - Danh mục doanh nghiệp",
    permissions: [
      { id: "21.1", title: "Xem danh sách doanh nghiệp" },
      { id: "21.2", title: "Xóa doanh nghiệp" },
      { id: "21.3", title: "Cập nhật doanh nghiệp" },
      { id: "21.4", title: "Thêm doanh nghiệp" },
    ],
  },

  // 22. Lien he
  {
    id: 22,
    name: "Chức năng cài đặt - Liên hệ",
    permissions: [
      { id: "22.1", title: "Xem thông tin liên hệ" },
      { id: "22.2", title: "Cập nhật thông tin liên hệ" },
    ],
  },
];

// Lấy toàn bộ ID quyền trong hệ thống.
export const allPerms = (): string[] =>
  systemPermissionGroups.flatMap((group) => group.permissions.map((p) => p.id));

// Lấy danh sách ID quyền theo nhóm chức năng.
export const groupPerms = (groupIds: number[]): string[] =>
  systemPermissionGroups
    .filter((group) => groupIds.includes(group.id))
    .flatMap((group) => group.permissions.map((p) => p.id));

// Lấy danh sách ID quyền xem theo nhóm chức năng.
export const viewPerms = (groupIds: number[]): string[] =>
  systemPermissionGroups
    .filter((group) => groupIds.includes(group.id))
    .flatMap((group) =>
      group.permissions
        .filter((p) => p.title.startsWith("Xem"))
        .map((p) => p.id),
    );

