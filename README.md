# Member Management System (HCA - Alta)

> Cổng quản trị tập trung (Admin Portal) phục vụ quản lý Hội viên, Doanh nghiệp, Đối tác, Ban chấp hành, Câu lạc bộ, Hội phí, Tài trợ, Hoạt động, Lịch họp, Thông báo và Phân quyền RBAC/PBAC cho **Hội Tin học TP.HCM (HCA - Alta)**.

![React](https://img.shields.io/badge/React-19.3.0-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-4.9.5-3178C6?logo=typescript&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.18.4-CA4245?logo=reactrouter&logoColor=white)
![MSW](https://img.shields.io/badge/MSW-2.3.5-FF6A33?logo=mockserviceworker&logoColor=white)
![Jest](https://img.shields.io/badge/Test_Suites-94_passed_(4%2C088_tests)-2EA44F?logo=jest&logoColor=white)
![ESLint](https://img.shields.io/badge/Lint-0_errors_%7C_0_warnings-4B32C3?logo=eslint&logoColor=white)

---

## Mục lục

- [1. Tổng quan & Phân hệ Nghiệp vụ](#1-tổng-quan--phân-hệ-nghiệp-vụ)
- [2. Công nghệ & Kiến trúc Hệ thống](#2-công-nghệ--kiến-trúc-hệ-thống)
- [3. Cấu trúc Thư mục](#3-cấu-trúc-thư-mục)
- [4. Cài đặt & Khởi chạy Cục bộ](#4-cài-đặt--khởi-chạy-cục-bộ)
- [5. Cấu hình Môi trường & Mock Service Worker (MSW)](#5-cấu-hình-môi-trường--mock-service-worker-msw)
- [6. Tài khoản Kiểm thử mẫu (MSW)](#6-tài-khoản-kiểm-thử-mẫu-msw)
- [7. Lệnh làm việc chuẩn (`package.json`)](#7-lệnh-làm-việc-chuẩn-packagejson)
- [8. Kiểm thử & Quy chuẩn CI/CD](#8-kiểm-thử--quy-chuẩn-cicd)
- [9. Hướng dẫn Build & Triển khai Production](#9-hướng-dẫn-build--triển-khai-production)
- [10. Tài liệu Kỹ thuật & Quy ước Cộng tác](#10-tài-liệu-kỹ-thuật--quy-ước-cộng-tác)

---

## 1. Tổng quan & Phân hệ Nghiệp vụ

Hệ thống phân tách quyền truy cập chi tiết tới từng route và nút thao tác theo mô hình **PBAC** (Permission-Based Access Control) định nghĩa tập trung tại [`src/constants/permissions.ts`](src/constants/permissions.ts):

| Phân hệ | Đường dẫn chính | Nhóm quyền | Tệp định tuyến |
| :--- | :--- | :---: | :--- |
| **Trang chủ & Kho tài liệu** | `/` | `1.x` | [`homeRoutes.tsx`](src/routers/homeRoutes.tsx) |
| **Câu lạc bộ & Thành viên CLB** | `/clubs`, `/clubs/:clubId/members/:kind` | `2.x` (`2.1`, `2.2`, `2.4`, `2.5`) | [`clubRoutes.tsx`](src/routers/clubRoutes.tsx) |
| **Ban chấp hành** | `/customers`, `/customers/committee-members/*` | `3.x` | [`customerPartnerRoutes.tsx`](src/routers/customerPartnerRoutes.tsx) |
| **Khách hàng Doanh nghiệp** | `/customers/enterprise/*` | `4.x` | [`customerPartnerRoutes.tsx`](src/routers/customerPartnerRoutes.tsx) |
| **Khách hàng Cá nhân** | `/customers/individual/*` | `5.x` | [`customerPartnerRoutes.tsx`](src/routers/customerPartnerRoutes.tsx) |
| **Đối tác** | `/customers/partners/*` | `6.x` | [`customerPartnerRoutes.tsx`](src/routers/customerPartnerRoutes.tsx) |
| **Hoạt động (Events)** | `/activities/*` | `7.x` | [`activityRoutes.tsx`](src/routers/activityRoutes.tsx) |
| **Hội phí** | `/membership-fees` | `8.x` | [`membershipFeeRoutes.tsx`](src/routers/membershipFeeRoutes.tsx) |
| **Tài trợ** | `/sponsors` | `9.x` | [`sponsorRoutes.tsx`](src/routers/sponsorRoutes.tsx) |
| **Thông báo** | `/notifications/*` | `10.x` | [`notificationRoutes.tsx`](src/routers/notificationRoutes.tsx) |
| **Lịch họp & Lịch sự kiện** | `/calendar/*` | `11.x` | [`calendarRoutes.tsx`](src/routers/calendarRoutes.tsx) |
| **Cài đặt — Hạng thành viên** | `/settings/membership-levels/*` | `12.x` | [`levelRoutes.tsx`](src/routers/levelRoutes.tsx) |
| **Cài đặt — Quản lý Vai trò** | `/settings/users`, `/settings/users/roles/*` | `13.x` | [`userRoutes.tsx`](src/routers/userRoutes.tsx) |
| **Cài đặt — Tài khoản Quản trị** | `/settings/users/accounts/*` | `14.x` | [`userRoutes.tsx`](src/routers/userRoutes.tsx) |
| **Cài đặt — Danh mục Hệ thống** | `/settings/categories/*` (Ngành, Lĩnh vực, Thị trường, KHMT, Chứng chỉ) | `15.x` – `19.x` | [`categoryRoutes.tsx`](src/routers/categoryRoutes.tsx) |
| **Cài đặt — Thông tin Liên hệ** | `/settings/contact`, `/settings/contact/edit` | `22.x` | [`contactRoutes.tsx`](src/routers/contactRoutes.tsx) |

---

## 2. Công nghệ & Kiến trúc Hệ thống

### Ngăn xếp công nghệ chính
- **Core:** React `19.3.0`, TypeScript `4.9.5`, Create React App (`react-scripts 5.0.1`)
- **Routing & Guards:** React Router DOM `7.18.4`, `<ProtectedRoute />`, `<Can />`, `usePermission()`
- **API & Codegen:** `openapi-typescript-codegen` (`0.31.0`) sinh từ `swagger.json` kết hợp tầng Adapter/Mapper
- **Mocking:** Mock Service Worker (`msw 2.3.5`) dùng chung một bộ handlers cho cả trình duyệt Dev và Jest CI
- **Styling:** CSS Modules (`*.module.css`) + hệ thống Design Tokens & Responsive scale (`--s`) tại [`src/styles/variables.css`](src/styles/variables.css)
- **Tiện ích nổi bật:** Cache danh mục dùng chung ([`categoryCache.ts`](src/services/categoryCache.ts)), lọc HTML chống XSS ([`sanitizeHtml.ts`](src/utils/sanitizeHtml.ts)), đồng bộ bộ lọc qua URL ([`useTableParams.ts`](src/hooks/useTableParams.ts))

### Luồng dữ liệu chuẩn

```mermaid
flowchart LR
    UI["Pages & Features"] --> Hooks["Custom Hooks / AuthContext"]
    Hooks --> Services["Service Adapters (src/services/api*.ts)"]
    Services --> Mappers["Mappers & Validators (src/utils/)"]
    Services --> Codegen["OpenAPI Generated Client (src/services/generated/)"]
    Codegen --> Network{"MSW / Network"}
    Network -->|"Mock ON"| MSW["MSW Handlers (src/mocks/)"]
    Network -->|"Mock OFF"| BE["Backend API (.NET WebAPI)"]
```

---

## 3. Cấu trúc Thư mục

```text
member-management/
├── .github/workflows/       # Pipeline CI (type-check, lint, test, build) & đồng bộ PR Jira
├── docs/                    # Tài liệu thư viện Component & quy chuẩn định dạng (.docx)
├── public/                  # Static assets & service worker của MSW (mockServiceWorker.js)
├── scripts/
│   └── generate-api.js      # Script tải swagger.json & chạy openapi-typescript-codegen
├── src/
│   ├── components/          # 21 cụm UI Primitives & Guard dùng chung (Table, Input, Can, ProtectedRoute...)
│   ├── constants/           # Định nghĩa danh mục quyền (permissions.ts), hằng số & options
│   ├── context/             # AuthContext quản lý phiên đăng nhập & phân quyền người dùng
│   ├── features/            # 9 cụm giao diện nghiệp vụ chuyên biệt (Calendar, Notification, FileArchive...)
│   ├── hooks/               # Custom hooks (usePermission, useTableParams, useCategoryOptions...)
│   ├── layouts/             # Khung layout ứng dụng (MainScreen, LoginScreen)
│   ├── mocks/               # MSW browser/server setup, 18 handler modules, 16 bộ dữ liệu mẫu & mockConfig.ts
│   ├── pages/               # 16 phân hệ màn hình chính
│   ├── routers/             # 13 tệp định tuyến phân tách theo từng phân hệ
│   ├── services/            # 23 service adapters, categoryCache.ts, apiHelper.ts & generated/
│   ├── styles/              # Design tokens (variables.css), common.css, reset.css
│   └── utils/               # Validate, Mapper, CSV import/export, sanitizeHtml, toast pub-sub
├── swagger.json             # OpenAPI schema tham chiếu từ Backend
└── package.json
```

---

## 4. Cài đặt & Khởi chạy Cục bộ

### Yêu cầu môi trường
- **Node.js:** `>= 18` (khuyến nghị **Node `20.x`** hoặc **`22.x`** để đồng bộ với CI)
- **npm:** đi kèm Node.js

### Các bước cài đặt
```bash
# 1. Clone dự án và di chuyển vào thư mục gốc
git clone https://github.com/TrungTai-gif/Member-Management-System.git
cd member-management

# 2. Cài đặt thư viện
npm install

# 3. Tạo file cấu hình cục bộ từ mẫu
cp .env.example .env.local

# 4. Khởi chạy môi trường phát triển tại http://localhost:3000
npm start
```

> **Lưu ý khi gọi Backend HTTPS local (`https://alta-api.local:5094`):**
> - Mặc định `package.json` cấu hình `"proxy": "https://alta-api.local:5094"` để chuyển tiếp mọi request `/api/*` khi chạy `npm start` mà không vướng CORS.
> - Nếu dùng chứng chỉ tự ký ở local và trình duyệt chặn kết nối, hãy mở trực tiếp địa chỉ Swagger của Backend trên tab mới và xác nhận tin cậy chứng chỉ trước khi đăng nhập lại từ `localhost:3000`.
> - Để đổi cổng chạy dev (mặc định `3000`), thêm `PORT=3001` vào `.env.local` hoặc chạy `$env:PORT=3001; npm start` (PowerShell).

---

## 5. Cấu hình Môi trường & Mock Service Worker (MSW)

Dự án hỗ trợ bật/tắt dữ liệu giả lập **độc lập cho từng phân hệ** thông qua [`src/mocks/mockConfig.ts`](src/mocks/mockConfig.ts), giúp đội FE/QA có thể kết nối API thật từng phần trong khi các phân hệ khác vẫn dùng MSW.

### Các biến môi trường trong `.env.local`
```env
# Bật/tắt MSW tổng thể ở môi trường development
REACT_APP_ENABLE_MSW=true

# Bật/tắt MSW theo từng phân hệ (true = dùng MSW, false = gọi trực tiếp Backend)
REACT_APP_MOCK_ENTERPRISE=true
REACT_APP_MOCK_INDIVIDUAL=true
REACT_APP_MOCK_PARTNER=true
REACT_APP_MOCK_COMMITTEE=true
REACT_APP_MOCK_ROLE=true
REACT_APP_MOCK_ADMIN_ACCOUNT=true
REACT_APP_MOCK_AUTH=true
REACT_APP_MOCK_ACTIVITY=true
REACT_APP_MOCK_MEETING=true
REACT_APP_MOCK_SEARCH=true
REACT_APP_MOCK_MEMBER_FEE=true
REACT_APP_MOCK_MEMBERSHIP_LEVEL=true
REACT_APP_MOCK_PAYMENT=true
REACT_APP_MOCK_SPONSOR=true
REACT_APP_MOCK_CATEGORY=true
REACT_APP_MOCK_CLUB=true
REACT_APP_MOCK_NOTIFICATION=true
REACT_APP_MOCK_DOCUMENT=true
REACT_APP_MOCK_CONTACT=true

# Tùy chọn (chỉ dùng trong development khi cần bỏ qua kiểm tra RBAC tạm thời)
# REACT_APP_BYPASS_PERMISSION=false
```

### Mẹo chuyển nhanh Mock ↔ API thật không cần khởi động lại server
Mở **DevTools Console** trên trình duyệt và ghi đè theo tên key trong `mockConfig.ts`:
```js
// Tắt mock riêng phân hệ Câu lạc bộ để gọi API Backend thật
localStorage.setItem("mock_club", "false");
location.reload();

// Quay lại dùng cấu hình mặc định trong .env.local
localStorage.removeItem("mock_club");
```

---

## 6. Tài khoản Kiểm thử mẫu (MSW)

Khi bật giả lập xác thực (`REACT_APP_ENABLE_MSW=true` và `REACT_APP_MOCK_AUTH=true`), có thể dùng các tài khoản mẫu trong [`src/mocks/data/adminAccount.mock.ts`](src/mocks/data/adminAccount.mock.ts):

| Email / Tên đăng nhập | Mật khẩu | Họ tên | Vai trò (`roleId`) | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| `cuongnv.tg@ut.edu.vn` | `abc123!` | Nguyễn Viết Cường | Full Access (`3`) | Hoạt động |
| `vophuongnghi@gmail.com` | `abc123!` | Võ Phương Nghi | Full Access (`3`) | Hoạt động |
| `admin.hca@alta.com.vn` | `Password123!` | Trần Văn Quản Trị | Full Access (`3`) | Hoạt động |
| `ketoan.hca@alta.com.vn` | `Password123!` | Lê Thị Thu Thảo | Quản lý Tài chính & Hội phí (`5`) | Hoạt động |

---

## 7. Lệnh làm việc chuẩn (`package.json`)

| Lệnh | Mô tả | Thời điểm sử dụng |
| :--- | :--- | :--- |
| `npm start` | Khởi chạy dev server với hot-reload và CRA proxy tại `:3000` | Khi phát triển tính năng |
| `npm run type-check` | Kiểm tra toàn bộ lỗi kiểu TypeScript (`tsc --noEmit`) | Trước khi commit / tạo PR |
| `npm run lint` | Kiểm tra quy chuẩn ESLint trên `src/**/*.{ts,tsx}` | Trước khi commit / tạo PR |
| `npm run lint:fix` | Tự động sửa các lỗi ESLint có thể fix tự động | Khi dọn code |
| `npm test` | Chạy Jest ở chế độ tương tác (watch mode) | Khi viết unit/integration test |
| `npm run test:ci` | Chạy toàn bộ test suite một lần (chế độ CI) | Trước khi commit / tạo PR |
| `npm run build` | Đóng gói bản Production tối ưu ra thư mục `build/` | Trước khi release / deploy |
| `npm run codegen` | Tải `swagger.json` mới nhất (hoặc đọc file local) và sinh lại `src/services/generated/` | Khi Backend cập nhật API |

> Khi Backend đổi URL Swagger, truyền biến môi trường `SWAGGER_URL` trước khi chạy `npm run codegen`. **Không chỉnh sửa thủ công** các file bên trong `src/services/generated/`.

---

## 8. Kiểm thử & Quy chuẩn CI/CD

### Bộ kiểm chuẩn bắt buộc trước khi tạo Pull Request
```bash
npm run type-check && npm run lint && npm run test:ci && npm run build
```

### Hệ thống kiểm thử tự động & GitHub Actions
- **Độ phủ hiện tại:** **94 test suites / 4,088 tests** (bao gồm Unit Test cho `utils`, `validate`, `mapper`, `services`, `hooks`, `components` và Integration Test kết hợp MSW + `createMemoryRouter` + `AuthProvider`).
- **CI Workflow ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):** Tự động chạy trên Node.js 20 cho mọi `push` và `pull_request` vào `develop` / `main` theo đủ 4 bước (`type-check` → `lint` → `test:ci` → `build`).
- **Jira PR Automation ([`.github/workflows/jira-pr-reopened.yml`](.github/workflows/jira-pr-reopened.yml)):** Tự động nhận diện mã `MBA-[0-9]+` từ tên nhánh hoặc tiêu đề PR để đồng bộ trạng thái issue sang *In Review*.

---

## 9. Hướng dẫn Build & Triển khai Production

Khi đóng gói bằng `npm run build`:
- Môi trường Production **tự động tắt MSW** (`process.env.NODE_ENV !== "development"`).
- Cấu hình `"proxy"` trong `package.json` chỉ hoạt động với `npm start`, **không** tự chạy trên các static server đơn thuần như `npx serve -s build`.
- **Khuyến nghị triển khai chuẩn (Nginx / Reverse Proxy cùng Origin):**
  - Phục vụ thư mục `build/` tại `/` với fallback SPA (`try_files $uri $uri/ /index.html;`).
  - Định tuyến mọi đường dẫn `/api/` sang cụm Backend `.NET` và **không** chèn trùng header `Access-Control-Allow-Origin` nếu Backend đã cấu hình CORS.
  - Khi chạy chung origin (qua Nginx hoặc Reverse Proxy), giữ `OpenAPI.BASE = ""` để triệt tiêu lỗi CORS và hỗ trợ đầy đủ `HttpOnly` / `Secure` Cookie.
- Nếu host tĩnh hoàn toàn tách biệt domain API (không có Reverse Proxy chung), cấu hình `REACT_APP_API_URL` trước khi build và đảm bảo phía Backend/Gateway trả về duy nhất một `Access-Control-Allow-Origin` khớp domain Frontend kèm `Access-Control-Allow-Credentials: true`.

---

## 10. Tài liệu Kỹ thuật & Quy ước Cộng tác

- **Tài liệu đính kèm trong repo:**
  - [`docs/TaiLieu_ThuVien_Component.docx`](docs/TaiLieu_ThuVien_Component.docx) — Danh mục & Props chuẩn của các UI Components dùng chung.
  - [`docs/QuyChuan_Format_TaiLieu.docx`](docs/QuyChuan_Format_TaiLieu.docx) — Quy chuẩn trình bày tài liệu dự án.
- **Quy ước đặt tên nhánh & PR:** Tạo nhánh từ `develop` có chứa mã Jira (ví dụ `feature/MBA-123-mo-ta` hoặc `fix/MBA-123-mo-ta`).
- **Cổng tri thức Confluence:** Không gian tài liệu nội bộ *Member Management System* (Space `SD`) lưu trữ đầy đủ ma trận phân quyền, trạng thái hợp đồng API (FE ↔ BE), 8 PRD phân hệ và 14 quyết định kiến trúc (`ADR-001` – `ADR-014`).
