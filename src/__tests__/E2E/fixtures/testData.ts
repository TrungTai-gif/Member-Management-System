/**
 * Bộ helper sinh dữ liệu E2E duy nhất theo từng thành viên,
 * tránh xung đột và tránh lỗi trùng khóa PostgreSQL (23505) trên Staging.
 */

export const getMemberTag = (): string =>
  (process.env.E2E_MEMBER_TAG || "e2e")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .toUpperCase() || "E2E";

export const uniqueSuffix = (): string =>
  `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export const e2eCode = (entity: string, tag = getMemberTag()): string => {
  const cleanEntity = entity.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `E2E_${tag}_${cleanEntity}_${uniqueSuffix()}`;
};

export const e2eName = (label: string, tag = getMemberTag()): string =>
  `[E2E-${tag}] ${label} ${uniqueSuffix()}`;

export const e2eEmail = (prefix = "user", tag = getMemberTag()): string =>
  `e2e.${tag.toLowerCase()}.${prefix}.${uniqueSuffix()}@test.local`;

export const e2ePhone = (): string => {
  const tail = Math.floor(10_000_000 + Math.random() * 89_999_999);
  return `09${tail}`;
};

export const hasAdminCredentials = (): boolean =>
  Boolean(
    process.env.E2E_ADMIN_EMAIL?.trim() && process.env.E2E_ADMIN_PASSWORD,
  );

