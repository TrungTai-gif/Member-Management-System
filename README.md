# Member Management System (HCA - Alta)

Hệ thống web quản trị nội bộ cho **Hội Tin học TP.HCM (HCA - Alta)**, hỗ trợ quản lý hội viên, đối tác, câu lạc bộ, sự kiện, lịch họp, hội phí, tài trợ, thông báo và phân quyền người dùng.

---

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, React Router 7, CSS Modules
- **API & Mock:** OpenAPI TypeScript Codegen, Mock Service Worker (MSW)
- **Kiểm thử & CI:** Jest, React Testing Library, ESLint, GitHub Actions

---

## Các phân hệ chính

- **Khách hàng & Đối tác:** Ban chấp hành, Doanh nghiệp, Cá nhân, Đối tác
- **Hoạt động & Cộng đồng:** Câu lạc bộ, Hoạt động/Sự kiện, Lịch họp & Sự kiện, Thông báo, Kho tài liệu
- **Tài chính:** Hội phí, Tài trợ
- **Hệ thống & Phân quyền:** Quản lý vai trò, Tài khoản quản trị, Hạng thành viên, Danh mục hệ thống, Thông tin liên hệ

---

## Chạy dự án ở local

Yêu cầu **Node.js >= 18** (khuyến nghị **Node 20**).

```bash
git clone https://github.com/TrungTai-gif/Member-Management-System.git
cd member-management
npm install
cp .env.example .env.local
npm start
```

Mở trình duyệt tại `http://localhost:3000`.

### Bật / tắt Mock Data (MSW)
Chỉnh trong `.env.local`:
- `REACT_APP_ENABLE_MSW=true`: dùng dữ liệu mẫu (không cần Backend).
- `REACT_APP_ENABLE_MSW=false`: gọi trực tiếp Backend qua proxy mặc định `https://alta-api.local:5094` trong `package.json`.

Có thể bật/tắt riêng từng phân hệ trong `.env.local` (xem `.env.example`).

### Tài khoản đăng nhập mẫu

**Khi gọi Backend (DB thật):**

| Email | Mật khẩu | Vai trò |
| :--- | :--- | :--- |
| `admin@hca.com.vn` | `admin123!` | Toàn quyền |
| `quantri@hca.com.vn` | `admin123!` | Toàn quyền |
| `vophuongnghi@gmail.com` | `abc123!` | Chỉ xem |

**Khi bật Mock (MSW):**

| Email | Mật khẩu | Vai trò |
| :--- | :--- | :--- |
| `cuongnv.tg@ut.edu.vn` | `abc123!` | Toàn quyền |
| `admin.hca@alta.com.vn` | `Password123!` | Toàn quyền |
| `ketoan.hca@alta.com.vn` | `Password123!` | Tài chính & Hội phí |

---

## Các lệnh thường dùng

| Lệnh | Mục đích |
| :--- | :--- |
| `npm start` | Chạy môi trường dev tại `:3000` |
| `npm test` | Chạy test ở chế độ watch |
| `npm run test:ci` | Chạy toàn bộ unit test & integration test một lần (123 suites / 4,743 tests) |
| `npm run type-check` | Kiểm tra lỗi TypeScript |
| `npm run lint` | Kiểm tra ESLint |
| `npm run build` | Đóng gói bản production ra thư mục `build/` |
| `npm run serve:build` | Chạy thử bản `build/` ở local kèm proxy `/api/*` tới Backend |
| `npm run codegen` | Cập nhật client API từ `swagger.json` |

Trước khi tạo PR, chạy nhanh để đảm bảo qua CI (GitHub Actions chạy `CI=true`):

```bash
npm run type-check && npm run lint && npm run test:ci && npm run build
```
