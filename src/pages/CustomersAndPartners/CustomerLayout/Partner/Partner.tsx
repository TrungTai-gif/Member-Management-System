import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import Filter from "../../../../components/Filter/Filter";
import Table, {
  type TableColumn,
} from "../../../../components/Table/Table";
import Pagination from "../../../../components/Pagination/Pagination";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../../../components/ConfirmModal/ConfirmModal";
import Status from "../../../../components/Status/Status";
import ListToolbar from "../../../../features/customers/ListToolBar/ListToolBar";
import Button from "../../../../components/Button/Button";

import {
  addPartner,
  deletePartner,
  getPartners,
  subscribePartners,
} from "../../../../data/partners.mock";

import type { Partner as PartnerType } from "../../../../types/typesPartner";
import type {
  MainContext,
  PageAction,
} from "../../../../layouts/MainScreen/MainScreen";

import { searchItems } from "../../../../utils/search";
import { downloadCsv } from "../../../../utils/downloadCsvCustomer";
import { parseCsv } from "../../../../utils/parseCsvCustomer";

import styles from "./Partner.module.css";

import "../../../../styles/common.css";

const PAGE_SIZE = 6;

const PARTNER_TYPE_OPTIONS = [
  "Tất cả",
  "Đối tác cá nhân",
  "Đối tác doanh nghiệp",
];

const PARTNER_CATEGORY_OPTIONS = [
  "Tất cả",
  "Việt Nam",
  "Quốc tế",
  "Không áp dụng",
];

const CSV_HEADERS = [
  "STT",
  "Mã đối tác",
  "Mã thẻ",
  "Tên đối tác",
  "Loại đối tác",
  "Phân loại",
  "Tình trạng hoạt động",
];

type PartnerRow = PartnerType & {
  categoryLabel: string;
};

type PartnerAction =
  | "detail"
  | "sponsor-history"
  | "fee-history"
  | "delete";

type PartnerCategory = PartnerType["category"];

type ImportedPartnerRow = {
  partnerCode: string;
  cardCode: string;
  name: string;
  partnerType: PartnerType["partnerType"];
  category: PartnerCategory;
  isActive: boolean;
  error?: string;
};

type CsvPartnerValues = {
  partnerCode: string;
  cardCode: string;
  name: string;
  partnerType: PartnerType["partnerType"] | null;
  category: PartnerCategory | null;
  isActive: boolean | null;
};

const getPartnerTypeLabel = (
  partnerType: PartnerType["partnerType"],
) =>
  partnerType === "individual"
    ? "Đối tác cá nhân"
    : "Đối tác doanh nghiệp";

const getCategoryLabel = (category: PartnerCategory) => {
  if (category === "vn") return "Việt Nam";
  if (category === "intl") return "Quốc tế";
  return "";
};

const getPartnerType = (
  value: string,
): CsvPartnerValues["partnerType"] => {
  if (value === "Đối tác cá nhân") return "individual";
  if (value === "Đối tác doanh nghiệp") return "company";
  return null;
};

const getPartnerCategory = (
  value: string,
): CsvPartnerValues["category"] => {
  if (value === "Việt Nam") return "vn";
  if (value === "Quốc tế") return "intl";
  if (value === "Không áp dụng" || value === "") return "";
  return null;
};

const getPartnerStatus = (value: string): boolean | null => {
  if (value === "Đang hoạt động") return true;
  if (value === "Ngưng hoạt động") return false;
  return null;
};

const Partner = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const partners = useSyncExternalStore(
    subscribePartners,
    getPartners,
    getPartners,
  );

  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("Tất cả");
  const [categoryFilter, setCategoryFilter] = useState("Tất cả");
  const [currentPage, setCurrentPage] = useState(1);

  const [importedPartners, setImportedPartners] = useState<
    ImportedPartnerRow[]
  >([]);
  const [showImportPreview, setShowImportPreview] = useState(false);

  const [selectedPartner, setSelectedPartner] =
    useState<PartnerType | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Tim kiem va loc doi tac
  const filteredPartners = useMemo(() => {
    const filtered = partners.filter((partner) => {
      const matchesType =
        typeFilter === "Tất cả" ||
        (typeFilter === "Đối tác cá nhân" &&
          partner.partnerType === "individual") ||
        (typeFilter === "Đối tác doanh nghiệp" &&
          partner.partnerType === "company");

      const matchesCategory =
        categoryFilter === "Tất cả" ||
        (categoryFilter === "Việt Nam" &&
          partner.category === "vn") ||
        (categoryFilter === "Quốc tế" &&
          partner.category === "intl") ||
        (categoryFilter === "Không áp dụng" &&
          partner.category === "");

      return matchesType && matchesCategory;
    });

    return searchItems(filtered, keyword, (partner) => [
      partner.partnerCode,
      partner.cardCode,
      partner.name,
      getPartnerTypeLabel(partner.partnerType),
      getCategoryLabel(partner.category) || "Không áp dụng",
    ]);
  }, [partners, keyword, typeFilter, categoryFilter]);

  // Dua ve trang dau khi thay doi tim kiem hoac bo loc
  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, typeFilter, categoryFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPartners.length / PAGE_SIZE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  // Du lieu hien thi tren trang hien tai
  const pagePartners = useMemo<PartnerRow[]>(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;

    return filteredPartners
      .slice(startIndex, startIndex + PAGE_SIZE)
      .map((partner) => ({
        ...partner,
        categoryLabel: getCategoryLabel(partner.category),
      }));
  }, [filteredPartners, safeCurrentPage]);

  // Xuat danh sach doi tac ra CSV
  const handleExport = () => {
    const rows = filteredPartners.map((partner, index) => [
      String(index + 1),
      partner.partnerCode,
      partner.cardCode,
      partner.name,
      getPartnerTypeLabel(partner.partnerType),
      getCategoryLabel(partner.category),
      partner.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
    ]);

    downloadCsv("danh-sach-doi-tac.csv", [CSV_HEADERS, ...rows]);
  };

  // Doc va kiem tra file CSV
  const handleUpload = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      window.alert("Vui lòng chọn file CSV.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const content = String(reader.result ?? "");
        const rows = parseCsv(content);

        if (rows.length < 2) {
          window.alert("File CSV không có dữ liệu để nhập.");
          return;
        }

        const headers = rows[0].map((header) =>
          header.trim().toLowerCase(),
        );

        const requiredHeaders = [
          "mã đối tác",
          "mã thẻ",
          "tên đối tác",
          "loại đối tác",
          "phân loại",
          "tình trạng hoạt động",
        ];

        const missingHeaders = requiredHeaders.filter(
          (header) => !headers.includes(header),
        );

        if (missingHeaders.length > 0) {
          window.alert(
            `File thiếu cột: ${missingHeaders.join(", ")}`,
          );
          return;
        }

        const headerIndexes = new Map(
          headers.map((header, index) => [header, index]),
        );

        const getValue = (row: string[], header: string) => {
          const index = headerIndexes.get(header);
          return index === undefined ? "" : (row[index] ?? "").trim();
        };

        const currentCodes = new Set(
          getPartners().map((partner) => partner.partnerCode),
        );

        // Chuyen tung dong CSV thanh du lieu doi tac
        const parsedRows: CsvPartnerValues[] = rows
          .slice(1)
          .map((row) => ({
            partnerCode: getValue(row, "mã đối tác"),
            cardCode: getValue(row, "mã thẻ"),
            name: getValue(row, "tên đối tác"),
            partnerType: getPartnerType(
              getValue(row, "loại đối tác"),
            ),
            category: getPartnerCategory(
              getValue(row, "phân loại"),
            ),
            isActive: getPartnerStatus(
              getValue(row, "tình trạng hoạt động"),
            ),
          }));

        // Dem so lan xuat hien cua tung ma trong file
        const codeCounts = new Map<string, number>();

        parsedRows.forEach(({ partnerCode }) => {
          if (partnerCode) {
            codeCounts.set(
              partnerCode,
              (codeCounts.get(partnerCode) ?? 0) + 1,
            );
          }
        });

        const validatedRows: ImportedPartnerRow[] = parsedRows.map(
          (row) => {
            let error: string | undefined;

            if (!row.partnerCode || !row.cardCode || !row.name) {
              error = "Thiếu mã đối tác, mã thẻ hoặc tên đối tác.";
            } else if (currentCodes.has(row.partnerCode)) {
              error = "Mã đối tác đã tồn tại trong danh sách.";
            } else if ((codeCounts.get(row.partnerCode) ?? 0) > 1) {
              error = "Mã đối tác bị trùng trong file CSV.";
            } else if (
              row.partnerType === null ||
              row.category === null ||
              row.isActive === null
            ) {
              error =
                "Loại đối tác, phân loại hoặc tình trạng không hợp lệ.";
            }

            return {
              partnerCode: row.partnerCode,
              cardCode: row.cardCode,
              name: row.name,
              partnerType: row.partnerType ?? "individual",
              category: row.category ?? "",
              isActive: row.isActive ?? true,
              error,
            };
          },
        );

        setImportedPartners(validatedRows);
        setShowImportPreview(true);
      } catch {
        window.alert(
          "Không thể đọc dữ liệu CSV. Vui lòng kiểm tra lại file.",
        );
      }
    };

    reader.onerror = () => {
      window.alert("Không thể đọc file. Vui lòng thử lại.");
    };

    reader.readAsText(file, "UTF-8");
  };

  // Chi nhap cac dong hop le khi nguoi dung xac nhan
  const handleConfirmImport = () => {
    const validRows = importedPartners.filter((row) => !row.error);

    if (validRows.length === 0) {
      window.alert("Không có dòng dữ liệu hợp lệ để nhập.");
      return;
    }

    // Kiem tra lai ma de tranh trung voi du lieu moi duoc them
    const currentCodes = new Set(
      getPartners().map((partner) => partner.partnerCode),
    );

    const rowsToImport = validRows.filter(
      (row) => !currentCodes.has(row.partnerCode),
    );

    if (rowsToImport.length === 0) {
      window.alert(
        "Các mã đối tác hợp lệ đã tồn tại. Không có dòng nào được nhập.",
      );
      return;
    }

    rowsToImport.forEach((row) => {
      addPartner({
        partnerCode: row.partnerCode,
        cardCode: row.cardCode,
        name: row.name,
        partnerType: row.partnerType,
        category: row.category,
        isActive: row.isActive,
      });
    });

    setImportedPartners([]);
    setShowImportPreview(false);
    setCurrentPage(1);

    window.alert(
      `Đã nhập thành công ${rowsToImport.length}/${importedPartners.length} dòng.`,
    );
  };

  // Cai dat cac nut hanh dong cua trang
  useEffect(() => {
    const actions: PageAction[] = [
      {
        type: "add",
        onClick: () => navigate("/customers/partners/create"),
      },
      {
        type: "upload",
        onFileSelect: handleUpload,
      },
      {
        type: "export",
        onClick: handleExport,
      },
    ];

    setActions(actions);

    return () => setActions([]);
  }, [setActions, navigate, filteredPartners]);

  // Xu ly menu hanh dong
  const handlePartnerAction = (
    action: string,
    partner: PartnerType,
  ) => {
    switch (action as PartnerAction) {
      case "detail":
        navigate(`/customers/partners/${partner.id}/detail`);
        break;

      case "sponsor-history":
        navigate(`/customers/partners/${partner.id}/sponsor-history`);
        break;

      case "fee-history":
        navigate(`/customers/partners/${partner.id}/fee-history`);
        break;

      case "delete":
        setSelectedPartner(partner);
        setShowDeleteModal(true);
        break;
    }
  };

  // Xac nhan xoa doi tac
  const handleConfirmDelete = () => {
    if (!selectedPartner) return;

    deletePartner(selectedPartner.id);
    setShowDeleteModal(false);
    setSelectedPartner(null);
  };

  // Cot cua bang danh sach doi tac
  const columns: TableColumn<PartnerRow>[] = [
    {
      key: "stt",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _record, index) =>
        (safeCurrentPage - 1) * PAGE_SIZE + index + 1,
    },
    {
      key: "partnerCode",
      title: "Mã đối tác",
      dataIndex: "partnerCode",
      width: "12%",
      align: "center",
    },
    {
      key: "name",
      title: "Tên đối tác",
      dataIndex: "name",
      width: "23%",
    },
    {
      key: "partnerType",
      title: "Loại đối tác",
      width: "18%",
      render: (_value, record) =>
        getPartnerTypeLabel(record.partnerType),
    },
    {
      key: "categoryLabel",
      title: "Phân loại",
      width: "calc(120px * var(--s))",
      dataIndex: "categoryLabel",
    },
    {
      key: "isActive",
      title: "Tình trạng hoạt động",
      width: "21%",
      render: (_value, record) => (
        <Status
          text={
            record.isActive
              ? "Đang hoạt động"
              : "Ngưng hoạt động"
          }
          status={record.isActive ? "success" : "error"}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "8%",
      align: "center",
      render: (_value, record) => (
        <ActionMenu
          variant="secondary"
          items={[
            { key: "detail", label: "Chi tiết" },
            {
              key: "sponsor-history",
              label: "Lịch sử tài trợ",
            },
            {
              key: "fee-history",
              label: "Lịch sử đóng hội phí",
            },
            {
              key: "delete",
              label: "Xóa",
              danger: true,
            },
          ]}
          onSelect={(action) =>
            handlePartnerAction(action, record)
          }
        />
      ),
    },
  ];

  // Cot cua bang xem truoc CSV
  const importColumns: TableColumn<ImportedPartnerRow>[] = [
    {
      key: "partnerCode",
      title: "Mã đối tác",
      dataIndex: "partnerCode",
    },
    {
      key: "cardCode",
      title: "Mã thẻ",
      dataIndex: "cardCode",
    },
    {
      key: "name",
      title: "Tên đối tác",
      dataIndex: "name",
    },
    {
      key: "partnerType",
      title: "Loại đối tác",
      render: (_value, record) =>
        getPartnerTypeLabel(record.partnerType),
    },
    {
      key: "category",
      title: "Phân loại",
      render: (_value, record) =>
        record.category === ""
          ? "Không áp dụng"
          : getCategoryLabel(record.category),
    },
    {
      key: "isActive",
      title: "Tình trạng hoạt động",
      render: (_value, record) =>
        record.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
    },
    {
      key: "error",
      title: "Kiểm tra dữ liệu",
      render: (_value, record) => record.error ?? "Hợp lệ",
    },
  ];

  return (
    <>
      <div className="frame">
        <ListToolbar
          keyword={keyword}
          onKeywordChange={setKeyword}
        >
          <Filter
            label="Loại đối tác"
            filters={PARTNER_TYPE_OPTIONS}
            value={typeFilter}
            onChange={setTypeFilter}
          />

          <Filter
            label="Phân loại"
            filters={PARTNER_CATEGORY_OPTIONS}
            value={categoryFilter}
            onChange={setCategoryFilter}
          />
        </ListToolbar>

        {/* Bang danh sach doi tac */}
        <div>
          <Table
            columns={columns}
            data={pagePartners}
            rowKey="id"
          />
        </div>

        {/* Xem truoc du lieu CSV */}
        {showImportPreview && (
          <div className="common-import-preview">
            <h3>Xem trước dữ liệu nhập từ file</h3>

            <div>
              <Table
                columns={importColumns}
                data={importedPartners}
                rowKey="partnerCode"
              />
            </div>

            <div className={styles.importActions}>
              <Button
                text="Hủy"
                primary={false}
                onClick={() => {
                  setShowImportPreview(false);
                  setImportedPartners([]);
                }}
              />

              <Button
                text="Xác nhận nhập"
                primary={true}
                onClick={handleConfirmImport}
              />
            </div>
          </div>
        )}
      </div>

      {/* Phan trang */}
      <Pagination
        total={filteredPartners.length}
        currentPage={safeCurrentPage}
        pageSize={PAGE_SIZE}
        onChange={setCurrentPage}
      />

      {/* Modal xac nhan xoa */}
      <ConfirmModal
        open={showDeleteModal}
        type="warning"
        message={`Bạn có chắc chắn muốn xóa đối tác "${selectedPartner?.name ?? ""}" không?`}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedPartner(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
};

export default Partner;