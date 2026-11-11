import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import type { UserPageContext } from "../User";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Search from "../../../components/Search/Search";

import { searchItems } from "../../../utils/search";
import type { Role } from "../../../types/typesRole";
import { usePermission } from "../../../hooks/usePermission";

import styles from "./RoleManagement.module.css";

import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

const PAGE_SIZE = 6;

function RoleManagement() {
  const navigate = useNavigate();
  const { roles, setRoles } = useOutletContext<UserPageContext>();
  const { hasPermission } = usePermission();

  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Tim theo ma va ten vai tro, khong phan biet dau tieng Viet
  const filteredRoles = useMemo(
    () => searchItems(roles, keyword, (role) => [role.code, role.name]),
    [roles, keyword],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  // Lay toi da 6 dong cho trang hien tai
  const paginatedRoles = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredRoles.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredRoles, safePage]);

  const handleSearch = (value: string) => {
    setKeyword(value);
    setCurrentPage(1);
  };

  const handleDeleteClick = (role: Role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = () => {
    if (!selectedRole) return;

    setRoles((currentRoles) =>
      currentRoles.filter((role) => role.id !== selectedRole.id),
    );

    setShowDeleteModal(false);
    setSelectedRole(null);

    // Dam bao trang hien tai van hop le sau khi xoa
    setCurrentPage((page) =>
      Math.min(
        page,
        Math.max(
          1,
          Math.ceil(
            (filteredRoles.length -
              (filteredRoles.some((role) => role.id === selectedRole.id)
                ? 1
                : 0)) /
              PAGE_SIZE,
          ),
        ),
      ),
    );
  };

  const columns: TableColumn<Role>[] = [
    {
      key: "index",
      title: "STT",
      width: "7%",
      align: "center",
      render: (_value, role) =>
        filteredRoles.findIndex((item) => item.id === role.id) + 1,
    },
    {
      key: "code",
      title: "Mã vai trò",
      dataIndex: "code",
      width: "39%",
    },
    {
      key: "name",
      title: "Tên vai trò",
      dataIndex: "name",
      width: "39%",
    },
    {
      key: "actions",
      title: "Hành động",
      width: "15%",
      align: "center",
      render: (_value, role) => (
        <div className={styles.actions}>
          {hasPermission("13.1") && (
            <button
              type="button"
              className={styles["icon-button"]}
              aria-label={`Xem vai trò ${role.name}`}
              title="Chi tiết"
              onClick={() => navigate(`/settings/users/roles/${role.id}`)}
            >
              <img src={infoIcon} alt="" />
            </button>
          )}

          {hasPermission("13.2") && (
            <button
              type="button"
              className={styles["icon-button"]}
              aria-label={`Xóa vai trò ${role.name}`}
              title="Xóa"
              onClick={() => handleDeleteClick(role)}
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
          <div className={styles.searchWrapper}>
            <label className={styles.searchLabel}>Tìm kiếm</label>

            <Search
              value={keyword}
              onChange={handleSearch}
              placeholder="Từ khóa"
            />
          </div>
        </div>

        {/* Bang danh sach vai tro */}
        <div>
          <Table<Role>
            columns={columns}
            data={paginatedRoles}
            rowKey="id"
            className={styles.table}
          />
        </div>
      </div>

      {/* Phan trang */}
      <Pagination
        total={filteredRoles.length}
        currentPage={safePage}
        pageSize={PAGE_SIZE}
        onChange={setCurrentPage}
      />

      {/* Modal xac nhan xoa */}
      <ConfirmModal
        open={showDeleteModal}
        type="warning"
        message={`Bạn có chắc chắn muốn xóa vai trò "${
          selectedRole?.name ?? ""
        }" không?`}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedRole(null);
        }}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}

export default RoleManagement;
