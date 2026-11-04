import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Pagination from "../../../../components/Pagination/Pagination";
import Filter from "../../../../components/Filter/Filter";
import Status from "../../../../components/Status/Status";
import Table from "../../../../components/Table/Table";
import type { TableColumn } from "../../../../components/Table/Table";
import ListToolbar from "../../../../features/Customers/ListToolBar/ListToolBar";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../../../components/ConfirmModal/ConfirmModal";
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import { emptyIndividual } from "../../../../data/customers.mock";
import {
  boardTitleOptions,
  fieldOptions,
  industryOptions,
} from "../../../../data/options.mock";
import { MainContext } from "../../../../layouts/MainScreen/MainScreen";
import {
  ALL,
  filterList,
  labelOf,
  valueOf,
} from "../../../../utils/optionsCustomer";
import { downloadCsv } from "../../../../utils/downloadCsvCustomer";
import { parseCsv } from "../../../../utils/parseCsvCustomer";
import { searchItems } from "../../../../utils/search";
import {
  addIndividualCustomer,
  deleteIndividualCustomer,
  getAllIndividuals,
} from "../../../../services/apiIndividualCustomer";
import { mapApiToForm } from "../../../../utils/mapper/mapperIndividual";
import { IndividualFormValues } from "../../../../types/typesCustomer";

const PAGE_SIZE = 6;

// Tạo danh sách mục menu hành động (chi tiết, chỉnh sửa, lịch sử tài trợ, lịch sử hội phí, xóa) cho một khách hàng.
const getMenuItems = (loginCode: string): ActionMenuOption[] => [
  {
    key: "detail",
    label: "Chi tiết",
    path: `/customers/individual/${loginCode}`,
  },
  {
    key: "edit",
    label: "Chỉnh sửa",
    path: `/customers/individual/${loginCode}/edit`,
  },
  {
    key: "sponsor-history",
    label: "Lịch sử tài trợ",
    path: `/customers/individual/${loginCode}/sponsor-history`,
  },
  {
    key: "fee-history",
    label: "Lịch sử đóng hội phí",
    path: `/customers/individual/${loginCode}/fee-history`,
  },
  {
    key: "delete",
    label: "Xóa",
    danger: true,
  },
];

type IndividualRow = {
  loginCode: string;
  name: string;
  position: string;
  unit: string;
  field: string;
  boardTitle: string;
  isActive: boolean;
};

const industryFilterOptions = filterList(industryOptions);
const fieldFilterOptions = filterList(fieldOptions);
const boardTitleFilterOptions = filterList(boardTitleOptions);

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Trang danh sách khách hàng cá nhân: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const IndividualCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const [individuals, setIndividuals] = useState<IndividualFormValues[]>([]);

  const [industry, setIndustry] = useState(ALL);
  const [field, setField] = useState(ALL);
  const [boardTitle, setBoardTitle] = useState(ALL);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [deleteCode, setDeleteCode] = useState<string | null>(null);

  // Tải danh sách khách hàng cá nhân từ API
  const getListIndividuals = useCallback(async () => {
    try {
      const list = await getAllIndividuals();
      const result: IndividualFormValues[] = list.map((item: any) =>
        mapApiToForm(item)
      );
      setIndividuals(result);
    } catch (error) {
      console.error("Lỗi lấy danh sách khách hàng cá nhân:", error);
    }
  }, []);

  useEffect(() => {
    getListIndividuals();
  }, [getListIndividuals]);

  // Lọc và tìm kiếm dữ liệu
  const rows = useMemo<IndividualRow[]>(() => {
    const filtered = individuals
      .map((c) => ({
        c,
        industryLabel: labelOf(industryOptions, c.industry),
        fieldLabel: labelOf(fieldOptions, c.field),
        boardTitleLabel:
          c.isBoard === "yes" ? labelOf(boardTitleOptions, c.boardTitle) : "",
      }))
      .filter(
        ({ industryLabel, fieldLabel, boardTitleLabel }) =>
          (industry === ALL || industryLabel === industry) &&
          (field === ALL || fieldLabel === field) &&
          (boardTitle === ALL || boardTitleLabel === boardTitle)
      );

    return searchItems(filtered, keyword, ({ c }) => [
      c.loginCode,
      c.fullName,
      c.email,
      c.phone,
    ]).map(({ c, fieldLabel, boardTitleLabel }) => ({
      loginCode: c.loginCode,
      name: c.fullName,
      position: c.position,
      unit: c.unit,
      field: fieldLabel,
      boardTitle: boardTitleLabel,
      isActive: Boolean(c.isActive),
    }));
  }, [individuals, industry, field, boardTitle, keyword]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Xóa khách hàng cá nhân
  const handleConfirmDelete = async () => {
    if (!deleteCode) return;
    try {
      await deleteIndividualCustomer(deleteCode);
      alert("Xóa khách hàng thành công!");
      await getListIndividuals();
    } catch (err: any) {
      console.error("Lỗi xóa khách hàng cá nhân:", err);
      alert(`Xóa thất bại: ${err?.message || err}`);
    } finally {
      setDeleteCode(null);
    }
  };

  // Nhập khách hàng từ file CSV
  const importCsv = useCallback(
    async (file: File) => {
      try {
        const [, ...dataRows] = parseCsv(await file.text()); // bỏ dòng tiêu đề
        if (dataRows.length === 0) {
          alert("File CSV không có dữ liệu!");
          return;
        }

        const existingCodes = new Set(individuals.map((c) => c.loginCode));
        let added = 0;
        for (const cols of dataRows) {
          const [
            ,
            code = "",
            fullName = "",
            position = "",
            unit = "",
            fieldLabel = "",
            boardTitleLabel = "",
            status = "",
          ] = cols.map((c) => c.trim());

          if (!code || !fullName || existingCodes.has(code)) continue;

          const boardTitle = valueOf(boardTitleOptions, boardTitleLabel);
          const newCustomer: IndividualFormValues = {
            ...emptyIndividual(),
            loginCode: code,
            fullName,
            position,
            unit,
            field: valueOf(fieldOptions, fieldLabel),
            isBoard: boardTitle ? "yes" : "no",
            boardTitle,
            isActive: status !== statusText(false),
          };

          try {
            await addIndividualCustomer(newCustomer);
            existingCodes.add(code);
            added++;
          } catch (e) {
            console.error("Lỗi thêm:", e);
          }
        }

        await getListIndividuals();
        setPage(1);
        alert(`Đã nhập ${added}/${dataRows.length} dòng.`);
      } catch (err) {
        console.error("Lỗi import CSV:", err);
        alert("Không thể đọc file CSV!");
      }
    },
    [individuals, getListIndividuals]
  );

  // Đăng ký các nút thao tác trên thanh tiêu đề (thêm, nhập CSV, xuất CSV) và gỡ khi rời trang.
  useEffect(() => {
    setActions([
      {
        type: "add",
        onClick: () => navigate("/customers/individual/new"),
      },
      {
        type: "upload",
        onFileSelect: importCsv,
      },
      {
        type: "export",
        onClick: () =>
          downloadCsv("khach-hang-ca-nhan.csv", [
            [
              "STT",
              "Mã Khách hàng",
              "Họ và tên",
              "Chức vụ",
              "Đơn vị",
              "Lĩnh vực",
              "Chức danh BCH",
              "Tình trạng hoạt động",
            ],
            ...rows.map((r, index) => [
              String(index + 1),
              r.loginCode,
              r.name,
              r.position,
              r.unit,
              r.field,
              r.boardTitle,
              statusText(r.isActive),
            ]),
          ]),
      },
    ]);
    return () => setActions([]);
  }, [setActions, navigate, rows, importCsv]);

  // Tạo hàm xử lý đổi bộ lọc: cập nhật giá trị lọc và quay về trang 1.
  const onFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  const columns: TableColumn<IndividualRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "calc(58px * var(--s))",
      align: "center",
      render: (_value, _record, index) => (page - 1) * PAGE_SIZE + index + 1,
    },
    {
      key: "loginCode",
      title: "Mã Khách hàng",
      dataIndex: "loginCode",
      width: "calc(140px * var(--s))",
      align: "center",
    },
    { key: "name", title: "Họ và tên", dataIndex: "name" },
    { key: "position", title: "Chức vụ", dataIndex: "position" },
    { key: "unit", title: "Đơn vị", dataIndex: "unit" },
    { key: "field", title: "Lĩnh vực", dataIndex: "field" },
    { key: "boardTitle", title: "Chức danh BCH", dataIndex: "boardTitle" },
    {
      key: "status",
      title: "Tình trạng hoạt động",
      width: "calc(185px * var(--s))",
      render: (_value, record) => (
        <Status
          status={record.isActive ? "success" : "error"}
          text={statusText(record.isActive)}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "calc(175px * var(--s))",
      align: "center",
      render: (_value, record) => (
        <ActionMenu
          variant="secondary"
          items={getMenuItems(record.loginCode)}
          onSelect={(key) => {
            if (key === "delete") {
              setDeleteCode(record.loginCode);
            }
          }}
        />
      ),
    },
  ];

  return (
    <>
      <div className="frame">
        <ListToolbar
          keyword={keyword}
          onKeywordChange={(value) => {
            setKeyword(value);
            setPage(1);
          }}
        >
          <Filter
            label="Ngành nghề"
            filters={industryFilterOptions}
            value={industry}
            onChange={onFilter(setIndustry)}
          />
          <Filter
            label="Lĩnh vực"
            filters={fieldFilterOptions}
            value={field}
            onChange={onFilter(setField)}
          />
          <Filter
            label="Chức danh BCH"
            filters={boardTitleFilterOptions}
            value={boardTitle}
            onChange={onFilter(setBoardTitle)}
          />
        </ListToolbar>
        <Table<IndividualRow>
          columns={columns}
          data={pageRows}
          rowKey="loginCode"
        />
      </div>

      <div>
        <Pagination
          total={rows.length}
          currentPage={page}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </div>

      <ConfirmModal
        open={Boolean(deleteCode)}
        type="danger"
        message={`Bạn có chắc chắn muốn xóa khách hàng "${deleteCode}" không?`}
        onCancel={() => setDeleteCode(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
};

export default IndividualCustomer;
