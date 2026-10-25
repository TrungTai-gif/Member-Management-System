import React, {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Pagination from "../../../../components/Pagination/Pagination";
import Filter from "../../../../components/Filter/Filter";
import Status from "../../../../components/Status/Status";
import Table from "../../../../components/Table/Table";
import type { TableColumn } from "../../../../components/Table/Table";
import ListToolbar from "../../../../features/customers/ListToolBar/ListToolBar";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import {
  getCustomersState,
  subscribeCustomers,
  addIndividuals,
  emptyIndividual,
} from "../../../../data/customers.mock";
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

const PAGE_SIZE = 6;

// Tạo danh sách mục menu hành động (chi tiết, chỉnh sửa, lịch sử tài trợ, lịch sử hội phí) cho một khách hàng.
const getMenuItems = (id: string): ActionMenuOption[] => [
  { key: "detail", label: "Chi tiết", path: `/customers/individual/${id}` },
  { key: "edit", label: "Chỉnh sửa", path: `/customers/individual/${id}/edit` },
  {
    key: "sponsor-history",
    label: "Lịch sử tài trợ",
    path: `/customers/individual/${id}/sponsor-history`,
  },
  {
    key: "fee-history",
    label: "Lịch sử đóng hội phí",
    path: `/customers/individual/${id}/fee-history`,
  },
];

type IndividualRow = {
  id: string;
  code: string;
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
  const { individuals } = useSyncExternalStore(
    subscribeCustomers,
    getCustomersState,
  );

  const [industry, setIndustry] = useState(ALL);
  const [field, setField] = useState(ALL);
  const [boardTitle, setBoardTitle] = useState(ALL);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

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
          (boardTitle === ALL || boardTitleLabel === boardTitle),
      );

    return searchItems(filtered, keyword, ({ c }) => [
      c.loginCode,
      c.fullName,
      c.email,
      c.phone,
    ]).map(({ c, fieldLabel, boardTitleLabel }) => ({
      id: c.id,
      code: c.loginCode,
      name: c.fullName,
      position: c.position,
      unit: c.unit,
      field: fieldLabel,
      boardTitle: boardTitleLabel,
      isActive: c.isActive,
    }));
  }, [individuals, industry, field, boardTitle, keyword]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Nhập khách hàng từ file CSV: bỏ dòng thiếu mã/tên hoặc trùng mã, thêm các dòng hợp lệ và báo kết quả.
  const importCsv = async (file: File) => {
    const [, ...dataRows] = parseCsv(await file.text()); // bỏ dòng tiêu đề

    const existingCodes = new Set(individuals.map((c) => c.loginCode));
    const list = dataRows
      .map((cols) => {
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

        const boardTitle = valueOf(boardTitleOptions, boardTitleLabel);

        return {
          ...emptyIndividual(),
          loginCode: code,
          fullName,
          position,
          unit,
          field: valueOf(fieldOptions, fieldLabel),
          isBoard: boardTitle ? ("yes" as const) : ("no" as const),
          boardTitle,
          isActive: status !== statusText(false),
        };
      })
      // bỏ dòng thiếu mã/tên và dòng trùng mã đã có
      .filter(
        (v) => v.loginCode && v.fullName && !existingCodes.has(v.loginCode),
      );

    const added = addIndividuals(list);
    setPage(1);
    alert(`Đã nhập ${added}/${dataRows.length} dòng.`);
  };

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
              r.code,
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
  }, [setActions, navigate, rows, individuals]);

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
      key: "code",
      title: "Mã Khách hàng",
      dataIndex: "code",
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
        <ActionMenu variant="secondary" items={getMenuItems(record.id)} />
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
        <Table<IndividualRow> columns={columns} data={pageRows} rowKey="id" />
      </div>

      <div>
        <Pagination
          total={rows.length}
          currentPage={page}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </div>
    </>
  );
};

export default IndividualCustomer;
