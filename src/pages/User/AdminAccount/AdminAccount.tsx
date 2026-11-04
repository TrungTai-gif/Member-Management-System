import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import type { UserPageContext } from "../User";
import type { AdminAccount as AdminAccountModel } from "../../../types/typesAdminAccount";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Filter from "../../../components/Filter/Filter";
import Status from "../../../components/Status/Status";
import ListToolbar from "../../../features/Customers/ListToolBar/ListToolBar";

import { searchItems } from "../../../utils/search";

import styles from "./AdminAccount.module.css";

import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

const PAGE_SIZE = 6;

const STATUS_OPTIONS = ["Tất cả", "Đang hoạt động", "Ngưng hoạt động"];

const ROLE_OPTIONS = ["Tất cả", "Vai trò 2", "Vai trò 3"];

function AdminAccount() {
  const navigate = useNavigate();

  const { accounts, setAccounts } = useOutletContext<UserPageContext>();

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [roleFilter, setRoleFilter] = useState("Tất cả");

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedAccount, setSelectedAccount] =
    useState<AdminAccountModel | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const filteredAccounts = useMemo(() => {
    const searchedAccounts = searchItems(accounts, keyword, (account) => [
      account.username,
      account.fullName,
      account.phone,
      account.role,
    ]);

    return searchedAccounts.filter((account) => {
      const matchesStatus =
        statusFilter === "Tất cả" ||
        (statusFilter === "Đang hoạt động" && account.isActive) ||
        (statusFilter === "Ngưng hoạt động" && !account.isActive);

      const matchesRole =
        roleFilter === "Tất cả" || account.role === roleFilter;

      return matchesStatus && matchesRole;
    });
  }, [accounts, keyword, statusFilter, roleFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAccounts.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedAccounts = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;

    return filteredAccounts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredAccounts, safePage]);

  const handleSearch = (value: string) => {
    setKeyword(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleRoleChange = (value: string) => {
    setRoleFilter(value);
    setCurrentPage(1);
  };

  const handleDeleteClick = (account: AdminAccountModel) => {
    setSelectedAccount(account);
    setShowDeleteModal(true);
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setSelectedAccount(null);
  };

  const handleDeleteConfirm = () => {
    if (!selectedAccount) return;

    const deletedId = selectedAccount.id;

    setAccounts((currentAccounts) =>
      currentAccounts.filter((account) => account.id !== deletedId)
    );

    setShowDeleteModal(false);
    setSelectedAccount(null);

    const remainingCount = filteredAccounts.filter(
      (account) => account.id !== deletedId
    ).length;

    const nextTotalPages = Math.max(1, Math.ceil(remainingCount / PAGE_SIZE));

    setCurrentPage((page) => Math.min(page, nextTotalPages));
  };

  const columns: TableColumn<AdminAccountModel>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, account) =>
        filteredAccounts.findIndex((item) => item.id === account.id) + 1,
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
          <button
            type="button"
            className={styles.iconButton}
            aria-label={`Xem tài khoản ${account.username}`}
            title="Chi tiết"
            onClick={() => navigate(`/settings/users/accounts/${account.id}`)}
          >
            <img src={infoIcon} alt="" />
          </button>

          {account.isActive ? (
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
        <ListToolbar
          keyword={keyword}
          onKeywordChange={handleSearch}
          searchLabel="Từ khóa"
          searchPosition="right"
        >
          <Filter
            label="Trạng thái hoạt động"
            filters={STATUS_OPTIONS}
            value={statusFilter}
            onChange={handleStatusChange}
          />

          <Filter
            label="Vai trò"
            filters={ROLE_OPTIONS}
            value={roleFilter}
            onChange={handleRoleChange}
          />
        </ListToolbar>

        <Table<AdminAccountModel>
          columns={columns}
          data={paginatedAccounts}
          rowKey="id"
        />
      </div>

      <Pagination
        total={filteredAccounts.length}
        currentPage={safePage}
        pageSize={PAGE_SIZE}
        onChange={setCurrentPage}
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
