import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { KeyboardEvent } from "react";

import Input from "../../../components/Input/Input";
import Checkbox from "../../../components/Checkbox/Checkbox";
import Button from "../../../components/Button/Button";
import LoadingState from "../../../components/LoadingState/LoadingState";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { systemPermissionGroups } from "../../../constants/permissions";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { toast } from "../../../utils/toast";
import { isAbortError } from "../../../services/apiHelper";
import {
  getRole,
  postRole,
  putRole,
} from "../../../services/apiRole";

import type { Role } from "../../../types/typesRole";

import styles from "./RoleForm.module.css";

export type FormMode = "create" | "view" | "edit";

type RoleFormProps = {
  mode?: FormMode;
};

type RoleValues = {
  code: string;
  name: string;
  permissionIds: string[];
};

type RoleErrors = {
  code: string;
  name: string;
};

// Tao du lieu form tu vai tro hien tai.
const getRoleValues = (role: Role): RoleValues => ({
  code: role.code ?? "",
  name: role.name ?? "",
  permissionIds: role.permissionIds ?? (role as any).permisions ?? [],
});

// Tao gia tri mac dinh cho form them moi.
const getEmptyValues = (): RoleValues => ({
  code: "",
  name: "",
  permissionIds: [],
});

// Component bieu mau them moi, xem chi tiet va chinh sua vai tro.
function RoleForm({ mode = "create" }: RoleFormProps) {
  const navigate = useNavigate();
  const goBack = useSafeBack("/settings/users");
  const { id } = useParams();
  const { hasPermission } = usePermission();

  const isCreate = mode === "create";
  const isView = mode === "view";
  const isEdit = mode === "edit";
  const isMobile = useIsMobile();
  const roleId = Number(id);

  const [role, setRole] = useState<Role | null>(null);
  const [existingRoles, setExistingRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(!isCreate);
  const [submitting, setSubmitting] = useState(false);
  const [values, setValues] = useState<RoleValues>(getEmptyValues);
  const [errors, setErrors] = useState<RoleErrors>({
    code: "",
    name: "",
  });

  // Tải danh sách vai trò một lần để vừa kiểm tra trùng mã vừa lấy chi tiết khi xem/sửa.
  useEffect(() => {
    const controller = new AbortController();
    if (isCreate) {
      setRole(null);
      setValues(getEmptyValues());
      setLoading(false);
    } else if (id) {
      setLoading(true);
    }

    getRole(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setExistingRoles(data);
        if (!isCreate && id) {
          const matched = data.find((item) => String(item.id) === String(id));
          if (!matched) {
            setRole(null);
            toast.error("Không tìm thấy vai trò");
            return;
          }
          setRole(matched);
          setValues(getRoleValues(matched));
        }
      })
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        console.error("Lỗi lấy thông tin vai trò:", err);
        if (!isCreate) {
          toast.error("Không thể tải thông tin vai trò");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && !isCreate) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [id, isCreate]);

  // Kiem tra ma vai tro da ton tai trong he thong hay chua.
  const checkDuplicateCode = (code: string): boolean => {
    const clean = code.trim().toLowerCase();
    if (!clean) return false;
    return existingRoles.some((item) => {
      if (isEdit && String(item.id) === String(id)) {
        return false;
      }
      return item.code?.trim().toLowerCase() === clean;
    });
  };

  // Cap nhat thong tin co ban cua vai tro.
  const updateField = (field: "code" | "name", value: string) => {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
    let error = "";
    const trimmed = value.trim();
    if (!trimmed) {
      error =
        field === "code"
          ? "Vui lòng nhập mã vai trò"
          : "Vui lòng nhập tên vai trò";
    } else if (field === "code" && checkDuplicateCode(trimmed)) {
      error = "Mã vai trò đã tồn tại, vui lòng chọn mã khác";
    }
    setErrors((current) => ({
      ...current,
      [field]: error,
    }));
  };

  // Chon hoac bo chon toan bo quyen trong mot nhom.
  const handleToggleAll = (groupId: number, checked: boolean) => {
    if (isView) return;
    const group = systemPermissionGroups.find((item) => item.id === groupId);
    if (!group) return;
    const groupPermissionIds = group.permissions.map((p) => p.id);
    setValues((current) => ({
      ...current,
      permissionIds: checked
        ? Array.from(new Set([...current.permissionIds, ...groupPermissionIds]))
        : current.permissionIds.filter(
          (permId) => !groupPermissionIds.includes(permId),
        ),
    }));
  };

  // Cap nhat mot quyen cu the theo permission ID.
  const handleTogglePermission = (permissionId: string, checked: boolean) => {
    if (isView) return;
    setValues((current) => ({
      ...current,
      permissionIds: checked
        ? [...current.permissionIds, permissionId]
        : current.permissionIds.filter((permId) => permId !== permissionId),
    }));
  };
  // Chuyen sang trang chinh sua vai tro.
  const handleEdit = () => {
    if (!id) return;
    setErrors({ code: "", name: "" });
    navigate(`/settings/users/roles/${id}/edit`);
  };

  // Huy chinh sua va quay ve trang truoc do.
  const handleCancel = () => {
    if (isEdit && id) {
      goBack(`/settings/users/roles/${id}`);
      return;
    }
    goBack("/settings/users");
  };

  // Kiem tra thong tin bat buoc truoc khi luu.
  const buildErrors = (): RoleErrors => {
    const trimmedCode = values.code.trim();
    const trimmedName = values.name.trim();
    let codeError = "";
    if (!trimmedCode) {
      codeError = "Vui lòng nhập mã vai trò";
    } else if (checkDuplicateCode(trimmedCode)) {
      codeError = "Mã vai trò đã tồn tại, vui lòng chọn mã khác";
    }
    return {
      code: codeError,
      name: trimmedName ? "" : "Vui lòng nhập tên vai trò",
    };
  };

  const steps = useMemo(
    () => [
      { key: "info", shortLabel: "Thông tin", label: "1. Thông tin vai trò" },
      { key: "permissions", shortLabel: "Phân quyền", label: "2. Phân quyền" },
    ],
    [],
  );

  const stepper = useMobileStepForm({
    mode,
    steps,
    errors,
    getStepForField: () => 0,
    validateStep: (stepIndex) => {
      if (stepIndex !== 0) return true;
      const nextErrors = buildErrors();
      setErrors(nextErrors);
      return !nextErrors.code && !nextErrors.name;
    },
  });

  const showMobileStepper = isMobile && !isView;
  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  // Kiem tra tung truong khi nhan Enter.
  const validateField = (field: string): boolean => {
    if (field !== "name" && field !== "code") return true;
    const value = values[field];
    const trimmed = value.trim();
    let error = "";
    if (!trimmed) {
      error =
        field === "name"
          ? "Vui lòng nhập tên vai trò"
          : "Vui lòng nhập mã vai trò";
    } else if (field === "code" && checkDuplicateCode(trimmed)) {
      error = "Mã vai trò đã tồn tại, vui lòng chọn mã khác";
    }
    setErrors((current) => ({
      ...current,
      [field]: error,
    }));
    return !error;
  };

  // Luu vai tro moi hoac cap nhat vai tro hien tai qua API.
  const handleSubmit = async () => {
    if (isView || submitting) return;
    const nextErrors = buildErrors();
    setErrors(nextErrors);
    if (nextErrors.code || nextErrors.name) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }
    try {
      setSubmitting(true);
      if (isEdit && id) {
        await putRole(
          roleId,
          values.code.trim(),
          values.name.trim(),
          values.permissionIds,
        );
        goBack(`/settings/users/roles/${id}`);
        return;
      }
      if (isCreate) {
        await postRole(
          values.code.trim(),
          values.name.trim(),
          values.permissionIds,
        );
        goBack("/settings/users");
      }
    } catch (err) {
      console.error("Lỗi lưu vai trò:", err);
    } finally {
      setSubmitting(false);
    }
  };

  // Xu ly Enter va phim mui ten cho cac truong trong form.
  const handleKeyDown = createFormKeyDown({
    validateField: (field) => validateField(field),
  });

  // Dieu huong ban phim giua cac phan tu trong form.
  const handleFormKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    handleKeyDown(event);
  };

  // Hien thi trang thai dang tai du lieu.
  if (loading) {
    return (
      <div className={styles.page}>
        <LoadingState text="Đang tải thông tin vai trò..." />
      </div>
    );
  }

  // Hien thi thong bao khi khong tim thay vai tro o che do xem hoac sua.
  if (!isCreate && !role) {
    return (
      <div className={`${styles.page} not-found-inner`}>
        <p className="not-found-message">Không tìm thấy vai trò.</p>
        <div className="not-found-actions">
          <Button
            text="Đóng"
            primary={false}
            hover
            onClick={() => goBack("/settings/users")}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={[styles.page, isView ? "mobile-view-cards" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {showMobileStepper && (
        <MobileFormStepper
          steps={stepper.enrichedSteps}
          activeStep={stepper.activeStep}
          maxReachedStep={stepper.maxReachedStep}
          mode={isCreate ? "linear" : "free"}
          onStepChange={stepper.selectStep}
        />
      )}

      <form
        noValidate
        onKeyDown={handleFormKeyDown}
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <div className={styles.formGrid}>
          {showStep(0) && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Thông tin</h2>
              <div className={styles.infoBox}>
                <Input
                  name="name"
                  label="Tên vai trò"
                  value={values.name}
                  onChange={(value) => updateField("name", value)}
                  placeholder="Nhập tên vai trò"
                  readOnly={isView}
                  required
                  error={isView ? undefined : errors.name}
                />
                <Input
                  name="code"
                  label="Mã vai trò"
                  value={values.code}
                  onChange={(value) => updateField("code", value)}
                  placeholder="Nhập mã vai trò"
                  readOnly={isView}
                  required
                  error={isView ? undefined : errors.code}
                />
              </div>
            </section>
          )}
          {showStep(1) && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Phân quyền</h2>
              <div className={styles.permissionBox}>
                <div className={styles.permissionList}>
                  {systemPermissionGroups.map((group) => {
                    const groupPermissionIds = group.permissions.map((p) => p.id);
                    const selectedCount = groupPermissionIds.filter((id) =>
                      values.permissionIds.includes(id),
                    ).length;
                    const isAllSelected =
                      group.permissions.length > 0 &&
                      selectedCount === group.permissions.length;
                    const isPartiallySelected =
                      selectedCount > 0 && !isAllSelected;
                    return (
                      <div className={styles.permissionGroup} key={group.id}>
                        <h3 className={styles.groupTitle}>{group.name}</h3>
                        <div
                          className={styles.permissionContent}
                          data-checkbox-group={group.id}
                          role="group"
                          aria-label={group.name}
                        >
                          <div className={styles.selectAll}>
                            <Checkbox
                              id={`group-${group.id}-all`}
                              label="Chọn tất cả"
                              checked={isAllSelected}
                              indeterminate={isPartiallySelected}
                              disabled={isView}
                              onChange={(event) =>
                                handleToggleAll(group.id, event.target.checked)
                              }
                            />
                          </div>
                          <div className={styles.permissionItems}>
                            {group.permissions.map((permission) => (
                              <Checkbox
                                key={permission.id}
                                id={`permission-${permission.id}`}
                                label={permission.title}
                                checked={values.permissionIds.includes(
                                  permission.id,
                                )}
                                disabled={isView}
                                onChange={(event) =>
                                  handleTogglePermission(
                                    permission.id,
                                    event.target.checked,
                                  )
                                }
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>
      </form>
      <div className={`${styles.footer} mobile-sticky-pill`}>
        {isView && (
          <>
            <Button
              text="Đóng"
              primary={false}
              hover
              onClick={() => goBack("/settings/users")}
            />
            {hasPermission("13.3") && (
              <Button text="Chỉnh sửa" primary hover onClick={handleEdit} />
            )}
          </>
        )}
        {isEdit && (
          <>
            <Button
              text="Hủy"
              primary={false}
              hover
              disabled={submitting}
              onClick={handleCancel}
            />
            <Button
              text="Lưu"
              primary
              hover
              loading={submitting}
              onClick={handleSubmit}
            />
          </>
        )}
        {isCreate &&
          (showMobileStepper ? (
            <>
              <Button
                text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
                primary={false}
                hover
                disabled={submitting}
                onClick={() =>
                  stepper.isFirstStep ? handleCancel() : stepper.goPrev()
                }
              />
              {stepper.isLastStep ? (
                <Button
                  text="Thêm"
                  primary
                  hover
                  loading={submitting}
                  onClick={handleSubmit}
                />
              ) : (
                <Button
                  text="Tiếp theo →"
                  primary
                  hover
                  onClick={() => stepper.goNext()}
                />
              )}
            </>
          ) : (
            <>
              <Button
                text="Hủy"
                primary={false}
                hover
                disabled={submitting}
                onClick={handleCancel}
              />
              <Button
                text="Thêm"
                primary
                hover
                loading={submitting}
                onClick={handleSubmit}
              />
            </>
          ))}
      </div>
    </div>
  );
}

export default RoleForm;
