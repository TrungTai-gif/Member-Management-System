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
import { formatVietnamDateTime } from "../../../utils/date";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import Status from "../../../components/Status/Status";
import Search from "../../../components/Search/Search";
import useTableParams from "../../../hooks/useTableParams";
import { usePermission } from "../../../hooks/usePermission";

import { searchItems } from "../../../utils/search";

import styles from "./AdminAccount.module.css";

import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

const PAGE_SIZE = 6;

const STATUS_OPTIONS: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

// Thêm trường role để hiển thị tên vai trò trên bảng.
type AdminAccountRow = AdminAccountModel & {
  role?: string;
};

// Component quản lý danh sách tài khoản quản trị.
function AdminAccount() {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();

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
    Math.ceil(filteredAccounts.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  // Lấy danh sách tài khoản theo trang hiện tại.
  const paginatedAccounts = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredAccounts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredAccounts, safePage]);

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
        (safePage - 1) * PAGE_SIZE + (index ?? 0) + 1,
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
      width: "14%",
    },
    {
      key: "phone",
      title: "Số điện thoại",
      dataIndex: "phone",
      width: "13%",
    },
    {
      key: "role",
      title: "Vai trò",
      dataIndex: "role",
      width: "15%",
    },
    {
      key: "status",
      title: "Tình trạng hoạt động",
      width: "17%",
      render: (_value, account) => (
        <Status
          text={account.isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
          status={account.isActive ? "success" : "error"}
        />
      ),
    },
    {
      key: "lastAccess",
      title: "Truy cập lần cuối",
      dataIndex: "lastAccess",
      width: "15%",
      render: (val) =>
        (typeof val === "string" ? formatVietnamDateTime(val) : undefined) ||
        "Chưa có",
    },
    {
      key: "actions",
      title: "Hành động",
      width: "8%",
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

  return (
    <>
      <div className="frame">
        <div className={styles.toolbarArea}>
          <div className={styles.filters}>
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
          </div>

          <Search
            className={styles.searchBox}
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Từ khóa"
          />
        </div>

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
        pageSize={PAGE_SIZE}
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
