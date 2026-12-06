import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Search from "../../../components/Search/Search";

import { searchItems } from "../../../utils/search";
import type { Role } from "../../../types/typesRole";
import { usePermission } from "../../../hooks/usePermission";
import useTableParams from "../../../hooks/useTableParams";
import { usePageSize } from "../../../context/PageSizeContext";
import { isAbortError } from "../../../services/apiHelper";
import { deleteRole, getRole } from "../../../services/apiRole";
import { toast } from "../../../utils/toast";

import styles from "./RoleManagement.module.css";

import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

// Màn hình quản lý danh sách vai trò và phân quyền.
function RoleManagement() {
  const searchId = useId();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { page, setPage, search, searchInput, setSearchInput } =
    useTableParams();

  // Tải danh sách vai trò từ hệ thống qua API.
  const fetchRoles = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const data = await getRole(signal);
      if (signal?.aborted) return;
      setRoles(data);
    } catch (err) {
      if (signal?.aborted || isAbortError(err)) return;
      setRoles([]);
      setError(true);
      console.error("Lỗi lấy danh sách vai trò:", err);
      toast.error("Không thể tải danh sách vai trò. Vui lòng thử lại!");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchRoles(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchRoles]);

  // Tìm theo mã và tên vai trò, không phân biệt dấu tiếng Việt.
  const filteredRoles = useMemo(
    () => searchItems(roles, search, (role) => [role.code, role.name]),
    [roles, search],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const safePage = Math.min(page, totalPages);

  // Lấy tối đa số dòng cho trang hiện tại.
  const paginatedRoles = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredRoles.slice(startIndex, startIndex + pageSize);
  }, [filteredRoles, safePage, pageSize]);

  // Mở modal xác nhận xóa vai trò.
  const handleDeleteClick = (role: Role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  // Xác nhận xóa vai trò qua API và cập nhật lại danh sách, phân trang.
  const handleDeleteConfirm = async () => {
    if (!selectedRole || deleting) return;
    setDeleting(true);

    try {
      await deleteRole(selectedRole.id);
      setRoles((currentRoles) =>
        currentRoles.filter((role) => role.id !== selectedRole.id),
      );

      // Nếu xóa phần tử cuối cùng của trang thì lùi về trang trước
      const isLastItemOnPage = paginatedRoles.length === 1 && page > 1;
      if (isLastItemOnPage) {
        setPage(page - 1);
      }
    } catch (err) {
      console.error("Lỗi xóa vai trò:", err);
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
      setSelectedRole(null);
    }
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
              disabled={deleting}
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
            <label className={styles.searchLabel} htmlFor={searchId}>
              Tìm kiếm
            </label>

            <Search
              id={searchId}
              className={styles.searchBox}
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Từ khóa"
            />
          </div>
        </div>

        {/* Bảng danh sách vai trò */}
        <div className={styles.tableBox}>
          <Table<Role>
            columns={columns}
            data={loading ? [] : paginatedRoles}
            rowKey="id"
            className={styles.table}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {/* Phân trang */}
      <Pagination
        total={filteredRoles.length}
        currentPage={safePage}
        pageSize={pageSize}
        onChange={setPage}
      />

      {/* Modal xác nhận xóa */}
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
        loading={deleting}
      />
    </>
  );
}

export default RoleManagement;
