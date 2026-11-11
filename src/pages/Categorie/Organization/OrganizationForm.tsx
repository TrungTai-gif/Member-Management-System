
import { useContext, useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { OrganizationContext } from "./OrganizationLayout";
import CategoryForm from "../CategoryForm/CategoryForm";
import { createCategoryId } from "../helpers";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

import {
  checkCategoryRequired,
  validateCategoryField,
} from "../../../utils/validate/validateCategory";
import { usePermission } from "../../../hooks/usePermission";

const ORGANIZATION_PATH = "/settings/categories/organizations";

const EMPTY_VALUES: CategoryValues = {
  code: "",
  name: "",
  description: "",
};

// Xu ly them moi, xem chi tiet va chinh sua to chuc
function OrganizationForm({
  mode,
}: {
  mode: "create" | "detail" | "edit";
}) {
  const navigate = useNavigate();
  const { organizationId } = useParams();
  const organizationContext = useContext(OrganizationContext);
  const { hasPermission } = usePermission();

  if (!organizationContext) {
    throw new Error(
      "OrganizationForm phai nam trong OrganizationLayout"
    );
  }

  const { organizations, setOrganizations } = organizationContext;

  const currentOrganization = organizations.find(
    (item) => item.id === organizationId
  );

  const [values, setValues] = useState<CategoryValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CategoryErrors>({});

  // Nap du lieu khi mo trang chi tiet hoac chinh sua
  useEffect(() => {
    if (mode === "create") {
      setValues(EMPTY_VALUES);
      setErrors({});
      return;
    }

    if (currentOrganization) {
      setValues({
        code: currentOrganization.code,
        name: currentOrganization.name,
        description: currentOrganization.description,
      });
      setErrors({});
    }
  }, [mode, currentOrganization]);

  // Cap nhat gia tri va kiem tra loi cua truong dang nhap
  function handleChange(
    field: keyof CategoryValues,
    value: string
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    const error = validateCategoryField(field, value, "tổ chức");

    setErrors((previous) => ({
      ...previous,
      [field]: error ?? "",
    }));
  }

  // Kiem tra ma to chuc da ton tai hay chua
  function checkDuplicateCode(code: string) {
    return organizations.some(
      (item) =>
        item.id !== organizationId &&
        item.code.trim().toLowerCase() === code.trim().toLowerCase()
    );
  }

  // Kiem tra ten, ma to chuc va ma trung lap
  function validateForm() {
    const nextErrors: Record<string, string> = {};

    checkCategoryRequired(nextErrors, values, "tổ chức");

    if (!nextErrors.code && checkDuplicateCode(values.code)) {
      nextErrors.code = "Mã tổ chức đã tồn tại";
    }

    const categoryErrors: CategoryErrors = {
      name: nextErrors.name,
      code: nextErrors.code,
    };

    setErrors(categoryErrors);
    return Object.keys(categoryErrors).every(
      (key) => !categoryErrors[key as keyof CategoryErrors]
    );
  }

  // Xu ly Enter de kiem tra truong va chuyen focus
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter") {
      return;
    }

    const target = event.target;

    if (target instanceof HTMLTextAreaElement) {
      return;
    }

    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    if (target.readOnly || target.disabled) {
      return;
    }

    event.preventDefault();

    const fieldName = target.name;
    const value = target.value;

    // Kiem tra ten to chuc truoc khi chuyen sang ma
    if (fieldName === "name") {
      const nameError = validateCategoryField(
        "name",
        value,
        "tổ chức"
      );

      setErrors((previous) => ({
        ...previous,
        name: nameError ?? "",
      }));

      if (nameError) {
        return;
      }

      const codeInput = event.currentTarget.elements.namedItem("code");

      if (codeInput instanceof HTMLInputElement) {
        codeInput.focus();
      }

      return;
    }

    // Kiem tra ma to chuc truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      const codeError = validateCategoryField(
        "code",
        value,
        "tổ chức"
      );

      if (codeError) {
        setErrors((previous) => ({
          ...previous,
          code: codeError,
        }));
        return;
      }

      if (checkDuplicateCode(value)) {
        setErrors((previous) => ({
          ...previous,
          code: "Mã tổ chức đã tồn tại",
        }));
        return;
      }

      setErrors((previous) => ({
        ...previous,
        code: "",
      }));

      const descriptionInput = event.currentTarget.querySelector(
        'textarea[name="description"]'
      );

      if (descriptionInput instanceof HTMLTextAreaElement) {
        descriptionInput.focus();
      }
    }
  }

  // Luu to chuc moi hoac cap nhat to chuc hien tai
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    const savedValues = {
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description.trim(),
    };

    if (mode === "edit" && currentOrganization) {
      setOrganizations((previous) =>
        previous.map((item) =>
          item.id === currentOrganization.id
            ? { ...item, ...savedValues }
            : item
        )
      );
    } else if (mode === "create") {
      setOrganizations((previous) => [
        ...previous,
        {
          id: createCategoryId(),
          ...savedValues,
        },
      ]);
    }

    navigate(ORGANIZATION_PATH);
  }

  // Quay lai danh sach to chuc
  function handleCancel() {
    navigate(ORGANIZATION_PATH);
  }

  // Chuyen tu chi tiet sang chinh sua
  function handleEdit() {
    navigate(`${ORGANIZATION_PATH}/${organizationId}/edit`);
  }

  // Hien thi thong bao neu khong tim thay to chuc
  if (mode !== "create" && !currentOrganization) {
    return <p>Không tìm thấy tổ chức.</p>;
  }

  const title =
    mode === "create"
      ? "Thêm mới tổ chức"
      : mode === "edit"
        ? "Chỉnh sửa tổ chức"
        : "Chi tiết tổ chức";

  return (
    <CategoryForm
      mode={mode}
      title={title}
      itemName="tổ chức"
      values={values}
      errors={errors}
      onChange={handleChange}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
      onEdit={handleEdit}
      canEdit={hasPermission("20.3")}
      onKeyDown={handleKeyDown}
    />
  );
}

export default OrganizationForm;
