
import { useContext, useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { OrganizationContext } from "./OrganizationLayout";
import CategoryForm from "../CategoryForm/CategoryForm";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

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

  // Kiem tra ten va ma to chuc
  function validateForm() {
    const nextErrors: CategoryErrors = {};
    const name = values.name.trim();
    const code = values.code.trim();

    if (!name) {
      nextErrors.name = "Vui lòng nhập tên tổ chức";
    }

    if (!code) {
      nextErrors.code = "Vui lòng nhập mã tổ chức";
    } else {
      const isDuplicate = organizations.some(
        (item) =>
          item.id !== organizationId &&
          item.code.trim().toLowerCase() === code.toLowerCase()
      );

      if (isDuplicate) {
        nextErrors.code = "Mã tổ chức đã tồn tại";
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

    // Kiem tra ten to chuc truoc khi chuyen sang ma
    if (fieldName === "name") {
      if (!value) {
        setErrors((previous) => ({
          ...previous,
          name: "Vui lòng nhập tên tổ chức",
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

    // Kiem tra ma to chuc truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      if (!value) {
        setErrors((previous) => ({
          ...previous,
          code: "Vui lòng nhập mã tổ chức",
        }));
        return;
      }

      const isDuplicate = organizations.some(
        (item) =>
          item.id !== organizationId &&
          item.code.trim().toLowerCase() === value.toLowerCase()
      );

      if (isDuplicate) {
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
          id: crypto.randomUUID(),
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
      onKeyDown={handleKeyDown}
    />
  );
}

export default OrganizationForm;
