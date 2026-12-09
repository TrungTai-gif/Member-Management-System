
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import type { FormEvent, KeyboardEvent } from "react";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { CertificateContextType } from "./CertificateLayout";
import Button from "../../../components/Button/Button";
import LoadingState from "../../../components/LoadingState/LoadingState";
import CategoryForm from "../CategoryForm/CategoryForm";
import type {
  CategoryErrors,
  CategoryValues,
} from "../CategoryForm/CategoryForm";

import {
  checkCategoryRequired,
  validateCategoryField,
} from "../../../utils/validate/validateCategory";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";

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
  const goBack = useSafeBack(CERTIFICATE_PATH);
  const { certificateId } = useParams();
  const { hasPermission } = usePermission();

  const {
    certificates,
    loading,
    createItem,
    updateItem,
    submitting,
  } = useOutletContext<MainContext & CertificateContextType>();

  const [values, setValues] = useState<CategoryValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CategoryErrors>({});

  const certificate = certificates.find(
    (item) => item.id === certificateId,
  );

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
        description: certificate.description || "",
      });
      setErrors({});
    }
  }, [mode, certificate]);

  // Cap nhat gia tri va kiem tra loi cua truong dang nhap
  const handleChange = (field: keyof CategoryValues, value: string) => {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    const error = validateCategoryField(field, value, "chứng chỉ");

    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: error ?? "",
    }));
  };

  // Kiem tra ma chung chi da ton tai hay chua
  const checkDuplicateCode = (code: string) => {
    return certificates.some(
      (item) =>
        item.id !== certificateId &&
        item.code.trim().toLowerCase() === code.trim().toLowerCase(),
    );
  };

  // Kiem tra cac truong bat buoc va ma chung chi trung lap
  const validateForm = () => {
    const nextErrors: CategoryErrors = {};

    checkCategoryRequired(nextErrors, values, "chứng chỉ");

    if (!nextErrors.code && checkDuplicateCode(values.code)) {
      nextErrors.code = "Mã chứng chỉ đã tồn tại";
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
    const value = target.value;

    // Kiem tra ten chung chi truoc khi chuyen sang ma
    if (fieldName === "name") {
      const nameError = validateCategoryField("name", value, "chứng chỉ");

      setErrors((currentErrors) => ({
        ...currentErrors,
        name: nameError ?? "",
      }));

      if (nameError) return;

      const codeInput = event.currentTarget.elements.namedItem("code");

      if (codeInput instanceof HTMLInputElement && !codeInput.readOnly) {
        codeInput.focus();
      } else {
        const descriptionInput = event.currentTarget.querySelector(
          'textarea[name="description"]',
        );
        if (descriptionInput instanceof HTMLTextAreaElement) {
          descriptionInput.focus();
        }
      }

      return;
    }

    // Kiem tra ma chung chi truoc khi chuyen sang mo ta
    if (fieldName === "code") {
      const codeError = validateCategoryField("code", value, "chứng chỉ");

      if (codeError) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          code: codeError,
        }));
        return;
      }

      if (checkDuplicateCode(value)) {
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
        'textarea[name="description"]',
      );

      if (descriptionInput instanceof HTMLTextAreaElement) {
        descriptionInput.focus();
      }
    }
  };

  // Luu chung chi moi hoac cap nhat chung chi hien tai
  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm() || submitting) return;

    const payload = {
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description.trim(),
    };

    let success = false;

    if (mode === "edit" && certificate) {
      success = await updateItem(certificate.code, {
        code: certificate.code,
        name: payload.name,
        description: payload.description,
      });
    } else if (mode === "create") {
      success = await createItem(payload);
    }

    if (success) {
      goBack(
        mode === "edit" && certificateId
          ? `${CERTIFICATE_PATH}/${encodeURIComponent(certificateId)}`
          : CERTIFICATE_PATH,
      );
    }
  };

  // Huy thao tac va quay ve danh sach chung chi
  const handleCancel = () => {
    goBack(
      mode === "edit" && certificateId
        ? `${CERTIFICATE_PATH}/${encodeURIComponent(certificateId)}`
        : CERTIFICATE_PATH,
    );
  };

  const initialValues = useMemo<CategoryValues>(
    () =>
      mode === "create" || !certificate
        ? EMPTY_VALUES
        : {
            code: certificate.code,
            name: certificate.name,
            description: certificate.description || "",
          },
    [mode, certificate],
  );
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty:
      mode !== "detail" &&
      toFormSnapshot(values) !== toFormSnapshot(initialValues),
    onConfirmCancel: handleCancel,
  });

  if (mode !== "create" && loading && !certificate) {
    return (
      <section className="content">
        <h1 className="h1">
          {mode === "detail" ? "Chi tiết chứng chỉ" : "Chỉnh sửa chứng chỉ"}
        </h1>
        <LoadingState text="Đang tải thông tin chứng chỉ..." />
      </section>
    );
  }

  // Hien thi thong bao neu khong tim thay chung chi
  if (mode !== "create" && !certificate) {
    return (
      <section className="content not-found-card">
        <h1 className="h1">Không tìm thấy chứng chỉ</h1>
        <p className="not-found-message">Không tìm thấy chứng chỉ.</p>
        <div className="not-found-actions">
          <Button text="Quay lại" primary={false} onClick={handleCancel} />
        </div>
      </section>
    );
  }

  return (
    <>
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
        submitting={submitting}
        onChange={handleChange}
        onSubmit={handleSave}
        onCancel={mode === "detail" ? handleCancel : requestCancel}
        onEdit={() =>
          navigate(
            `${CERTIFICATE_PATH}/${encodeURIComponent(certificateId ?? "")}/edit`,
          )
        }
        canEdit={hasPermission("19.3")}
        onKeyDown={handleKeyDown}
      />
      {cancelModal}
    </>
  );
}

export default CertificateForm;
