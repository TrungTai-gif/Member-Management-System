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
  addEnterprises,
  emptyEnterprise,
} from "../../../../data/customers.mock";
import {
  addressOptions,
  fieldOptions,
  marketOptions,
  targetCustomerOptions,
} from "../../../../data/options.mock";
import { MainContext } from "../../../../layouts/MainScreen/MainScreen";
import { asString } from "../../../../utils/formatCustomer";

import {
  ALL,
  filterList,
  labelOf,
  valueOf,
  valuesOf,
} from "../../../../utils/optionsCustomer";
import { downloadCsv } from "../../../../utils/downloadCsvCustomer";
import { parseCsv } from "../../../../utils/parseCsvCustomer";
import { searchItems } from "../../../../utils/search";

const PAGE_SIZE = 6;

type EnterpriseRow = {
  id: string;
  code: string;
  name: string;
  field: string;
  markets: string;
  targets: string;
  isActive: boolean;
};

const fieldFilterOptions = filterList(fieldOptions);
const marketFilterOptions = filterList(marketOptions);
const targetFilterOptions = filterList(targetCustomerOptions);
const addressFilterOptions = filterList(addressOptions);

// Tạo danh sách mục menu hành động (chi tiết, chỉnh sửa, lịch sử tài trợ, lịch sử hội phí) cho một khách hàng.
const getMenuItems = (id: string): ActionMenuOption[] => [
  { key: "detail", label: "Chi tiết", path: `/customers/enterprise/${id}` },
  { key: "edit", label: "Chỉnh sửa", path: `/customers/enterprise/${id}/edit` },
  {
    key: "sponsor-history",
    label: "Lịch sử tài trợ",
    path: `/customers/enterprise/${id}/sponsor-history`,
  },
  {
    key: "fee-history",
    label: "Lịch sử đóng hội phí",
    path: `/customers/enterprise/${id}/fee-history`,
  },
];

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Trang danh sách khách hàng doanh nghiệp: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const EnterpriseCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { enterprises } = useSyncExternalStore(
    subscribeCustomers,
    getCustomersState,
  );

  const [field, setField] = useState(ALL);
  const [market, setMarket] = useState(ALL);
  const [target, setTarget] = useState(ALL);
  const [address, setAddress] = useState(ALL);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo<EnterpriseRow[]>(() => {
    const filtered = enterprises
      .map((c) => ({
        c,
        fieldLabel: labelOf(fieldOptions, c.field),
        marketLabels: c.markets
          .map((v) => labelOf(marketOptions, v))
          .filter(Boolean),
        targetLabels: c.targetCustomers
          .map((v) => labelOf(targetCustomerOptions, v))
          .filter(Boolean),
      }))
      .filter(
        ({ c, fieldLabel, marketLabels, targetLabels }) =>
          (field === ALL || fieldLabel === field) &&
          (market === ALL || marketLabels.includes(market)) &&
          (target === ALL || targetLabels.includes(target)) &&
          (address === ALL || c.headOffice.includes(address)),
      );

    return searchItems(filtered, keyword, ({ c }) => [
      c.loginCode,
      c.nameVi,
      c.email,
      c.phone,
    ]).map(({ c, fieldLabel, marketLabels, targetLabels }) => ({
      id: c.id,
      code: c.loginCode,
      name: c.nameVi,
      field: fieldLabel,
      markets: marketLabels.join(", "),
      targets: targetLabels.join(", "),
      isActive: c.isActive,
    }));
  }, [enterprises, field, market, target, address, keyword]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Nhập khách hàng từ file CSV: bỏ dòng thiếu mã/tên hoặc trùng mã, thêm các dòng hợp lệ và báo kết quả.
  const importCsv = async (file: File) => {
    const [, ...dataRows] = parseCsv(await file.text()); // bỏ dòng tiêu đề

    const existingCodes = new Set(enterprises.map((c) => c.loginCode));
    const list = dataRows
      .map((cols) => {
        const [
          ,
          code = "",
          name = "",
          fieldLabel = "",
          markets = "",
          targets = "",
          status = "",
        ] = cols.map((c) => c.trim());

        return {
          ...emptyEnterprise(),
          loginCode: code,
          nameVi: name,
          field: valueOf(fieldOptions, fieldLabel),
          markets: valuesOf(marketOptions, markets),
          targetCustomers: valuesOf(targetCustomerOptions, targets),
          isActive: status !== statusText(false),
        };
      })
      // bỏ dòng thiếu mã/tên và dòng trùng mã đã có
      .filter(
        (v) => v.loginCode && v.nameVi && !existingCodes.has(v.loginCode),
      );

    const added = addEnterprises(list);
    setPage(1);
    alert(`Đã nhập ${added}/${dataRows.length} dòng.`);
  };

  // Đăng ký các nút thao tác trên thanh tiêu đề (thêm, nhập CSV, xuất CSV) và gỡ khi rời trang.
  useEffect(() => {
    setActions([
      {
        type: "add",
        onClick: () => navigate("/customers/enterprise/new"),
      },
      {
        type: "upload",
        onFileSelect: importCsv,
      },
      {
        type: "export",
        onClick: () =>
          downloadCsv("khach-hang-doanh-nghiep.csv", [
            [
              "STT",
              "Mã Khách hàng",
              "Tên Khách hàng",
              "Lĩnh vực",
              "Thị trường",
              "Khách hàng mục tiêu",
              "Tình trạng hoạt động",
            ],
            ...rows.map((r, index) => [
              String(index + 1),
              r.code,
              r.name,
              r.field,
              r.markets,
              r.targets,
              statusText(r.isActive),
            ]),
          ]),
      },
    ]);
    return () => setActions([]);
  }, [setActions, navigate, rows, enterprises]);

  // Tạo hàm xử lý đổi bộ lọc: cập nhật giá trị lọc và quay về trang 1.
  const onFilter =
    (setter: (value: string) => void) => (value: string | string[]) => {
      setter(asString(value));
      setPage(1);
    };

  const columns: TableColumn<EnterpriseRow>[] = [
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
    {
      key: "name",
      title: "Tên Khách hàng",
      dataIndex: "name",
    },
    {
      key: "field",
      title: "Lĩnh vực",
      dataIndex: "field",
    },
    {
      key: "markets",
      title: "Thị trường",
      dataIndex: "markets",
    },
    {
      key: "targets",
      title: "Khách hàng mục tiêu",
      dataIndex: "targets",
    },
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
            label="Lĩnh vực"
            filters={fieldFilterOptions}
            value={field}
            onChange={onFilter(setField)}
          />
          <Filter
            label="Thị trường"
            filters={marketFilterOptions}
            value={market}
            onChange={onFilter(setMarket)}
          />
          <Filter
            label="Khách hàng mục tiêu"
            filters={targetFilterOptions}
            value={target}
            onChange={onFilter(setTarget)}
          />
          <Filter
            label="Địa chỉ"
            filters={addressFilterOptions}
            value={address}
            onChange={onFilter(setAddress)}
          />
        </ListToolbar>
        <Table<EnterpriseRow> columns={columns} data={pageRows} rowKey="id" />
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

export default EnterpriseCustomer;
