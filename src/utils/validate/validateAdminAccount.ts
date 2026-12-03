import {
  checkRequired,
  checkEmail,
  checkPhone,
  checkPassword,
  validateEmail,
  validatePhone,
  validatePassword,
  type Errors,
} from "./validateCommon";

export type AdminAccountFormValues = {
  username: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  roleId: string;
  status: string;
};

// Kiểm tra toàn bộ biểu mẫu tài khoản quản trị khi submit.
export const validateAdminAccount = (
  values: AdminAccountFormValues,
  creating: boolean,
): Errors => {
  const errors: Errors = {};

  if (creating) {
    checkRequired(
      errors,
      "username",
      values.username,
      "Vui lòng nhập tên đăng nhập.",
    );
    if (!errors.username && /\s/.test(values.username.trim())) {
      errors.username = "Tên đăng nhập không được chứa khoảng trắng.";
    }
  }

  checkRequired(
    errors,
    "fullName",
    values.fullName,
    "Vui lòng nhập tên người dùng.",
  );

  checkRequired(
    errors,
    "email",
    values.email,
    "Vui lòng nhập email người dùng.",
  );
  if (!errors.email) {
    checkEmail(errors, "email", values.email);
  }

  checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại.");
  if (!errors.phone) {
    checkPhone(errors, "phone", values.phone);
  }

  checkRequired(errors, "roleId", values.roleId, "Vui lòng chọn vai trò.");

  checkRequired(errors, "status", values.status, "Vui lòng chọn trạng thái.");

  if (creating) {
    checkRequired(
      errors,
      "password",
      values.password,
      "Vui lòng nhập mật khẩu.",
    );
    if (!errors.password) {
      checkPassword(errors, "password", values.password, 8);
    }

    checkRequired(
      errors,
      "confirmPassword",
      values.confirmPassword,
      "Vui lòng xác nhận mật khẩu.",
    );
    if (
      !errors.confirmPassword &&
      values.password &&
      values.confirmPassword &&
      values.password !== values.confirmPassword
    ) {
      errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
    }
  } else if (values.password || values.confirmPassword) {
    checkRequired(
      errors,
      "password",
      values.password,
      "Vui lòng nhập mật khẩu mới.",
    );
    if (!errors.password) {
      checkPassword(errors, "password", values.password, 8);
    }

    checkRequired(
      errors,
      "confirmPassword",
      values.confirmPassword,
      "Vui lòng nhập lại mật khẩu mới.",
    );
    if (
      !errors.confirmPassword &&
      values.password &&
      values.confirmPassword &&
      values.password !== values.confirmPassword
    ) {
      errors.confirmPassword = "Mật khẩu nhập lại không khớp.";
    }
  }

  return errors;
};

// Kiểm tra tính hợp lệ của từng trường khi người dùng nhập liệu hoặc nhấn Enter.
export const validateAdminAccountField = (
  field: string,
  value: string,
  values: AdminAccountFormValues,
  creating: boolean,
): string | undefined => {
  const text = String(value ?? "");
  const trimmed = text.trim();

  switch (field) {
    case "username":
      if (creating && !trimmed) {
        return "Vui lòng nhập tên đăng nhập.";
      }
      if (creating && /\s/.test(trimmed)) {
        return "Tên đăng nhập không được chứa khoảng trắng.";
      }
      return undefined;

    case "fullName":
      if (!trimmed) {
        return "Vui lòng nhập tên người dùng.";
      }
      return undefined;

    case "email":
      if (!trimmed) {
        return "Vui lòng nhập email người dùng.";
      }
      return validateEmail(value);

    case "phone":
      if (!trimmed) {
        return "Vui lòng nhập số điện thoại.";
      }
      return validatePhone(value);

    case "password":
      if (creating) {
        if (!trimmed) {
          return "Vui lòng nhập mật khẩu.";
        }
        return validatePassword(value, 8);
      }
      if (text || values.confirmPassword) {
        if (!trimmed) {
          return "Vui lòng nhập mật khẩu mới.";
        }
        return validatePassword(value, 8);
      }
      return undefined;

    case "confirmPassword":
      if (creating) {
        if (!trimmed) {
          return "Vui lòng xác nhận mật khẩu.";
        }
        if (values.password && text !== values.password) {
          return "Mật khẩu xác nhận không khớp.";
        }
        return undefined;
      }
      if (values.password || trimmed) {
        if (!trimmed) {
          return "Vui lòng nhập lại mật khẩu mới.";
        }
        if (values.password && text !== values.password) {
          return "Mật khẩu nhập lại không khớp.";
        }
      }
      return undefined;

    case "roleId":
      if (!trimmed) {
        return "Vui lòng chọn vai trò.";
      }
      return undefined;

    case "status":
      if (!trimmed) {
        return "Vui lòng chọn trạng thái.";
      }
      return undefined;

    default:
      return undefined;
  }
};
