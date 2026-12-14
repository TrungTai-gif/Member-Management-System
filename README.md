# Member Management System (HCA - Alta)

Hệ thống web quản trị nội bộ cho **Hội Tin học TP.HCM (HCA - Alta)**, hỗ trợ quản lý hội viên, đối tác, câu lạc bộ, hoạt động/sự kiện (kèm điểm danh QR), lịch họp, hội phí, tài trợ, thông báo và phân quyền người dùng (PBAC) với giao diện responsive đầy đủ trên **Desktop**, **Tablet** và **Mobile**.

---

## Công nghệ & Kiến trúc

- **Frontend:** React 19, TypeScript, React Router 7 (`createBrowserRouter`), CSS Modules & Design Tokens (`--s`), hỗ trợ chuyển đổi 2 theme (**Cam mặc định** & **Đỏ HCA** `data-theme="hca"` qua `ThemeContext`), bộ UI Component tự xây dựng (`Table`, `Filter`, `Search`, `DateRangePicker`, `Pagination`, `Select`, `ConfirmModal`, `Modal/BottomSheet`).
- **QR Điểm danh:** `html5-qrcode` (quét camera trực tiếp) và `qrcode` (hiển thị QR), hỗ trợ song song quét camera và máy quét USB/bàn phím (tự động nhận diện và gửi ở `0ms` với chuẩn mã `32` ký tự `HCA`, hiển thị kết quả inline ngay trong một modal để quét liên tục).
- **API & Xác thực:** OpenAPI TypeScript Codegen (`swagger.json` → `src/services/generated`), Adapter/Mapper chuẩn hóa DTO ↔ Form State, xác thực qua HttpOnly Cookie (`credentials: "include"`).
- **Mock & Phát triển độc lập:** Mock Service Worker (**MSW v2**) hỗ trợ bật/tắt riêng từng phân hệ qua `.env.local` hoặc `localStorage`.
- **Kiểm thử & CI/CD:** Jest, React Testing Library, Playwright (E2E Desktop & Mobile), ESLint, TypeScript (`tsc --noEmit`), GitHub Actions, Vercel.

---

## Các phân hệ chính

- **Xác thực & Trang chủ:** Đăng nhập, Quên mật khẩu, Trang chủ (`/`), Hồ sơ cá nhân (`/profile`), trang phân quyền/lỗi (`403`, `404`).
- **Khách hàng & Đối tác:** Ban chấp hành, Khách hàng doanh nghiệp, Khách hàng cá nhân, Đối tác (doanh nghiệp & cá nhân), Lịch sử tài trợ & Lịch sử đóng hội phí theo từng hội viên, xuất CSV.
- **Hoạt động & Cộng đồng:**
  - **Câu lạc bộ:** Danh sách CLB, thành viên tham gia & quản lý liên kết thành viên.
  - **Hoạt động:** Quản lý hoạt động (bắt buộc địa điểm, khóa đối tượng/khách mời đã có khi chỉnh sửa, cảnh báo gửi thông báo hủy khi xóa hoạt động chưa diễn ra), danh sách khách tham gia (giữ `Chưa xác nhận` và chỉ đếm `declinedCount` khi chưa kết thúc), điểm danh QR liên tục bằng camera hoặc máy quét USB, Kho tài liệu đính kèm (`FileArchive`).
  - **Lịch:** Quản lý Lịch họp & Lịch sự kiện, chọn/lọc người tham dự.
  - **Thông báo:** Soạn và gửi thông báo theo nhóm thành viên/bộ lọc, tìm kiếm người nhận trực tiếp.
- **Tài chính:**
  - **Quản lý hội phí:** Theo dõi tình trạng đóng hội phí, ghi nhận đóng phí một/nhiều năm, tra cứu chi tiết theo năm (hiển thị tách bạch `Phải đóng`, `Đã đóng`, `Còn thiếu`), xuất CSV.
  - **Quản lý tài trợ:** Ghi nhận và theo dõi lịch sử tài trợ của các nhóm thành viên, xuất CSV.
- **Cài đặt & Phân quyền (PBAC):**
  - **Danh mục hệ thống (5 tab):** Ngành, Lĩnh vực (kèm nhóm lĩnh vực), Thị trường, Khách hàng mục tiêu, Chứng chỉ.
  - **Quản lý người dùng:** Quản lý vai trò (phân quyền chi tiết theo từng màn hình/thao tác) & Tài khoản quản trị.
  - **Thông tin liên hệ:** Cấu hình thông tin liên hệ của Hội.

---

## Cấu trúc thư mục chính (`src/`)

- `components/`: Các UI component dùng chung (`Table`, `Filter`, `Search`, `ResponsiveToolbar`, `DateRangePicker`, `Pagination`, `Select`, `Input`, `ConfirmModal`, `ProtectedRoute`...).
- `features/`: Các cụm nghiệp vụ theo module (`Activity`, `Calendar`, `Customers`, `DotLabel`, `FileArchive`, `MembershipFee`, `Modal`, `Notification`, `ProfileForm`, `Sponsor`).
- `pages/` & `routers/`: Các trang màn hình và định tuyến phân quyền theo từng phân hệ.
- `services/`: Client API tự sinh từ OpenAPI (`services/generated`) và các tầng adapter gọi API + xử lý `AbortSignal`.
- `hooks/` & `context/`: Custom hooks (`useTableParams`, `usePermission`, `useCategoryOptions`, `useFeeHistory`, `useIsMobile`...) và context (`AuthContext`, `PageSizeContext`, `ThemeContext`).
- `mocks/`: Dữ liệu mẫu (`mocks/data/`) và handlers MSW (`mocks/handlers/`) điều khiển qua `mockConfig.ts`.
- `__tests__/`: Integration tests (`__tests__/integration/`) và E2E tests Playwright (`__tests__/E2E/`, xem hướng dẫn riêng tại `src/__tests__/E2E/README.md`).

---

## Chạy dự án ở local

Yêu cầu **Node.js >= 18** (khuyến nghị **Node 20** như cấu hình CI).

```bash
git clone https://github.com/TrungTai-gif/Member-Management-System.git
cd member-management
npm install
cp .env.example .env.local
npm start
```

Mở trình duyệt tại http://localhost:3000.

### Bật / tắt Mock Data (MSW)

Chỉnh trong `.env.local`:

- `REACT_APP_ENABLE_MSW=true`: dùng dữ liệu mẫu MSW (không cần Backend).
- `REACT_APP_ENABLE_MSW=false`: gọi trực tiếp Backend qua proxy mặc định `https://alta-api.local:5094` trong `package.json` (hoặc cấu hình `REACT_APP_API_URL` khi deploy).

Có thể bật/tắt MSW riêng cho từng phân hệ bằng các biến `REACT_APP_MOCK_*` (xem `.env.example`).

### Swagger & Sinh API Client

- **Swagger UI local mặc định:** https://localhost:5094/swagger/index.html (hoặc https://alta-api.local:5094/swagger/index.html).
- **Schema offline trong repo:** `swagger.json` (có thể cập nhật lại client bằng `npm run codegen`; mặc định tải từ `SWAGGER_URL` hoặc `https://localhost:5094/swagger/v1/swagger.json` và fallback về `swagger.json` nếu không kết nối được Backend).

### Tài khoản đăng nhập mẫu

**Khi bật Mock (MSW):**

| Email | Mật khẩu | Vai trò |
| :--- | :--- | :--- |
| `cuongnv.tg@ut.edu.vn` | `abc123!` | Toàn quyền |
| `admin.hca@alta.com.vn` | `Password123!` | Toàn quyền |
| `ketoan.hca@alta.com.vn` | `Password123!` | Tài chính & Hội phí |

*(Khi gọi Backend thật, sử dụng tài khoản được cấp trên môi trường local/staging).*

---

## Các lệnh thường dùng

| Lệnh | Mục đích |
| :--- | :--- |
| `npm start` | Chạy môi trường dev tại http://localhost:3000 |
| `npm run type-check` | Kiểm tra lỗi TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra ESLint (`src/**/*.{ts,tsx}`) |
| `npm run lint:fix` | Tự động sửa lỗi ESLint có thể fix |
| `npm test` | Chạy unit & integration test ở chế độ watch |
| `npm run test:ci` | Chạy toàn bộ unit & integration test một lần (CI mode) |
| `npm run build` | Đóng gói bản production ra thư mục `build/` |
| `npm run serve:build` | Chạy thử bản `build/` ở local kèm reverse proxy `/api/*` tới Backend |
| `npm run codegen` | Tải `swagger.json` (nếu có server) và sinh lại client trong `src/services/generated` |
| `npm run e2e` | Chạy toàn bộ E2E test Playwright (Desktop & Mobile Chrome) |
| `npm run e2e:ui` | Mở giao diện Playwright UI Mode |
| `npm run e2e:headed` | Chạy E2E với cửa sổ trình duyệt hiển thị |

Trước khi tạo PR, chạy kiểm tra đầy đủ theo pipeline CI (`.github/workflows/ci.yml`):

```bash
npm run type-check && npm run lint && npm run test:ci && npm run build
```
