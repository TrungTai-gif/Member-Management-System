
import { useContext, useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { BusinessCategoryContext } from "./BusinessCategoryLayout";
import CategoryForm from "../CategoryForm/CategoryForm";
import { createCategoryId } from "../helpers";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

import type { Errors } from "../../../utils/validate/validateCommon";
import {
  checkCategoryRequired,
  validateCategoryField,
} from "../../../utils/validate/validateCategory";
import { usePermission } from "../../../hooks/usePermission";

type BusinessCategoryFormProps = {
  mode: "create" | "detail" | "edit";
};

const BUSINESS_CATEGORY_PATH = "/settings/categories/enterprises";

const EMPTY_VALUES: CategoryValues = {
  code: "",
  name: "",
  description: "",
};

// Xu ly them moi, xem chi tiet va chinh sua danh muc doanh nghiep
function BusinessCategoryForm({ mode }: BusinessCategoryFormProps) {
  const navigate = useNavigate();
  const { businessCategoryId } = useParams();
  const categoryContext = useContext(BusinessCategoryContext);
  const { hasPermission } = usePermission();

  if (!categoryContext) {
    throw new Error(
      "BusinessCategoryForm phai nam trong BusinessCategoryLayout"
    );
  }

  const { businessCategories, setBusinessCategories } = categoryContext;

  const currentCategory = businessCategories.find(
    (item) => item.id === businessCategoryId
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

    if (currentCategory) {
      setValues({
        code: currentCategory.code,
        name: currentCategory.name,
        description: currentCategory.description,
      });
      setErrors({});
    }
  }, [mode, currentCategory]);

  // Cap nhat gia tri va kiem tra loi cua truong dang nhap
  function handleChange(
    field: keyof CategoryValues,
    value: string
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    const error = validateCategoryField(field, value, "doanh nghiệp");

    setErrors((previous) => ({
      ...previous,
      [field]: error ?? "",
    }));
  }

  // Kiem tra ma doanh nghiep da ton tai hay chua
  function checkDuplicateCode(code: string) {
    return businessCategories.some(
      (item) =>
        item.id !== businessCategoryId &&
        item.code.trim().toLowerCase() === code.trim().toLowerCase()
    );
  }

  // Kiem tra ten, ma doanh nghiep va ma trung lap
  function validateForm() {
    const nextErrors: Errors = {};

    checkCategoryRequired(nextErrors, values, "doanh nghiệp");

    if (!nextErrors.code && checkDuplicateCode(values.code)) {
      nextErrors.code = "Mã doanh nghiệp đã tồn tại";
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

    // Kiem tra ten doanh nghiep truoc khi chuyen sang ma
    if (fieldName === "name") {
      const nameError = validateCategoryField(
        "name",
        value,
        "doanh nghiệp"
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

    // Kiem tra ma doanh nghiep truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      const codeError = validateCategoryField(
        "code",
        value,
        "doanh nghiệp"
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
          code: "Mã doanh nghiệp đã tồn tại",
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

  // Luu danh muc doanh nghiep moi hoac cap nhat danh muc hien tai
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

    if (mode === "edit" && currentCategory) {
      setBusinessCategories((previous) =>
        previous.map((item) =>
          item.id === currentCategory.id
            ? { ...item, ...savedValues }
            : item
        )
      );
    } else if (mode === "create") {
      setBusinessCategories((previous) => [
        ...previous,
        {
          id: createCategoryId(),
          ...savedValues,
        },
      ]);
    }

    navigate(BUSINESS_CATEGORY_PATH);
  }

  // Quay lai danh sach doanh nghiep
  function handleCancel() {
    navigate(BUSINESS_CATEGORY_PATH);
  }

  // Chuyen tu chi tiet sang chinh sua danh muc doanh nghiep
  function handleEdit() {
    navigate(`${BUSINESS_CATEGORY_PATH}/${businessCategoryId}/edit`);
  }

  // Hien thi thong bao neu khong tim thay danh muc doanh nghiep
  if (mode !== "create" && !currentCategory) {
    return <p>Không tìm thấy danh mục doanh nghiệp.</p>;
  }

  const title =
    mode === "create"
      ? "Thêm mới doanh nghiệp"
      : mode === "edit"
        ? "Chỉnh sửa doanh nghiệp"
        : "Chi tiết doanh nghiệp";

  return (
    <CategoryForm
      mode={mode}
      title={title}
      itemName="doanh nghiệp"
      values={values}
      errors={errors}
      onChange={handleChange}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
      onEdit={handleEdit}
      canEdit={hasPermission("21.3")}
      onKeyDown={handleKeyDown}
    />
  );
}

export default BusinessCategoryForm;
