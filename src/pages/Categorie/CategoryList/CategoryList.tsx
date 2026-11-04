import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Pagination from "../../../components/Pagination/Pagination";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import ListToolbar from "../../../features/Customers/ListToolBar/ListToolBar";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../../utils/search";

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
  setItems: React.Dispatch<React.SetStateAction<CategoryItem[]>>;
  itemName: string;
  addPath: string;
  detailPath: (id: string) => string;
  searchPlaceholder: string;
  codeTitle: string;
  nameTitle: string;
  pageSize?: number;
};

function CategoryList({
  items,
  setItems,
  itemName,
  addPath,
  detailPath,
  searchPlaceholder,
  codeTitle,
  nameTitle,
  pageSize = 4,
}: CategoryListProps) {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<CategoryItem | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Dang ky nut them moi theo tung danh muc
  useEffect(() => {
    setActions([
      {
        type: "add",
        text: `Thêm ${itemName}`,
        onClick: () => navigate(addPath),
      },
    ]);

    return () => {
      setActions([]);
    };
  }, [setActions, navigate, addPath, itemName]);

  // Tim kiem theo ma, ten va mo ta
  const filteredItems = useMemo(
    () =>
      searchItems(items, keyword, (item) => [
        item.code,
        item.name,
        item.description,
      ]),
    [items, keyword]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / pageSize)
  );

  const safePage = Math.min(currentPage, totalPages);

  // Lay du lieu cua trang hien tai
  const paginatedItems = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, safePage, pageSize]);

  // Cap nhat tu khoa va quay ve trang dau
  const handleSearch = (value: string) => {
    setKeyword(value);
    setCurrentPage(1);
  };

  // Mo hop thoai xac nhan xoa
  const handleDeleteClick = (item: CategoryItem) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  // Xoa du lieu va cap nhat trang hien tai
  const handleDeleteConfirm = () => {
    if (!selectedItem) return;

    const selectedId = selectedItem.id;

    setItems((currentItems) =>
      currentItems.filter((item) => item.id !== selectedId)
    );

    const remainingCount = filteredItems.length - 1;
    const nextTotalPages = Math.max(
      1,
      Math.ceil(remainingCount / pageSize)
    );

    setCurrentPage((page) => Math.min(page, nextTotalPages));
    setShowDeleteModal(false);
    setSelectedItem(null);
  };

  // Khai bao cac cot bang dung chung
  const columns: TableColumn<CategoryItem>[] = [
    {
      key: "index",
      title: "STT",
      width: "7%",
      align: "center",
      render: (_value, item) =>
        filteredItems.findIndex((entry) => entry.id === item.id) + 1,
    },
    {
      key: "code",
      title: codeTitle,
      dataIndex: "code",
      width: "25%",
      align: "center",
    },
    {
      key: "name",
      title: nameTitle,
      dataIndex: "name",
      width: "30%",
    },
    {
      key: "description",
      title: "Mô tả",
      dataIndex: "description",
      width: "23%",
    },
    {
      key: "actions",
      title: "Hành động",
      width: "15%",
      align: "center",
      render: (_value, item) => (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles["icon-button"]}
            aria-label={`Xem ${itemName} ${item.name}`}
            title="Chi tiết"
            onClick={() => navigate(detailPath(item.id))}
          >
            <img src={infoIcon} alt="" />
          </button>

          <button
            type="button"
            className={styles["icon-button"]}
            aria-label={`Xóa ${itemName} ${item.name}`}
            title="Xóa"
            onClick={() => handleDeleteClick(item)}
          >
            <img src={deleteIcon} alt="" />
          </button>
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
          searchLabel="Tìm kiếm"
          searchPosition="left"
          searchPlaceholder={searchPlaceholder}
        >
          <></>
        </ListToolbar>

        <Table<CategoryItem>
          columns={columns}
          data={paginatedItems}
          rowKey="id"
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
        type="warning"
        message={`Bạn có chắc chắn muốn xóa ${itemName} "${
          selectedItem?.name ?? ""
        }" không?`}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedItem(null);
        }}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}

export default CategoryList;