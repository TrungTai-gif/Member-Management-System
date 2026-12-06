import type { FormEvent, KeyboardEvent } from "react";

import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import { useIsMobile } from "../../../hooks/useIsMobile";

import styles from "./CategoryForm.module.css";

export type CategoryValues = {
  code: string;
  name: string;
  description: string;
};

export type CategoryErrors = Partial<Record<keyof CategoryValues, string>>;

export type CategoryFormMode = "create" | "detail" | "edit";

type CategoryFormProps = {
  mode: CategoryFormMode;
  title: string;
  itemName: string;
  values: CategoryValues;
  errors: CategoryErrors;
  submitting?: boolean;
  actionError?: string | null;
  onChange: (field: keyof CategoryValues, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onEdit?: () => void;
  canEdit?: boolean;
  onKeyDown: (event: KeyboardEvent<HTMLFormElement>) => void;
};

function CategoryForm({
  mode,
  title,
  itemName,
  values,
  errors,
  submitting = false,
  onChange,
  onSubmit,
  onCancel,
  onEdit,
  canEdit = true,
  onKeyDown,
}: CategoryFormProps) {
  const isReadOnly = mode === "detail";
  const isEdit = mode === "edit";
  const isMobile = useIsMobile();

  return (
    <section
      className={[
        styles["form-page"],
        "mobile-form-surface",
        isReadOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <h2 className={styles["form-title"]}>{title}</h2>

      <form
        className={styles["category-form"]}
        onSubmit={onSubmit}
        onKeyDown={onKeyDown}
        noValidate
      >
        <div
          className={`${styles["form-fields"]} ${
            isMobile && isReadOnly ? styles["detail-card"] : ""
          }`}
        >
          <div className={styles["form-left"]}>
            <Input
              label={`Tên ${itemName}`}
              name="name"
              value={values.name}
              onChange={(value) => onChange("name", value)}
              placeholder={`Nhập tên ${itemName}`}
              required
              readOnly={isReadOnly || submitting}
              error={errors.name}
            />

            <Input
              label={`Mã ${itemName}`}
              name="code"
              value={values.code}
              onChange={(value) => onChange("code", value)}
              placeholder={`Nhập mã ${itemName}`}
              required
              readOnly={isReadOnly || isEdit || submitting}
              error={errors.code}
            />
          </div>

          <div className={styles["form-right"]}>
            <label
              className={styles["description-label"]}
              htmlFor="category-description"
            >
              Mô tả
            </label>

            {isMobile && isReadOnly ? (
              <p
                id="category-description"
                className={styles["description-readonly"]}
              >
                {values.description || "-"}
              </p>
            ) : (
              <textarea
                id="category-description"
                name="description"
                className={styles["description-input"]}
                value={values.description}
                onChange={(event) => onChange("description", event.target.value)}
                placeholder={isReadOnly ? "-" : "Nhập mô tả"}
                readOnly={isReadOnly || submitting}
              />
            )}
          </div>
        </div>

        <div className={`${styles["form-actions"]} mobile-sticky-pill`}>
          <Button
            text={isReadOnly ? "Đóng" : "Hủy"}
            primary={false}
            disabled={submitting}
            onClick={onCancel}
          />

          {mode === "detail" ? (
            canEdit && <Button text="Chỉnh sửa" onClick={onEdit} />
          ) : (
            <Button text="Lưu" type="submit" loading={submitting} />
          )}
        </div>
      </form>
    </section>
  );
}

export default CategoryForm;