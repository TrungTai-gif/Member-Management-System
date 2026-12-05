# Hướng dẫn chạy & viết kiểm thử E2E (Playwright)

Thư mục này chứa toàn bộ kiểm thử End-to-End (E2E) chạy trên môi trường **Staging** (`https://member-management-staging.vercel.app`).

---

## 1. Cài đặt lần đầu (mất ~2 phút)

```powershell
git checkout develop
git pull
npm ci
npx playwright install chromium
```

Tạo tệp cấu hình cá nhân từ mẫu có sẵn (tệp `.env.e2e` đã được `.gitignore`, **không push lên Git**):

```powershell
copy .env.e2e.example .env.e2e
```

Mở `.env.e2e`, điền tài khoản Admin Staging (lấy trên kênh Slack nhóm) và đặt `E2E_MEMBER_TAG` riêng cho bạn (xem gợi ý trong `.env.e2e.example`).

---

## 2. Chạy kiểm thử

- Mở giao diện trực quan để chạy từng bài test & xem từng bước click:
  ```powershell
  npm run e2e:ui
  ```
- Chạy một tệp test cụ thể (có bật cửa sổ Chrome để quan sát):
  ```powershell
  npx playwright test src/__tests__/E2E/auth/login.spec.ts --headed
  ```
- Chạy toàn bộ bộ test E2E (Desktop + Mobile):
  ```powershell
  npm run e2e
  ```
- Xem lại báo cáo HTML kèm ảnh/trace lỗi:
  ```powershell
  npx playwright show-report
  ```

---

## 3. Phân công 4 thành viên viết test song song và vai trò Lead

| Thành viên (`E2E_MEMBER_TAG`) | Thư mục làm việc | Phân hệ và mã case phụ trách |
| :--- | :--- | :--- |
| `devTruc` | `auth/`, `settings/` | Login, sai mật khẩu, 403, Quên mật khẩu, Profile, Vai trò, Tài khoản quản trị, Cấp bậc hội viên, Liên hệ (`E2E-TRUC-01..12`) |
| `devNgan` | `customers/clubs-partners/`, `categories/` | Câu lạc bộ, thành viên CLB, Ban chấp hành, Đối tác, CSV, 5 danh mục `15–19` (`E2E-NGAN-01..11`) |
| `devHuong` | `customers/members/`, `finance/` | Hội viên Doanh nghiệp, Cá nhân, nhập/xuất CSV, Hội phí, Tài trợ (`E2E-HUONG-01..10`) |
| `devHuy` | `engagement/` | Hoạt động, Khách tham gia, Lịch họp/Sự kiện, Thông báo (`E2E-HUY-01..10`) |
| Lead (`devTai`) | Toàn repo | Setup hạ tầng, review PR sau khi hoàn thành, hồi quy, kiểm thử Mobile (`E2E-LEAD-01..03`), dọn DB Staging, CI |

Cả 4 thành viên triển khai **song song cùng lúc**: mỗi bạn tạo nhánh riêng từ `develop` (ví dụ `e2e/devNgan-clubs`), cài đặt `E2E_MEMBER_TAG` đúng tên của mình trong `.env.e2e` và chỉ thêm file vào thư mục được phân công. Không sửa `playwright.config.ts`, `auth.setup.ts`, `fixtures/testData.ts` khi chưa báo Lead. Sau khi hoàn thành toàn bộ case được giao, mở PR vào `develop` để Lead review.

### Checklist trước khi mở Pull Request

- Chạy xanh liên tiếp 2 lần bằng `npm run e2e` (cả `desktop-chrome` và `mobile-chrome`).
- `npm run type-check` và `npm run lint` đều đạt.
- Dữ liệu tạo mới dùng helper trong `fixtures/testData.ts` và được xóa sau bài test.
- Không dùng `waitForTimeout` cứng, không commit mật khẩu hay token.

---

## 4. Quy tắc bắt buộc để không làm hỏng DB Staging

1. **Sinh dữ liệu bằng helper:** Luôn dùng `e2eName()`, `e2eCode()`, `e2eEmail()` trong `fixtures/testData.ts` (đã tự gắn `E2E_MEMBER_TAG` + timestamp) để tránh lỗi trùng mã/email (`23505`).
2. **Tạo gì — Xóa nấy:** Không sửa hoặc xóa dữ liệu mẫu có sẵn trên Staging. Bài test tạo bản ghi nào phải tự xóa bản ghi đó trong `test.afterEach` (hoặc cuối bài test).
3. **Không dùng `waitForTimeout` cứng:** Dùng `await expect(locator).toBeVisible()` hoặc `page.waitForResponse(...)`.
4. **Bài test trạng thái chưa đăng nhập:** Mặc định mọi bài test đã tự đăng nhập sẵn từ `auth.setup.ts`. Nếu viết test cần chưa đăng nhập (ví dụ check redirect `/login`), thêm dòng này ở đầu file test:
   ```ts
   test.use({ storageState: { cookies: [], origins: [] } });
   ```

---

## 5. Mẫu tệp CRUD tham khảo nhanh

```ts
import { expect, test } from "@playwright/test";
import { e2eName } from "../fixtures/testData";

test.describe("Ví dụ CRUD tự dọn dẹp", () => {
  let createdName = "";

  test.afterEach(async ({ page }) => {
    if (!createdName) return;
    // TODO: điều hướng về danh sách và xóa đúng bản ghi createdName nếu còn tồn tại
  });

  test("tạo mới và kiểm tra hiển thị", async ({ page }) => {
    createdName = e2eName("CLB");
    await page.goto("/clubs/new");
    // Thao tác điền form, bấm Lưu và assert thông báo thành công...
  });
});
```

