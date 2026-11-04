
import { useContext, useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { BusinessCategoryContext } from "./BusinessCategoryLayout";
import CategoryForm from "../CategoryForm/CategoryForm";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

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

  // Cap nhat gia tri va xoa loi cua truong dang nhap
  function handleChange(
    field: keyof CategoryValues,
    value: string
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  }

  // Kiem tra ten va ma doanh nghiep
  function validateForm() {
    const nextErrors: CategoryErrors = {};
    const name = values.name.trim();
    const code = values.code.trim();

    if (!name) {
      nextErrors.name = "Vui lòng nhập tên doanh nghiệp";
    }

    if (!code) {
      nextErrors.code = "Vui lòng nhập mã doanh nghiệp";
    } else {
      const isDuplicate = businessCategories.some(
        (item) =>
          item.id !== businessCategoryId &&
          item.code.trim().toLowerCase() === code.toLowerCase()
      );

      if (isDuplicate) {
        nextErrors.code = "Mã doanh nghiệp đã tồn tại";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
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
    const value = target.value.trim();

    // Kiem tra ten doanh nghiep truoc khi chuyen sang ma
    if (fieldName === "name") {
      if (!value) {
        setErrors((previous) => ({
          ...previous,
          name: "Vui lòng nhập tên doanh nghiệp",
        }));
        return;
      }

      setErrors((previous) => ({
        ...previous,
        name: "",
      }));

      const codeInput = event.currentTarget.elements.namedItem("code");

      if (codeInput instanceof HTMLInputElement) {
        codeInput.focus();
      }

      return;
    }

    // Kiem tra ma doanh nghiep truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      if (!value) {
        setErrors((previous) => ({
          ...previous,
          code: "Vui lòng nhập mã doanh nghiệp",
        }));
        return;
      }

      const isDuplicate = businessCategories.some(
        (item) =>
          item.id !== businessCategoryId &&
          item.code.trim().toLowerCase() === value.toLowerCase()
      );

      if (isDuplicate) {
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
          id: crypto.randomUUID(),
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
      onKeyDown={handleKeyDown}
    />
  );
}

export default BusinessCategoryForm;
