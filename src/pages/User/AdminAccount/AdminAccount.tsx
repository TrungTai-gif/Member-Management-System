import { useCallback, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import type { UserPageContext } from "../User";
import type { AdminAccount as AdminAccountModel } from "../../../types/typesAdminAccount";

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

// Them truong role de hien thi ten vai tro tren bang.
type AdminAccountRow = AdminAccountModel & {
  role?: string;
};

// Component quan ly danh sach tai khoan quan tri.
function AdminAccount() {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();

  const { roles, accounts, setAccounts } = useOutletContext<UserPageContext>();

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

  const [selectedAccount, setSelectedAccount] =
    useState<AdminAccountModel | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Tao danh sach ten vai tro de loc tai khoan.
  const roleOptions: FilterOption[] = useMemo(
    () => [
      { label: "Tất cả", value: "" },
      ...Array.from(new Set(roles.map((role) => role.name))).map((name) => ({
        label: name,
        value: name,
      })),
    ],
    [roles]
  );

  // Tim ten vai tro theo ID cua tai khoan.
  const getRoleName = useCallback(
    (roleId: number | null) => roles.find((role) => role.id === roleId)?.name,
    [roles]
  );

  // Loc tai khoan theo tu khoa, trang thai va vai tro.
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

  // Lay danh sach tai khoan theo trang hien tai.
  const paginatedAccounts = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;

    return filteredAccounts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredAccounts, safePage]);

  // Tao du lieu hien thi ten vai tro tren bang.
  const tableAccounts = useMemo<AdminAccountRow[]>(
    () =>
      paginatedAccounts.map((account) => ({
        ...account,
        role: getRoleName(account.roleId),
      })),
    [paginatedAccounts, getRoleName],
  );

  // Mo hop thoai xac nhan xoa tai khoan.
  const handleDeleteClick = (account: AdminAccountModel) => {
    setSelectedAccount(account);
    setShowDeleteModal(true);
  };

  // Dong hop thoai va bo tai khoan dang chon.
  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setSelectedAccount(null);
  };

  // Xoa tai khoan va cap nhat trang hien tai.
  const handleDeleteConfirm = () => {
    if (!selectedAccount) return;

    const deletedId = selectedAccount.id;

    setAccounts((currentAccounts) =>
      currentAccounts.filter((account) => account.id !== deletedId),
    );

    setShowDeleteModal(false);
    setSelectedAccount(null);

    const remainingCount = filteredAccounts.filter(
      (account) => account.id !== deletedId,
    ).length;

    const nextTotalPages = Math.max(1, Math.ceil(remainingCount / PAGE_SIZE));

    setPage(Math.min(page, nextTotalPages));
  };

  const columns: TableColumn<AdminAccountRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _account, index) =>
        (safePage - 1) * PAGE_SIZE + index + 1,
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
              onClick={() => navigate(`/settings/users/accounts/${account.id}`)}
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
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Từ khóa"
          />
        </div>

        <Table<AdminAccountRow>
          columns={columns}
          data={tableAccounts}
          rowKey="id"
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
      />
    </>
  );
}

export default AdminAccount;
