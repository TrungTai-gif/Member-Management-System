import { useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import Search from "../../../components/Search/Search";

import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../../utils/search";

import { useTableParams } from "../../../hooks/useTableParams";
import { usePageSize } from "../../../context/PageSizeContext";
import infoIcon from "../../../assets/icons/fi_info.svg";
import deleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

import styles from "./CategoryList.module.css";

export type CategoryItem = {
  id: string;
  code: string;
  name: string;
  description: string;
};

type CategoryListProps = {
  items: CategoryItem[];
  setItems?: React.Dispatch<React.SetStateAction<CategoryItem[]>>;
  loading?: boolean;
  error?: string | null;
  actionError?: string | null;
  submitting?: boolean;
  onRetry?: () => void;
  onDelete?: (code: string) => Promise<boolean>;
  itemName: string;
  addPath: string;
  detailPath: (id: string) => string;
  searchPlaceholder: string;
  codeTitle: string;
  nameTitle: string;
  pageSize?: number;
  canCreate?: boolean;
  canView?: boolean;
  canDelete?: boolean;
};

function CategoryList({
  items,
  setItems,
  loading = false,
  error = null,
  submitting = false,
  onDelete,
  itemName,
  addPath,
  detailPath,
  searchPlaceholder,
  codeTitle,
  nameTitle,
  pageSize: propPageSize,
  canCreate = true,
  canView = true,
  canDelete = true,
}: CategoryListProps) {
  const searchId = useId();
  const defaultPageSize = usePageSize();
  const pageSize = propPageSize ?? defaultPageSize;
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const {
    page: currentPage,
    setPage: setCurrentPage,
    search: keyword,
    searchInput,
    setSearchInput,
  } = useTableParams();
  const [selectedItem, setSelectedItem] = useState<CategoryItem | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const allowCreate = canCreate;
  const allowView = canView;
  const allowDelete = canDelete;

  useEffect(() => {
    const actions: PageAction[] = [];
    if (allowCreate) {
      actions.push({
        type: "add",
        text: `Thêm ${itemName}`,
        onClick: () => navigate(addPath),
      });
    }
    setActions(actions);

    return () => {
      setActions([]);
    };
  }, [setActions, navigate, addPath, itemName, allowCreate]);

  const filteredItems = useMemo(
    () =>
      searchItems(items, keyword, (item) => [
        item.code,
        item.name,
        item.description,
      ]),
    [items, keyword],
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (!loading && currentPage !== safePage) {
      setCurrentPage(safePage);
    }
  }, [loading, currentPage, safePage, setCurrentPage]);

  const paginatedItems = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const handleDeleteClick = (item: CategoryItem) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedItem || submitting) return;

    if (onDelete) {
      const ok = await onDelete(selectedItem.code);
      if (ok) {
        const remainingCount = filteredItems.length - 1;
        const nextTotalPages = Math.max(
          1,
          Math.ceil(remainingCount / pageSize),
        );
        const nextPage = Math.min(currentPage, nextTotalPages);
        if (nextPage !== currentPage) {
          setCurrentPage(nextPage);
        }
      }
      setShowDeleteModal(false);
      setSelectedItem(null);
      return;
    }

    if (setItems) {
      const selectedId = selectedItem.id;
      setItems((currentItems) =>
        currentItems.filter((item) => item.id !== selectedId),
      );
    }
    setShowDeleteModal(false);
    setSelectedItem(null);
  };

  const columns: TableColumn<CategoryItem>[] = [
    {
      key: "index",
      title: "STT",
      width: "12%",
      align: "center",
      render: (_value, item) =>
        filteredItems.findIndex((entry) => entry.id === item.id) + 1,
    },
    {
      key: "code",
      title: codeTitle,
      dataIndex: "code",
      width: "14%",
      align: "center",
    },
    {
      key: "name",
      title: nameTitle,
      dataIndex: "name",
      width: "26%",
    },
    {
      key: "description",
      title: "Mô tả",
      dataIndex: "description",
      width: "30%",
    },
    {
      key: "actions",
      title: "Hành động",
      width: "18%",
      align: "center",
      render: (_value, item) => (
        <div className={styles.actions}>
          {allowView && (
            <button
              type="button"
              className={styles["icon-button"]}
              disabled={submitting}
              aria-label={`Xem ${itemName} ${item.name}`}
              title="Chi tiết"
              onClick={() => navigate(detailPath(item.code))}
            >
              <img src={infoIcon} alt="" />
            </button>
          )}

          {allowDelete && (
            <button
              type="button"
              className={styles["icon-button"]}
              disabled={submitting}
              aria-label={`Xóa ${itemName} ${item.name}`}
              title="Xóa"
              onClick={() => handleDeleteClick(item)}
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
      <div className={`frame ${styles["list-frame"]}`}>
        <div className={styles["toolbar-area"]}>
          <div className={styles["search-wrapper"]}>
            <label className={styles["search-label"]} htmlFor={searchId}>
              Tìm kiếm
            </label>

            <Search
              id={searchId}
              className={styles.search}
              value={searchInput}
              onChange={setSearchInput}
              placeholder={searchPlaceholder}
            />
          </div>
        </div>

        <Table<CategoryItem>
          columns={columns}
          data={loading ? [] : paginatedItems}
          rowKey="code"
          loading={loading}
          error={Boolean(error)}
        />
      </div>

      <Pagination
        total={filteredItems.length}
        currentPage={safePage}
        pageSize={pageSize}
        onChange={setCurrentPage}
      />

      <ConfirmModal
        open={showDeleteModal}
        loading={submitting}
        type="warning"
        message={`Bạn có chắc chắn muốn xóa ${itemName} "${
          selectedItem?.name ?? ""
        }" không?`}
        onCancel={() => {
          if (!submitting) {
            setShowDeleteModal(false);
            setSelectedItem(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}

export default CategoryList;
