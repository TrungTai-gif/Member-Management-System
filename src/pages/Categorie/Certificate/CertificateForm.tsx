
import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { FormEvent, KeyboardEvent } from "react";

import { CertificateContext } from "./CertificateLayout";
import CategoryForm from "../CategoryForm/CategoryForm";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

type CertificateFormProps = {
  mode: "create" | "detail" | "edit";
};

const CERTIFICATE_PATH = "/settings/categories/certificates";

const EMPTY_VALUES: CategoryValues = {
  code: "",
  name: "",
  description: "",
};

function CertificateForm({ mode }: CertificateFormProps) {
  const navigate = useNavigate();
  const { certificateId } = useParams();
  const certificateContext = useContext(CertificateContext);

  const [values, setValues] = useState<CategoryValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CategoryErrors>({});

  if (!certificateContext) {
    throw new Error("CertificateContext chua duoc khoi tao");
  }

  const { certificates, setCertificates } = certificateContext;

  const certificate = certificates.find(
    (item) => item.id === certificateId
  );

  const isReadOnly = mode === "detail";

  // Nap du lieu chung chi khi mo trang chi tiet hoac chinh sua
  useEffect(() => {
    if (mode === "create") {
      setValues(EMPTY_VALUES);
      setErrors({});
      return;
    }

    if (certificate) {
      setValues({
        code: certificate.code,
        name: certificate.name,
        description: certificate.description,
      });
      setErrors({});
    }
  }, [mode, certificate]);

  // Cap nhat gia tri va xoa loi cua truong dang nhap
  const handleChange = (field: keyof CategoryValues, value: string) => {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: "",
    }));
  };

  // Kiem tra cac truong bat buoc va ma chung chi trung lap
  const validateForm = () => {
    const nextErrors: CategoryErrors = {};
    const name = values.name.trim();
    const code = values.code.trim();

    if (!name) {
      nextErrors.name = "Vui lòng nhập tên chứng chỉ";
    }

    if (!code) {
      nextErrors.code = "Vui lòng nhập mã chứng chỉ";
    } else {
      const isDuplicate = certificates.some(
        (item) =>
          item.id !== certificateId &&
          item.code.trim().toLowerCase() === code.toLowerCase()
      );

      if (isDuplicate) {
        nextErrors.code = "Mã chứng chỉ đã tồn tại";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Xu ly Enter de chuyen truong va khong tu dong luu
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter") return;

    const target = event.target;

    if (target instanceof HTMLTextAreaElement) return;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.readOnly || target.disabled) return;

    event.preventDefault();

    const fieldName = target.name;
    const value = target.value.trim();

    // Kiem tra ten chung chi truoc khi chuyen sang ma
    if (fieldName === "name") {
      if (!value) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          name: "Vui lòng nhập tên chứng chỉ",
        }));
        return;
      }

      setErrors((currentErrors) => ({
        ...currentErrors,
        name: "",
      }));

      const codeInput = event.currentTarget.elements.namedItem("code");

      if (codeInput instanceof HTMLInputElement) {
        codeInput.focus();
      }

      return;
    }

    // Kiem tra ma chung chi truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      if (!value) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          code: "Vui lòng nhập mã chứng chỉ",
        }));
        return;
      }

      const isDuplicate = certificates.some(
        (item) =>
          item.id !== certificateId &&
          item.code.trim().toLowerCase() === value.toLowerCase()
      );

      if (isDuplicate) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          code: "Mã chứng chỉ đã tồn tại",
        }));
        return;
      }

      setErrors((currentErrors) => ({
        ...currentErrors,
        code: "",
      }));

      const descriptionInput = event.currentTarget.querySelector(
        'textarea[name="description"]'
      );

      if (descriptionInput instanceof HTMLTextAreaElement) {
        descriptionInput.focus();
      }
    }
  };

  // Luu chung chi moi hoac cap nhat chung chi hien tai
  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm()) return;

    if (mode === "edit" && certificate) {
      setCertificates((currentCertificates) =>
        currentCertificates.map((item) =>
          item.id === certificate.id
            ? {
                ...item,
                code: values.code.trim(),
                name: values.name.trim(),
                description: values.description.trim(),
              }
            : item
        )
      );

      navigate(CERTIFICATE_PATH);
      return;
    }

    const newCertificate = {
      id: crypto.randomUUID(),
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description.trim(),
    };

    setCertificates((currentCertificates) => [
      ...currentCertificates,
      newCertificate,
    ]);

    navigate(CERTIFICATE_PATH);
  };

  // Huy thao tac va quay ve danh sach chung chi
  const handleCancel = () => {
    navigate(CERTIFICATE_PATH);
  };

  // Hien thi thong bao neu khong tim thay chung chi
  if (mode !== "create" && !certificate) {
    return (
      <section>
        <p>Không tìm thấy chứng chỉ.</p>
        <button type="button" onClick={handleCancel}>
          Quay lại
        </button>
      </section>
    );
  }

  return (
    <CategoryForm
      mode={mode}
      title={
        mode === "create"
          ? "Thêm chứng chỉ"
          : mode === "detail"
            ? "Chi tiết chứng chỉ"
            : "Chỉnh sửa chứng chỉ"
      }
      itemName="chứng chỉ"
      values={values}
      errors={errors}
      onChange={handleChange}
      onSubmit={handleSave}
      onCancel={handleCancel}
      onEdit={() =>
        navigate(`${CERTIFICATE_PATH}/${certificateId}/edit`)
      }
      onKeyDown={handleKeyDown}
    />
  );
}

export default CertificateForm;
