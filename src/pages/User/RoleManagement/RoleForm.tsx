import { useEffect, useMemo, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import type { KeyboardEvent } from "react";

import Input from "../../../components/Input/Input";
import Checkbox from "../../../components/Checkbox/Checkbox";
import Button from "../../../components/Button/Button";
import Component1 from "../../../assets/icons/Component1.svg";
import { createFormKeyDown } from "../../../utils/handleFormEnter";

import type { Role } from "../../../types/typesRole";
import type { UserPageContext } from "../User";

import styles from "./RoleForm.module.css";

type PermissionGroup = {
  id: number;
  name: string;
  permissions: string[];
  selectedPermissions: string[];
};

type RoleWithPermissions = Role & {
  permissionGroups?: PermissionGroup[];
};

type RoleValues = {
  code: string;
  name: string;
  permissionGroups: PermissionGroup[];
};

type RoleErrors = {
  code: string;
  name: string;
};

// Tao danh sach quyen mac dinh.
const createInitialPermissionGroups = (): PermissionGroup[] => [
  {
    id: 1,
    name: "Nhóm chức năng 1",
    permissions: [
      "Chức năng 2.1",
      "Chức năng 2.2",
      "Chức năng 2.3",
      "Chức năng 2.4",
    ],
    selectedPermissions: [
      "Chức năng 2.1",
      "Chức năng 2.2",
      "Chức năng 2.3",
      "Chức năng 2.4",
    ],
  },
  {
    id: 2,
    name: "Nhóm chức năng 2",
    permissions: [
      "Chức năng 2.1",
      "Chức năng 2.2",
      "Chức năng 2.3",
      "Chức năng 2.4",
    ],
    selectedPermissions: [],
  },
  {
    id: 3,
    name: "Nhóm chức năng 3",
    permissions: [
      "Chức năng 3.1",
      "Chức năng 3.2",
      "Chức năng 3.3",
      "Chức năng 3.4",
    ],
    selectedPermissions: [],
  },
];

// Sao chep danh sach nhom quyen de tranh sua truc tiep state.
const clonePermissionGroups = (
  groups: PermissionGroup[],
): PermissionGroup[] =>
  groups.map((group) => ({
    ...group,
    permissions: [...group.permissions],
    selectedPermissions: [...group.selectedPermissions],
  }));

// Tao du lieu form tu vai tro hien tai.
const getRoleValues = (role: RoleWithPermissions): RoleValues => ({
  code: role.code ?? "",
  name: role.name ?? "",
  permissionGroups: clonePermissionGroups(
    role.permissionGroups ?? createInitialPermissionGroups(),
  ),
});

// Tao gia tri mac dinh cho form them moi.
const getEmptyValues = (): RoleValues => ({
  code: "",
  name: "",
  permissionGroups: createInitialPermissionGroups(),
});

function RoleForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const { roles, setRoles } = useOutletContext<UserPageContext>();

  const isDetailPage = id !== undefined;
  const isEditing = location.pathname.endsWith("/edit");
  const readOnly = isDetailPage && !isEditing;
  const roleId = Number(id);

  const role = useMemo(
    () =>
      isDetailPage
        ? (roles.find(
            (item) => item.id === roleId,
          ) as RoleWithPermissions | undefined)
        : undefined,
    [roles, roleId, isDetailPage],
  );

  const [values, setValues] = useState<RoleValues>(getEmptyValues);
  const [errors, setErrors] = useState<RoleErrors>({
    code: "",
    name: "",
  });

  // Dong bo form khi mo vai tro khac hoac vao trang them moi.
  useEffect(() => {
    if (role) {
      setValues(getRoleValues(role));
    } else if (!isDetailPage) {
      setValues(getEmptyValues());
    }

    setErrors({ code: "", name: "" });
  }, [role, isDetailPage]);

  // Cap nhat thong tin co ban cua vai tro.
  const updateField = (field: "code" | "name", value: string) => {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: value.trim()
        ? ""
        : field === "code"
          ? "Vui lòng nhập mã vai trò"
          : "Vui lòng nhập tên vai trò",
    }));
  };

  // Chon hoac bo chon toan bo quyen trong mot nhom.
  const handleToggleAll = (groupId: number, checked: boolean) => {
    if (readOnly) return;

    setValues((current) => ({
      ...current,
      permissionGroups: current.permissionGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              selectedPermissions: checked
                ? [...group.permissions]
                : [],
            }
          : group,
      ),
    }));
  };

  // Cap nhat mot quyen cu the trong nhom.
  const handleTogglePermission = (
    groupId: number,
    permission: string,
    checked: boolean,
  ) => {
    if (readOnly) return;

    setValues((current) => ({
      ...current,
      permissionGroups: current.permissionGroups.map((group) => {
        if (group.id !== groupId) return group;

        const selectedPermissions = checked
          ? group.selectedPermissions.includes(permission)
            ? group.selectedPermissions
            : [...group.selectedPermissions, permission]
          : group.selectedPermissions.filter(
              (item) => item !== permission,
            );

        return {
          ...group,
          selectedPermissions,
        };
      }),
    }));
  };

  // Them mot nhom chuc nang moi.
  const handleAddGroup = () => {
    if (readOnly) return;

    setValues((current) => {
      const nextId =
        Math.max(
          0,
          ...current.permissionGroups.map((group) => group.id),
        ) + 1;

      return {
        ...current,
        permissionGroups: [
          ...current.permissionGroups,
          {
            id: nextId,
            name: `Nhóm chức năng ${nextId}`,
            permissions: [
              `Chức năng ${nextId}.1`,
              `Chức năng ${nextId}.2`,
              `Chức năng ${nextId}.3`,
              `Chức năng ${nextId}.4`,
            ],
            selectedPermissions: [],
          },
        ],
      };
    });
  };

  // Chuyen sang trang chinh sua va xoa loi cu.
  const handleEdit = () => {
    if (!id) return;

    setErrors({ code: "", name: "" });
    navigate(`/settings/users/roles/${id}/edit`);
  };

  // Huy chinh sua va khoi phuc du lieu ban dau.
  const handleCancel = () => {
    if (isDetailPage && role && id) {
      setValues(getRoleValues(role));
      setErrors({ code: "", name: "" });

      navigate(`/settings/users/roles/${id}`);
      return;
    }

    navigate("/settings/users");
  };

  // Kiem tra thong tin bat buoc truoc khi luu.
  const validate = () => {
    const nextErrors: RoleErrors = {
      code: values.code.trim() ? "" : "Vui lòng nhập mã vai trò",
      name: values.name.trim() ? "" : "Vui lòng nhập tên vai trò",
    };

    setErrors(nextErrors);

    return !nextErrors.code && !nextErrors.name;
  };

  // Kiem tra tung truong khi nhan Enter.
  const validateField = (field: string): boolean => {
    if (field !== "name" && field !== "code") return true;

    const value = values[field];
    const error = value.trim()
      ? ""
      : field === "name"
        ? "Vui lòng nhập tên vai trò"
        : "Vui lòng nhập mã vai trò";

    setErrors((current) => ({
      ...current,
      [field]: error,
    }));

    return !error;
  };

  // Luu vai tro moi hoac cap nhat vai tro hien tai.
  const handleSubmit = () => {
    if (readOnly || !validate()) return;

    const savedPermissionGroups = clonePermissionGroups(
      values.permissionGroups,
    );

    if (isDetailPage && role && id) {
      const updatedRole: RoleWithPermissions = {
        ...role,
        code: values.code.trim(),
        name: values.name.trim(),
        permissionGroups: savedPermissionGroups,
      };

      setRoles((currentRoles) =>
        currentRoles.map((item) =>
          item.id === role.id ? updatedRole : item,
        ),
      );

      setValues({
        code: values.code.trim(),
        name: values.name.trim(),
        permissionGroups: savedPermissionGroups,
      });
      setErrors({ code: "", name: "" });

      navigate(`/settings/users/roles/${id}`);
      return;
    }

    const newRole: RoleWithPermissions = {
      id: Math.max(0, ...roles.map((item) => item.id)) + 1,
      code: values.code.trim(),
      name: values.name.trim(),
      permissionGroups: savedPermissionGroups,
    };

    setRoles((currentRoles) => [...currentRoles, newRole]);

    navigate("/settings/users");
  };

  // Xu ly Enter va phim mui ten cho cac truong trong form.
  const handleKeyDown = createFormKeyDown({
    validateField: (field) => validateField(field),
  });

  // Dieu huong giua cac checkbox va xu ly Enter tai checkbox cuoi.
  const handleFormKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    handleKeyDown(event);

    if (
      event.defaultPrevented ||
      event.key !== "Enter" ||
      !(event.target instanceof HTMLInputElement) ||
      event.target.type !== "checkbox"
    ) {
      return;
    }

    const currentGroup = event.target.closest("[data-checkbox-group]");
    if (!currentGroup) return;

    const checkboxes = Array.from(
      currentGroup.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]:not(:disabled)',
      ),
    );

    const lastCheckbox = checkboxes[checkboxes.length - 1];

    if (event.target === lastCheckbox) {
      event.preventDefault();
      handleSubmit();
    }
  };

  if (isDetailPage && !role) {
    return (
      <div className={styles.page}>
        <p>Không tìm thấy vai trò.</p>

        <div className={styles.footer}>
          <Button
            text="Đóng"
            primary={false}
            hover
            onClick={() => navigate("/settings/users")}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <form
        noValidate
        onKeyDown={handleFormKeyDown}
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <div className={styles.formGrid}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Thông tin</h2>

            <div className={styles.infoBox}>
              <Input
                name="name"
                label="Tên vai trò"
                value={values.name}
                onChange={(value) => updateField("name", value)}
                placeholder="Nhập tên vai trò"
                readOnly={readOnly}
                required
                error={readOnly ? undefined : errors.name}
              />

              <Input
                name="code"
                label="Mã vai trò"
                value={values.code}
                onChange={(value) => updateField("code", value)}
                placeholder="Nhập mã vai trò"
                readOnly={readOnly}
                required
                error={readOnly ? undefined : errors.code}
              />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Phân quyền</h2>

            <div className={styles.permissionBox}>
              <div className={styles.permissionList}>
                {values.permissionGroups.map((group) => {
                  const selectedCount = group.permissions.filter(
                    (permission) =>
                      group.selectedPermissions.includes(permission),
                  ).length;

                  const isAllSelected =
                    group.permissions.length > 0 &&
                    selectedCount === group.permissions.length;

                  const isPartiallySelected =
                    selectedCount > 0 && !isAllSelected;

                  return (
                    <div
                      className={styles.permissionGroup}
                      key={group.id}
                    >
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
                            disabled={readOnly}
                            onChange={(event) =>
                              handleToggleAll(
                                group.id,
                                event.target.checked,
                              )
                            }
                          />
                        </div>

                        <div className={styles.permissionItems}>
                          {group.permissions.map((permission, index) => (
                            <Checkbox
                              key={`${group.id}-${index}`}
                              id={`group-${group.id}-permission-${index}`}
                              label={permission}
                              checked={group.selectedPermissions.includes(
                                permission,
                              )}
                              disabled={readOnly}
                              onChange={(event) =>
                                handleTogglePermission(
                                  group.id,
                                  permission,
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

              {!readOnly && (
                <button
                  type="button"
                  className={styles.addMoreBtn}
                  onClick={handleAddGroup}
                >
                  <img src={Component1} alt="" />
                  <span>Thêm nhóm chức năng</span>
                </button>
              )}
            </div>
          </section>
        </div>
      </form>

      <div className={styles.footer}>
        {isDetailPage ? (
          readOnly ? (
            <>
              <Button
                text="Đóng"
                primary={false}
                hover
                onClick={() => navigate("/settings/users")}
              />

              <Button
                text="Chỉnh sửa"
                primary
                hover
                onClick={handleEdit}
              />
            </>
          ) : (
            <>
              <Button
                text="Hủy"
                primary={false}
                hover
                onClick={handleCancel}
              />

              <Button
                text="Lưu"
                primary
                hover
                onClick={handleSubmit}
              />
            </>
          )
        ) : (
          <>
            <Button
              text="Hủy"
              primary={false}
              hover
              onClick={handleCancel}
            />

            <Button
              text="Thêm"
              primary
              hover
              onClick={handleSubmit}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default RoleForm;