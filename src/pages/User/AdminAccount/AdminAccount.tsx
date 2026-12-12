import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { AdminAccount as AdminAccountModel } from "../../../types/typesAdminAccount";
import type { Role } from "../../../types/typesRole";
import { isAbortError } from "../../../services/apiHelper";
import { getRole } from "../../../services/apiRole";
import {
  deleteAdminAccount,
  getListAdminAccount,
} from "../../../services/apiAdminAccount";
import { toast } from "../../../utils/toast";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import Status from "../../../components/Status/Status";
import Search from "../../../components/Search/Search";
import useTableParams from "../../../hooks/useTableParams";
import { usePermission } from "../../../hooks/usePermission";
import { usePageSize } from "../../../context/PageSizeContext";

import { searchItems } from "../../../utils/search";

import styles from "./AdminAccount.module.css";

import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

const STATUS_OPTIONS: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

// Thêm trường role để hiển thị tên vai trò trên bảng.
type AdminAccountRow = AdminAccountModel & {
  role?: string;
};

const formatLastAccess = (iso?: string | null): string => {
  if (!iso) return "Chưa truy cập";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Chưa truy cập";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
};

// Component quản lý danh sách tài khoản quản trị.
function AdminAccount() {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  const [accounts, setAccounts] = useState<AdminAccountModel[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedAccount, setSelectedAccount] =
    useState<AdminAccountModel | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters: {
      status: "",
      role: "",
    },
  });

  // Tải danh sách tài khoản quản trị và vai trò từ API qua AbortController.
  const fetchAccounts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const [accountList, roleList] = await Promise.all([
        getListAdminAccount({ signal }),
        getRole(signal).catch((err) => {
          if (signal?.aborted || isAbortError(err)) throw err;
          console.error("Lỗi lấy danh sách vai trò:", err);
          toast.error("Không thể tải danh sách vai trò.");
          return [];
        }),
      ]);
      if (signal?.aborted) return;
      setAccounts(
        accountList.map((acc) => ({
          id: acc.username,
          username: acc.username,
          fullName: acc.fullName,
          email: acc.email,
          phone: acc.phone,
          roleId: acc.role,
          isActive: acc.isActive,
          twoFactorEnabled: acc.twoFactorEnabled,
          lastAccess: acc.lastAccess ?? "",
          avatar: acc.avatar ?? undefined,
        })),
      );
      if (roleList.length > 0) {
        setRoles(roleList);
      }
    } catch (err) {
      if (signal?.aborted || isAbortError(err)) return;
      setAccounts([]);
      setError(true);
      console.error("Lỗi lấy danh sách tài khoản:", err);
      toast.error("Không thể tải danh sách tài khoản. Vui lòng thử lại!");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAccounts(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchAccounts]);

  // Tạo danh sách tên vai trò để lọc tài khoản.
  const roleOptions: FilterOption[] = useMemo(
    () => [
      { label: "Tất cả", value: "" },
      ...Array.from(new Set(roles.map((role) => role.name))).map((name) => ({
        label: name,
        value: name,
      })),
    ],
    [roles],
  );

  // Tìm tên vai trò theo ID của tài khoản.
  const getRoleName = useCallback(
    (roleId: number | null) => roles.find((role) => role.id === roleId)?.name,
    [roles],
  );

  // Lọc tài khoản theo từ khóa, trạng thái và vai trò.
  const filteredAccounts = useMemo(() => {
    const searchedAccounts = searchItems(accounts, search, (account) => [
      account.username,
      account.fullName,
      account.phone,
      getRoleName(account.roleId),
    ]);
    return searchedAccounts.filter((account) => {
      const matchesStatus =
        !filters.status ||
        (filters.status === "active" && account.isActive) ||
        (filters.status === "inactive" && !account.isActive);
      const matchesRole =
        !filters.role || getRoleName(account.roleId) === filters.role;
      return matchesStatus && matchesRole;
    });
  }, [accounts, search, filters.status, filters.role, getRoleName]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAccounts.length / pageSize),
  );
  const safePage = Math.min(page, totalPages);
  // Lấy danh sách tài khoản theo trang hiện tại.
  const paginatedAccounts = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredAccounts.slice(startIndex, startIndex + pageSize);
  }, [filteredAccounts, safePage, pageSize]);

  // Tạo dữ liệu hiển thị tên vai trò trên bảng.
  const tableAccounts = useMemo<AdminAccountRow[]>(
    () =>
      paginatedAccounts.map((account) => ({
        ...account,
        role: getRoleName(account.roleId),
      })),
    [paginatedAccounts, getRoleName],
  );

  // Mở hộp thoại xác nhận xóa tài khoản.
  const handleDeleteClick = (account: AdminAccountModel) => {
    setSelectedAccount(account);
    setShowDeleteModal(true);
  };

  // Đóng hộp thoại và bỏ tài khoản đang chọn.
  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setSelectedAccount(null);
  };

  // Xóa tài khoản qua API (dùng MSW khi BE chưa mở endpoint) và cập nhật trang hiện tại.
  const handleDeleteConfirm = async () => {
    if (!selectedAccount || deleting) return;
    setDeleting(true);
    const deletedUsername = selectedAccount.username;
    try {
      await deleteAdminAccount(deletedUsername);
      setAccounts((currentAccounts) =>
        currentAccounts.filter(
          (account) => account.username !== deletedUsername,
        ),
      );
      const isLastItemOnPage = paginatedAccounts.length === 1 && page > 1;
      if (isLastItemOnPage) {
        setPage(page - 1);
      }
    } catch (err) {
      console.error("Lỗi xóa tài khoản:", err);
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
      setSelectedAccount(null);
    }
  };

  const columns: TableColumn<AdminAccountRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _account, index) =>
        (safePage - 1) * pageSize + (index ?? 0) + 1,
    },
    {
      key: "username",
      title: "Tên đăng nhập",
      dataIndex: "username",
      width: "15%",
    },
    {
      key: "fullName",
      title: "Tên người dùng",
      dataIndex: "fullName",
      width: "15%",
    },
    {
      key: "email",
      title: "Email",
      width: "16%",
      render: (_value, account) =>
        account.email && account.email !== account.username
          ? account.email
          : "—",
    },
    {
      key: "phone",
      title: "Số điện thoại",
      dataIndex: "phone",
      width: "12%",
    },
    {
      key: "role",
      title: "Vai trò",
      dataIndex: "role",
      width: "12%",
    },
    {
      key: "lastAccess",
      title: "Truy cập cuối",
      width: "13%",
      render: (_value, account) => formatLastAccess(account.lastAccess),
    },
    {
      key: "status",
      title: "Tình trạng hoạt động",
      width: "12%",
      render: (_value, account) => (
        <Status
          text={account.isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
          status={account.isActive ? "success" : "error"}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "5%",
      align: "center",
      render: (_value, account) => (
        <div className={styles.actions}>
          {hasPermission("14.1") && (
            <button
              type="button"
              className={styles.iconButton}
              aria-label={`Xem tài khoản ${account.username}`}
              title="Chi tiết"
              onClick={() =>
                navigate(
                  `/settings/users/accounts/${encodeURIComponent(
                    account.username,
                  )}`,
                )
              }
            >
              <img src={infoIcon} alt="" />
            </button>
          )}

          {account.isActive || !hasPermission("14.2") ? (
            <span className={styles.iconPlaceholder} aria-hidden="true" />
          ) : (
            <button
              type="button"
              className={styles.iconButton}
              disabled={deleting}
              aria-label={`Xóa tài khoản ${account.username}`}
              title="Xóa"
              onClick={() => handleDeleteClick(account)}
            >
              <img src={deleteIcon} alt="" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const activeFilters: ActiveFilterChip[] = [];
  if (filters.status) {
    activeFilters.push({
      key: "status",
      label: "Trạng thái hoạt động",
      valueLabel:
        STATUS_OPTIONS.find((opt) => opt.value === filters.status)?.label ||
        filters.status,
      onRemove: () => setFilter("status", ""),
    });
  }
  if (filters.role) {
    activeFilters.push({
      key: "role",
      label: "Vai trò",
      valueLabel:
        roleOptions.find((opt) => opt.value === filters.role)?.label ||
        filters.role,
      onRemove: () => setFilter("role", ""),
    });
  }

  return (
    <>
      <div className="frame">
        <ResponsiveToolbar
          tabletLayout="grid-2"
          className={styles.toolbarArea}
          activeFilters={activeFilters}
          onClearFilters={() => setMultipleFilters({ status: "", role: "" })}
          filters={
            <>
              <Filter
                label="Trạng thái hoạt động"
                options={STATUS_OPTIONS}
                value={filters.status}
                onChange={(val) => setFilter("status", val)}
                className={styles.filterItem}
              />

              <Filter
                label="Vai trò"
                options={roleOptions}
                value={filters.role}
                onChange={(val) => setFilter("role", val)}
                className={styles.filterItem}
              />
            </>
          }
          search={
            <Search
              className={styles.searchBox}
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Từ khóa"
            />
          }
        />

        <Table<AdminAccountRow>
          columns={columns}
          data={loading ? [] : tableAccounts}
          rowKey="username"
          loading={loading}
          error={error}
          className={styles.table}
        />
      </div>

      <Pagination
        total={filteredAccounts.length}
        currentPage={safePage}
        pageSize={pageSize}
        onChange={setPage}
      />

      <ConfirmModal
        open={showDeleteModal}
        type="warning"
        message={`Bạn có chắc chắn muốn xóa tài khoản "${
          selectedAccount?.username ?? ""
        }" không?`}
        onCancel={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
      />
    </>
  );
}

export default AdminAccount;
