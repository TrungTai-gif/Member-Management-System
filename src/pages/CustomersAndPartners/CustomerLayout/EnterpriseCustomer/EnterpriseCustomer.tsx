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
import { MainContext } from "../../../../layouts/MainScreen/MainScreen";
import { emptyEnterprise } from "../../../../data/customers.mock";
import {
  addressOptions,
  fieldOptions,
  marketOptions,
  targetCustomerOptions,
} from "../../../../data/options.mock";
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
import {
  addEnterpriseCustomer,
  deleteEnterpriseCustomer,
  getAllEnterprises,
} from "../../../../services/apiEnterpriseCustomer";
import { mapApiToForm } from "../../../../utils/mapper/mapperEnterprise";
import { EnterpriseFormValues } from "../../../../types/typesCustomer";

const PAGE_SIZE = 6;

type EnterpriseRow = {
  loginCode: string;
  nameVi: string;
  field: string;
  markets: string;
  targetCustomers: string;
  isActive: boolean;
};

const fieldFilterOptions = filterList(fieldOptions);
const marketFilterOptions = filterList(marketOptions);
const targetFilterOptions = filterList(targetCustomerOptions);
const addressFilterOptions = filterList(addressOptions);

// Tạo danh sách mục menu hành động
const getMenuItems = (loginCode: string): ActionMenuOption[] => [
  {
    key: "detail",
    label: "Chi tiết",
    path: `/customers/enterprise/${loginCode}`,
  },
  {
    key: "edit",
    label: "Chỉnh sửa",
    path: `/customers/enterprise/${loginCode}/edit`,
  },
  {
    key: "sponsor-history",
    label: "Lịch sử tài trợ",
    path: `/customers/enterprise/${loginCode}/sponsor-history`,
  },
  {
    key: "fee-history",
    label: "Lịch sử đóng hội phí",
    path: `/customers/enterprise/${loginCode}/fee-history`,
  },
  {
    key: "delete",
    label: "Xóa",
    danger: true,
  },
];

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Trang danh sách khách hàng doanh nghiệp: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const EnterpriseCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const [enterprises, setEnterprises] = useState<EnterpriseFormValues[]>([]);
  // const [loading, setLoading] = useState(false);

  const [field, setField] = useState(ALL);
  const [market, setMarket] = useState(ALL);
  const [target, setTarget] = useState(ALL);
  const [address, setAddress] = useState(ALL);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [deleteCode, setDeleteCode] = useState<string | null>(null);

  // Tải danh sách khách hàng doanh nghiệp từ API
  const getListEnterprises = useCallback(async () => {
    try {
      const list = await getAllEnterprises();
      const result: EnterpriseFormValues[] = list.map((item: any) =>
        mapApiToForm(item)
      );
      setEnterprises(result);
    } catch (error) {
      console.error("Lỗi lấy danh sách doanh nghiệp:", error);
    }
  }, []);

  useEffect(() => {
    getListEnterprises();
  }, [getListEnterprises]);

  // Tạo hàm xử lý đổi bộ lọc: cập nhật giá trị lọc và quay về trang 1.
  const onFilter =
    (setter: (value: string) => void) => (value: string | string[]) => {
      setter(asString(value));
      setPage(1);
    };

  // Lọc và tìm kiếm dữ liệu
  const rows = useMemo<EnterpriseRow[]>(() => {
    const filtered = enterprises
      .map((c) => {
        const fieldLabel = labelOf(fieldOptions, c.field) || c.field || "";
        const marketLabels = (c.markets || [])
          .map((v) => labelOf(marketOptions, v) || v)
          .filter(Boolean);
        const targetLabels = (c.targetCustomers || [])
          .map((v) => labelOf(targetCustomerOptions, v) || v)
          .filter(Boolean);
        return {
          c,
          fieldLabel,
          marketLabels,
          targetLabels,
        };
      })
      .filter(({ c, fieldLabel, marketLabels, targetLabels }) => {
        const matchField = field === ALL || fieldLabel === field;
        const matchMarket =
          market === ALL ||
          marketLabels.includes(market) ||
          (marketLabels.length === 0 && market === ALL);
        const matchTarget =
          target === ALL ||
          targetLabels.includes(target) ||
          (targetLabels.length === 0 && target === ALL);
        const matchAddress =
          address === ALL ||
          (c.headOffice &&
            c.headOffice.toLowerCase().includes(address.toLowerCase()));

        return matchField && matchMarket && matchTarget && matchAddress;
      });

    return searchItems(filtered, keyword, ({ c }) => [
      c.loginCode,
      c.nameVi,
      c.email,
      c.phone,
      c.headOffice,
    ]).map(({ c, fieldLabel, marketLabels, targetLabels }) => ({
      loginCode: c.loginCode,
      nameVi: c.nameVi,
      field: fieldLabel,
      markets: marketLabels.join(", "),
      targetCustomers: targetLabels.join(", "),
      isActive: Boolean(c.isActive),
    }));
  }, [enterprises, field, market, target, address, keyword]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Xóa khách hàng doanh nghiệp
  const handleConfirmDelete = async () => {
    if (!deleteCode) return;
    try {
      await deleteEnterpriseCustomer(deleteCode);
      alert("Xóa khách hàng thành công!");
      await getListEnterprises();
    } catch (err: any) {
      console.error("Lỗi xóa doanh nghiệp:", err);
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

        const existingCodes = new Set(enterprises.map((c) => c.loginCode));
        const list: EnterpriseFormValues[] = dataRows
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
              headOffice: "Chưa cập nhật",
              phone: "0000000000",
              email: `${code.toLowerCase()}@example.com`,
              password: "Password123!",
              field: valueOf(fieldOptions, fieldLabel) || fieldLabel,
              markets: valuesOf(marketOptions, markets),
              targetCustomers: valuesOf(targetCustomerOptions, targets),
              isActive: status !== statusText(false),
            };
          })
          // bỏ dòng thiếu mã/tên và dòng trùng mã đã có
          .filter(
            (v) => v.loginCode && v.nameVi && !existingCodes.has(v.loginCode)
          );

        if (list.length === 0) {
          alert(
            "Không có dòng hợp lệ để nhập (có thể do thiếu mã/tên hoặc mã đã tồn tại)."
          );
          return;
        }

        let added = 0;
        for (const item of list) {
          try {
            await addEnterpriseCustomer(item);
            added++;
          } catch (err) {
            console.error(`Lỗi khi nhập khách hàng ${item.loginCode}:`, err);
          }
        }

        setPage(1);
        await getListEnterprises();
        alert(`Đã nhập thành công ${added}/${dataRows.length} dòng.`);
      } catch (err: any) {
        console.error("Lỗi khi đọc file CSV:", err);
        alert(`Đọc file CSV thất bại: ${err?.message || err}`);
      }
    },
    [enterprises, getListEnterprises]
  );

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
              r.loginCode,
              r.nameVi,
              r.field,
              r.markets,
              r.targetCustomers,
              statusText(r.isActive),
            ]),
          ]),
      },
    ]);
    return () => setActions([]);
  }, [setActions, navigate, rows, importCsv]);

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
      dataIndex: "loginCode",
      width: "calc(140px * var(--s))",
      align: "center",
    },
    {
      key: "name",
      title: "Tên Khách hàng",
      dataIndex: "nameVi",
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
      dataIndex: "targetCustomers",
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
        <Table<EnterpriseRow>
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

export default EnterpriseCustomer;
