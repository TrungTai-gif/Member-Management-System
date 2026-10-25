// File này bỏ, tạm thời chưa xóa tránh lỗi forgotPassword

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
}

interface MockUser extends AuthUser {
  password: string;
}

const MOCK_USERS: MockUser[] = [
  {
    id: 1,
    email: "tuong.nguyen@gmail.com",
    password: "123456",
    fullName: "Cát Tường",
  },
];

export const MOCK_RESET_CODE = "123456";

const SESSION_KEY = "auth_user";

const isSameEmail = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const findByEmail = (email: string) =>
  MOCK_USERS.find((u) => isSameEmail(u.email, email));

export const login = (email: string, password: string): Promise<AuthUser> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      const found = findByEmail(email);

      if (!found || found.password !== password) {
        reject(new Error("Sai email hoặc mật khẩu."));
        return;
      }

      resolve({
        id: found.id,
        email: found.email,
        fullName: found.fullName,
      });
    }, 400);
  });

export const requestPasswordReset = (email: string): Promise<void> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!findByEmail(email)) {
        reject(new Error("Email này chưa được đăng ký."));
        return;
      }
      resolve();
    }, 400);
  });

export const verifyResetCode = (email: string, code: string): Promise<void> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!findByEmail(email) || code.trim() !== MOCK_RESET_CODE) {
        reject(new Error("Mã xác nhận không đúng."));
        return;
      }
      resolve();
    }, 400);
  });

export const resetPassword = (
  email: string,
  code: string,
  newPassword: string
): Promise<void> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      const found = findByEmail(email);

      if (!found || code.trim() !== MOCK_RESET_CODE) {
        reject(new Error("Mã xác nhận không đúng."));
        return;
      }

      found.password = newPassword;
      resolve();
    }, 400);
  });

export const saveSession = (user: AuthUser, remember: boolean): void => {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(
    SESSION_KEY,
    JSON.stringify(user)
  );
};

export const getSession = (): AuthUser | null => {
  const raw =
    localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

export const logout = (): void => {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
};
