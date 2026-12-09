import {
  useCallback,
  useEffect,
  useId,
  useState,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import TabNavigation from "../../components/TabNavigation/TabNavigation";
import Table, { type TableColumn } from "../../components/Table/Table";
import Search from "../../components/Search/Search";
import Filter, { type FilterOption } from "../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Pagination from "../../components/Pagination/Pagination";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Select from "../../components/Select/Select";
import Button from "../../components/Button/Button";
import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import { toast } from "../../utils/toast";
import { isAbortError } from "../../services/apiHelper";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import { getErrorMessage } from "../../utils/errorMessage";
import { useTableParams } from "../../hooks/useTableParams";
import { useCategoryOptions } from "../../hooks/useCategoryOptions";
import infoIcon from "../../assets/icons/fi_info.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Categorie.module.css";
import { usePermission } from "../../hooks/usePermission";
import { useSafeBack } from "../../hooks/useSafeBack";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useCategoryResource } from "../../hooks/useCategoryResource";
import { usePageSize } from "../../context/PageSizeContext";
import {
  createField,
  createIndustry,
  createMarket,
  createTargetCustomer,
  deleteField,
  deleteIndustry,
  deleteMarket,
  deleteTargetCustomer,
  getFieldByCode,
  getFields,
  getIndustries,
  getMarkets,
  getTargetCustomers,
  updateField,
  updateIndustry,
  updateMarket,
  updateTargetCustomer,
} from "../../services/apiCategory";

export const categorieTabs = [
  { label: "Ngành", path: "/settings/categories", permision: "15.1" },
  { label: "Lĩnh vực", path: "/settings/categories/fields", permision: "16.1" },
  {
    label: "Thị trường",
    path: "/settings/categories/markets",
    permision: "17.1",
  },
  {
    label: "Khách hàng mục tiêu",
    path: "/settings/categories/target-customers",
    title: "Danh sách nhóm khách hàng mục tiêu",
    permision: "18.1",
  },
  {
    label: "Chứng chỉ",
    path: "/settings/categories/certificates",
    permision: "19.1",
  },
];

export type Industry = {
  id: string;
  code: string;
  name: string;
  description: string;
};

export type FieldGroupRecord = {
  id?: number;
  name: string;
  description: string;
};

export type FieldRecord = {
  id: string;
  code: string;
  name: string;
  description: string;
  industryCode: string;
  groups: FieldGroupRecord[];
};

type SimpleCategoryKind = "industry" | "market" | "targetCustomer";
type CategoryFormMode = "create" | "view" | "edit";
type SimplePayload = { code: string; name: string; description: string };
type FieldPayload = {
  code: string;
  name: string;
  description: string;
  industryCode: string;
  groups: Array<{
    id?: number;
    name: string;
    description: string;
    fieldCode: string;
  }>;
};

const industryPath = "/settings/categories";
const fieldPath = `${industryPath}/fields`;

export const simpleCategoryConfig = {
  industry: {
    label: "ngành",
    path: industryPath,
    param: "industryId",
    codeTitle: "Mã ngành",
    nameTitle: "Tên ngành",
    deleteMessage: "Bạn chắc chắn muốn xóa ngành này?",
    permissions: { view: "15.1", delete: "15.2", edit: "15.3", create: "15.4" },
  },
  market: {
    label: "thị trường",
    path: `${industryPath}/markets`,
    param: "marketId",
    codeTitle: "Mã thị trường",
    nameTitle: "Tên thị trường",
    deleteMessage: "Bạn chắc chắn muốn xóa thị trường này?",
    permissions: { view: "17.1", delete: "17.2", edit: "17.3", create: "17.4" },
  },
  targetCustomer: {
    label: "nhóm khách hàng mục tiêu",
    path: `${industryPath}/target-customers`,
    param: "targetCustomerId",
    codeTitle: "Mã nhóm KHMT",
    nameTitle: "Tên nhóm KHMT",
    deleteMessage: "Bạn chắc chắn muốn xóa khách hàng mục tiêu này?",
    permissions: { view: "18.1", delete: "18.2", edit: "18.3", create: "18.4" },
  },
};

type ResourceSlice<TItem, TPayload> = {
  items: TItem[];
  loading: boolean;
  error: string | null;
  actionError: string | null;
  clearActionError: () => void;
  submitting: boolean;
  reload: () => Promise<void>;
  createItem: (payload: TPayload) => Promise<boolean>;
  updateItem: (code: string, payload: TPayload) => Promise<boolean>;
  deleteItem: (code: string) => Promise<boolean>;
};

type IndustryContext = MainContext & {
  industryResource: ResourceSlice<Industry, SimplePayload>;
  marketResource: ResourceSlice<Industry, SimplePayload>;
  targetCustomerResource: ResourceSlice<Industry, SimplePayload>;
  fieldResource: ResourceSlice<FieldRecord, FieldPayload>;
};

const getResourceByKind = (
  context: IndustryContext,
  kind: SimpleCategoryKind,
): ResourceSlice<Industry, SimplePayload> =>
  ({
    industry: context.industryResource,
    market: context.marketResource,
    targetCustomer: context.targetCustomerResource,
  })[kind];

// Kiểm tra quyền thao tác danh mục theo hook phân quyền chung.
const useCategoryPermission = () => {
  const { hasPermission } = usePermission();
  return useCallback((code: string) => hasPermission(code), [hasPermission]);
};

// Chặn focus khi click vào ô input/textarea ở chế độ Xem chi tiết
const preventReadOnlyMouseFocus = (
  readOnly: boolean,
  event: MouseEvent<HTMLFormElement>,
) => {
  if (
    readOnly &&
    (event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement)
  ) {
    event.preventDefault();
  }
};

// Component dùng chung khi có trạng thái cảnh báo.
export const CategoryList = ({ kind }: { kind: SimpleCategoryKind }) => {
  const context = useOutletContext<IndustryContext>();
  const { setActions } = context;
  const resource = getResourceByKind(context, kind);
  const { items: records, loading, error, submitting, deleteItem } = resource;

  const { label, path, codeTitle, nameTitle, deleteMessage, permissions } =
    simpleCategoryConfig[kind];

  const can = useCategoryPermission();
  const pageSize = usePageSize();
  const listLabel =
    categorieTabs
      .find((tab) => tab.path === path)
      ?.label.toLocaleLowerCase("vi-VN") ?? label;

  const navigate = useNavigate();
  const { page, setPage, search, searchInput, setSearchInput } =
    useTableParams();

  const [selectedDeleteCode, setSelectedDeleteCode] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const actions: PageAction[] = [];

    if (can(permissions.create)) {
      actions.push({
        type: "add",
        text: `Thêm ${listLabel}`,
        onClick: () => navigate(`${path}/new`),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, listLabel, path, can, permissions.create]);

  const filteredRecords = searchItems(records, search, (record) => [
    record.code,
    record.name,
  ]);

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredRecords.length / pageSize)),
  );

  // Tự động đồng bộ URL về trang hợp lệ khi xóa dòng cuối của trang hoặc đổi pageSize.
  useEffect(() => {
    if (!loading && page !== currentPage) {
      setPage(currentPage);
    }
  }, [loading, page, currentPage, setPage]);

  const columns: TableColumn<Industry>[] = [
    {
      key: "index",
      title: "STT",
      width: "12%",
      align: "center",
      render: (_, __, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: codeTitle,
      dataIndex: "code",
      width: "14%",
      align: "center",
    },
    { key: "name", title: nameTitle, dataIndex: "name", width: "26%" },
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
      render: (_, record) => (
        <div className={styles.rowActions}>
          {can(permissions.view) && (
            <button
              type="button"
              className={styles.iconButton}
              disabled={submitting}
              aria-label={`Chi tiết ${label} ${record.name}`}
              onClick={() =>
                navigate(`${path}/${encodeURIComponent(record.code)}`)
              }
            >
              <img src={infoIcon} alt="" />
            </button>
          )}

          {can(permissions.delete) && (
            <button
              type="button"
              className={styles.iconButton}
              disabled={submitting}
              aria-label={`Xóa ${label} ${record.name}`}
              onClick={() => setSelectedDeleteCode(record.code)}
            >
              <img src={deleteIcon} alt="" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={styles.list}>
      <div className={styles.searchGroup}>
        <Search
          className={styles.search}
          value={searchInput}
          placeholder={`Tìm bằng mã/tên ${listLabel}`}
          onChange={setSearchInput}
        />
      </div>

      <Table
        columns={columns}
        data={
          loading
            ? []
            : filteredRecords.slice(
                (currentPage - 1) * pageSize,
                currentPage * pageSize,
              )
        }
        rowKey="code"
        loading={loading}
        error={Boolean(error)}
      />

      <Pagination
        total={filteredRecords.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onChange={setPage}
        className={styles.pagination}
      />

      {createPortal(
        <ConfirmModal
          open={selectedDeleteCode !== null}
          loading={submitting}
          message={deleteMessage}
          onCancel={() => {
            if (!submitting) {
              setSelectedDeleteCode(null);
            }
          }}
          onConfirm={async () => {
            if (!selectedDeleteCode || submitting) return;

            await deleteItem(selectedDeleteCode);
            setSelectedDeleteCode(null);
          }}
        />,
        document.body,
      )}
    </div>
  );
};

// Danh sách lĩnh vực thuộc ngành
export const FieldList = () => {
  const { fieldResource, setActions } = useOutletContext<IndustryContext>();
  const { industries } = useCategoryOptions({ industries: true });

  const {
    items: fields,
    loading,
    error,
    submitting,
    deleteItem,
  } = fieldResource;

  const can = useCategoryPermission();
  const pageSize = usePageSize();
  const navigate = useNavigate();

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
  } = useTableParams({
    defaultFilters: {
      industry: "",
    },
  });

  const [selectedDeleteCode, setSelectedDeleteCode] = useState<string | null>(
    null,
  );

  // industries trả về từ useCategoryOptions đã có sẵn dạng { label, value }
  const industryNames = new Map(
    industries.map((option) => [option.value, option.label]),
  );

  const industryOptions: FilterOption[] = [
    { label: "Tất cả", value: "" },
    ...industries,
  ];

  const filteredRecords = searchItems(fields, search, (field) => [
    field.code,
    field.name,
  ]).filter(
    (field) => !filters.industry || field.industryCode === filters.industry,
  );

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredRecords.length / pageSize)),
  );

  // Tự động đồng bộ URL về trang hợp lệ khi xóa dòng cuối của trang hoặc đổi pageSize.
  useEffect(() => {
    if (!loading && page !== currentPage) {
      setPage(currentPage);
    }
  }, [loading, page, currentPage, setPage]);

  useEffect(() => {
    const actions: PageAction[] = [];

    if (can("16.4")) {
      actions.push({
        type: "add",
        text: "Thêm lĩnh vực",
        onClick: () => navigate(`${fieldPath}/new`),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, can]);

  const columns: TableColumn<FieldRecord>[] = [
    {
      key: "index",
      title: "STT",
      width: "7%",
      align: "center",
      render: (_, __, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    { key: "code", title: "Mã lĩnh vực", dataIndex: "code", width: "13%" },
    { key: "name", title: "Tên lĩnh vực", dataIndex: "name", width: "21%" },
    {
      key: "description",
      title: "Mô tả",
      dataIndex: "description",
      width: "21%",
    },
    {
      key: "industryCode",
      title: "Ngành",
      width: "24%",
      render: (_, field) =>
        industryNames.get(field.industryCode) ?? field.industryCode ?? "--",
    },
    {
      key: "actions",
      title: "Hành động",
      width: "14%",
      align: "center",
      render: (_, field) => (
        <div className={styles.rowActions}>
          {can("16.1") && (
            <button
              type="button"
              className={styles.iconButton}
              disabled={submitting}
              aria-label={`Chi tiết lĩnh vực ${field.name}`}
              onClick={() =>
                navigate(`${fieldPath}/${encodeURIComponent(field.code)}`)
              }
            >
              <img src={infoIcon} alt="" />
            </button>
          )}

          {can("16.2") && (
            <button
              type="button"
              className={styles.iconButton}
              disabled={submitting}
              aria-label={`Xóa lĩnh vực ${field.name}`}
              onClick={() => setSelectedDeleteCode(field.code)}
            >
              <img src={deleteIcon} alt="" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const activeFilters: ActiveFilterChip[] = filters.industry
    ? [
        {
          key: "industry",
          label: "Ngành",
          valueLabel:
            industryNames.get(filters.industry) ?? filters.industry,
          onRemove: () => setFilter("industry", ""),
        },
      ]
    : [];

  return (
    <div className={styles.list}>
      <ResponsiveToolbar
        tabletLayout="single"
        className={styles.fieldToolbar}
        activeFilters={activeFilters}
        onClearFilters={() => setFilter("industry", "")}
        filters={
          <Filter
            label="Ngành"
            options={industryOptions}
            value={filters.industry}
            onChange={(value) => setFilter("industry", value)}
          />
        }
        search={
          <Search
            className={styles.search}
            value={searchInput}
            placeholder="Tìm bằng mã/tên lĩnh vực"
            onChange={setSearchInput}
          />
        }
      />

      <Table
        columns={columns}
        data={
          loading
            ? []
            : filteredRecords.slice(
                (currentPage - 1) * pageSize,
                currentPage * pageSize,
              )
        }
        rowKey="code"
        loading={loading}
        error={Boolean(error)}
      />

      <Pagination
        total={filteredRecords.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onChange={setPage}
        className={styles.pagination}
      />

      {createPortal(
        <ConfirmModal
          open={selectedDeleteCode !== null}
          loading={submitting}
          message="Bạn chắc chắn muốn xóa lĩnh vực này?"
          onCancel={() => {
            if (!submitting) {
              setSelectedDeleteCode(null);
            }
          }}
          onConfirm={async () => {
            if (!selectedDeleteCode || submitting) return;

            await deleteItem(selectedDeleteCode);
            setSelectedDeleteCode(null);
          }}
        />,
        document.body,
      )}
    </div>
  );
};

// Icon dấu trừ tròn đỏ xóa nhóm con
const RemoveCircleIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" stroke="#DC2626" strokeWidth="1.5" />
    <path
      d="M8 12H16"
      stroke="#DC2626"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

// Icon dấu cộng tròn cam thêm nhóm con
const AddCircleIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" stroke="#EA580C" strokeWidth="1.5" />
    <path
      d="M12 8V16M8 12H16"
      stroke="#EA580C"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const FieldForm = ({
  mode,
  record,
}: {
  mode: CategoryFormMode;
  record?: FieldRecord;
}) => {
  const { fieldResource } = useOutletContext<IndustryContext>();
  const { industries } = useCategoryOptions({ industries: true });

  const { items: fields, submitting, createItem, updateItem } = fieldResource;

  const can = useCategoryPermission();
  const navigate = useNavigate();
  const goBack = useSafeBack(fieldPath);
  const id = useId();

  const readOnly = mode === "view";
  const isEdit = mode === "edit";
  const isMobile = useIsMobile();
  const isMobileView = isMobile && readOnly;

  const detailPath = record
    ? `${fieldPath}/${encodeURIComponent(record.code)}`
    : fieldPath;

  const [name, setName] = useState(record?.name ?? "");
  const [code, setCode] = useState(record?.code ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [industryCode, setIndustryCode] = useState<string>(
    record?.industryCode ?? "",
  );
  const industryLabel =
    industries.find((item) => item.value === industryCode)?.label ||
    industryCode ||
    "-";
  const [groups, setGroups] = useState<FieldGroupRecord[]>(() => {
    if (record?.groups && record.groups.length > 0) {
      return record.groups;
    }
    return readOnly
      ? []
      : [
          { name: "", description: "" },
          { name: "", description: "" },
        ];
  });
  const [initialSnapshot] = useState(() =>
    toFormSnapshot({
      name: record?.name ?? "",
      code: record?.code ?? "",
      description: record?.description ?? "",
      industryCode: record?.industryCode ?? "",
      groups:
        record?.groups && record.groups.length > 0
          ? record.groups
          : readOnly
            ? []
            : [
                { name: "", description: "" },
                { name: "", description: "" },
              ],
    }),
  );

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty:
      !readOnly &&
      toFormSnapshot({ name, code, description, industryCode, groups }) !==
        initialSnapshot,
    onConfirmCancel: () => goBack(isEdit ? detailPath : fieldPath),
  });

  const [errors, setErrors] = useState<
    Partial<Record<"name" | "code" | "industryCode", string>>
  >({});

  const updateGroup = (
    index: number,
    field: "name" | "description",
    value: string,
  ) => {
    setGroups((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const removeGroup = (index: number) => {
    setGroups((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addGroup = () => {
    setGroups((prev) => [...prev, { name: "", description: "" }]);
  };

  // Chia nhóm con thành từng hàng 2 cột để hiển thị đúng layout panel
  const groupRows: Array<Array<{ group: FieldGroupRecord; index: number }>> =
    [];
  for (let i = 0; i < groups.length; i += 2) {
    const row = [{ group: groups[i], index: i }];
    if (i + 1 < groups.length) {
      row.push({ group: groups[i + 1], index: i + 1 });
    }
    groupRows.push(row);
  }

  return (
    <form
      className={[
        "content",
        styles.industryForm,
        styles.fieldForm,
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onMouseDownCapture={(event) => preventReadOnlyMouseFocus(readOnly, event)}
      onSubmit={async (event) => {
        event.preventDefault();
        if (readOnly || submitting) return;

        const nextErrors: typeof errors = {};
        const trimmedName = name.trim();
        const trimmedCode = code.trim();

        if (!trimmedName) nextErrors.name = "Vui lòng nhập tên lĩnh vực.";

        if (!trimmedCode) {
          nextErrors.code = "Vui lòng nhập mã lĩnh vực.";
        } else if (
          !isEdit &&
          fields.some(
            (field) =>
              field.code.toLocaleLowerCase("vi-VN") ===
              trimmedCode.toLocaleLowerCase("vi-VN"),
          )
        ) {
          nextErrors.code = "Mã lĩnh vực đã tồn tại.";
        }

        if (!industryCode) {
          nextErrors.industryCode = "Vui lòng chọn ngành.";
        }

        setErrors(nextErrors);

        if (nextErrors.name || nextErrors.code || nextErrors.industryCode) {
          if (nextErrors.name || nextErrors.code) {
            document
              .getElementById(`${id}-${nextErrors.name ? "name" : "code"}`)
              ?.focus();
          } else {
            document
              .querySelector<HTMLButtonElement>('button[aria-label="Ngành"]')
              ?.focus();
          }
          return;
        }

        const resolvedCode = isEdit && record ? record.code : trimmedCode;
        const validGroups = groups
          .filter((g) => g.name.trim() !== "")
          .map((g) => ({
            ...(g.id !== undefined ? { id: g.id } : {}),
            name: g.name.trim(),
            description: g.description.trim(),
            fieldCode: resolvedCode,
          }));

        const payload: FieldPayload = {
          code: resolvedCode,
          name: trimmedName,
          description: description.trim(),
          industryCode,
          groups: validGroups,
        };

        const ok =
          isEdit && record
            ? await updateItem(record.code, payload)
            : await createItem(payload);

        if (ok) {
          goBack(isEdit ? detailPath : fieldPath);
        }
      }}
    >
      <h1 className="h1">
        {mode === "create"
          ? "Thêm lĩnh vực"
          : readOnly
            ? "Chi tiết lĩnh vực"
            : "Chỉnh sửa lĩnh vực"}
      </h1>

      {isMobileView ? (
        <>
          <h2 className={styles.mobileSectionTitle}>1. Thông tin lĩnh vực</h2>
          <div className={styles.mobileDetailCard}>
            <div className={styles.mobileKvRow}>
              <span className={styles.mobileKvLabel}>
                Tên lĩnh vực <span className={inputStyles["input-required"]}>*</span>
              </span>
              <span className={styles.mobileKvValue}>{name || "-"}</span>
            </div>
            <div className={styles.mobileKvRow}>
              <span className={styles.mobileKvLabel}>
                Mã lĩnh vực <span className={inputStyles["input-required"]}>*</span>
              </span>
              <span className={styles.mobileKvValue}>{code || "-"}</span>
            </div>
            <div className={styles.mobileKvRow}>
              <span className={styles.mobileKvLabel}>
                Ngành <span className={inputStyles["input-required"]}>*</span>
              </span>
              <span className={styles.mobileKvValue}>{industryLabel}</span>
            </div>
            <div className={styles.mobileKvRow}>
              <span className={styles.mobileKvLabel}>Mô tả</span>
              <span className={styles.mobileKvValue}>{description || "-"}</span>
            </div>
          </div>

          <h2 className={styles.mobileSectionTitle}>
            2. Nhóm con ({groups.length})
          </h2>
          <div className={styles.mobileDetailCard}>
            {groups.length === 0 ? (
              <p className={styles.mobileEmptyText}>Chưa có nhóm con.</p>
            ) : (
              groups.map((group, index) => (
                <div key={index} className={styles.mobileSubItem}>
                  <div className={styles.mobileSubTop}>
                    <span className={styles.mobileSubIdx}>#{index + 1}</span>
                    <span className={styles.mobileSubName}>
                      {group.name || "-"}
                    </span>
                  </div>
                  <span className={styles.mobileSubDesc}>
                    {group.description || "-"}
                  </span>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          <div className={styles.formColumns}>
        <div className={styles.formFields}>
          <Input
            id={`${id}-name`}
            name="name"
            label="Tên lĩnh vực"
            required
            placeholder="Nhập tên lĩnh vực"
            value={name}
            readOnly={readOnly || submitting}
            onChange={(text) => {
              setName(text);
              setErrors((previous) => ({ ...previous, name: undefined }));
            }}
            error={errors.name}
          />

          <Input
            id={`${id}-code`}
            name="code"
            label="Mã lĩnh vực"
            required
            placeholder="Nhập mã lĩnh vực"
            value={code}
            readOnly={readOnly || isEdit || submitting}
            onChange={(text) => {
              setCode(text);
              setErrors((previous) => ({ ...previous, code: undefined }));
            }}
            error={errors.code}
          />
        </div>

        <div className={styles.formFields}>
          <Input
            label="Mô tả"
            name="description"
            placeholder={readOnly ? "-" : "Nhập mô tả lĩnh vực"}
            value={description}
            readOnly={readOnly || submitting}
            onChange={setDescription}
          />

          <div>
            <Select
              label="Ngành"
              name="industryCode"
              required
              placeholder="Chọn ngành"
              readOnly={readOnly || submitting}
              className={styles.fieldSelect}
              options={industries}
              value={industryCode}
              onChange={(value) => {
                setIndustryCode(typeof value === "string" ? value : "");
                setErrors((previous) => ({
                  ...previous,
                  industryCode: undefined,
                }));
              }}
            />

            {errors.industryCode && (
              <span role="alert" className={styles.fieldError}>
                {errors.industryCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Khu vực Nhóm con */}
      <div className={styles.groupSection}>
        <span className={inputStyles["input-label"]}>Nhóm con</span>

        <div className={styles.subgroupsPanel}>
          {groupRows.length === 0 ? (
            <p className={styles.statusText}>Chưa có nhóm con.</p>
          ) : (
            <div className={styles.subgroupsRows}>
              {groupRows.map((row, rowIndex) => (
                <div key={rowIndex} className={styles.subgroupRow}>
                  {row.map(({ group, index }) => (
                    <div key={index} className={styles.subgroup}>
                      <div className={styles.subgroupHeader}>
                        <span className={styles.subgroupTitle}>
                          Nhóm con {index + 1}
                        </span>

                        {!readOnly && (
                          <button
                            type="button"
                            className={styles.iconButton}
                            disabled={submitting}
                            aria-label={`Xóa nhóm con ${index + 1}`}
                            onClick={() => removeGroup(index)}
                          >
                            <RemoveCircleIcon />
                          </button>
                        )}
                      </div>

                      <div
                        className={`${styles.formFields} ${styles.subgroupFields}`}
                      >
                        <div className={styles.subgroupInput}>
                          <Input
                            label="Tên nhóm"
                            placeholder={readOnly ? "-" : "Nhập tên nhóm con"}
                            value={group.name}
                            readOnly={readOnly || submitting}
                            onChange={(text) =>
                              updateGroup(index, "name", text)
                            }
                          />
                        </div>

                        <div className={styles.subgroupInput}>
                          <Input
                            label="Mô tả"
                            placeholder={readOnly ? "-" : "Nhập mô tả nhóm"}
                            value={group.description}
                            readOnly={readOnly || submitting}
                            onChange={(text) =>
                              updateGroup(index, "description", text)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {!readOnly && (
            <div className={styles.subgroupActions}>
              <button
                type="button"
                className={styles.addSubgroup}
                disabled={submitting}
                onClick={addGroup}
              >
                <AddCircleIcon />
                <span>Thêm nhóm con</span>
              </button>
            </div>
          )}
        </div>
      </div>
        </>
      )}

      <div className={`${styles.formActions} mobile-sticky-pill`}>
        <Button
          text={readOnly ? "Đóng" : "Hủy"}
          primary={false}
          disabled={submitting}
          onClick={
            readOnly
              ? () => goBack(isEdit ? detailPath : fieldPath)
              : requestCancel
          }
        />

        {(!readOnly || can("16.3")) && (
          <Button
            text={readOnly ? "Chỉnh sửa" : "Lưu"}
            type={readOnly ? "button" : "submit"}
            loading={!readOnly && submitting}
            onClick={
              readOnly ? () => navigate(`${detailPath}/edit`) : undefined
            }
          />
        )}
      </div>
      {cancelModal}
    </form>
  );
};

export const FieldPage = ({ mode }: { mode: CategoryFormMode }) => {
  const { fieldId } = useParams();
  const [record, setRecord] = useState<FieldRecord | undefined>(undefined);
  const [loadingDetail, setLoadingDetail] = useState(mode !== "create");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (mode === "create" || !fieldId) {
      setRecord(undefined);
      setLoadingDetail(false);
      setNotFound(false);
      return;
    }

    const controller = new AbortController();
    setLoadingDetail(true);
    setNotFound(false);

    getFieldByCode(fieldId, controller.signal)
      .then((data) => {
        setRecord(mapFieldItem(data, 0));
        setLoadingDetail(false);
      })
      .catch((err) => {
        if (!isAbortError(err) && !controller.signal.aborted) {
          toast.error(
            getErrorMessage(
              err,
              "Không thể tải thông tin lĩnh vực. Vui lòng thử lại!",
            ),
          );
          setNotFound(true);
          setLoadingDetail(false);
        }
      });

    return () => controller.abort();
  }, [mode, fieldId]);

  if (mode !== "create" && loadingDetail) {
    return (
      <section className={`content ${styles.industryForm}`} aria-busy="true">
        <h1 className="h1">
          {mode === "view" ? "Chi tiết lĩnh vực" : "Cập nhật lĩnh vực"}
        </h1>
        <LoadingState text="Đang tải thông tin lĩnh vực..." />
      </section>
    );
  }

  if (mode !== "create" && (notFound || !record)) {
    return <MissingCategory label="lĩnh vực" path={fieldPath} />;
  }

  return (
    <FieldForm
      key={`${mode}-${record?.code ?? "new"}`}
      mode={mode}
      record={record}
    />
  );
};

const CategoryForm = ({
  mode,
  record,
  kind,
}: {
  mode: CategoryFormMode;
  record?: Industry;
  kind: SimpleCategoryKind;
}) => {
  const context = useOutletContext<IndustryContext>();

  const {
    items: records,
    submitting,
    createItem,
    updateItem,
  } = getResourceByKind(context, kind);

  const { label, path, nameTitle, codeTitle, permissions } =
    simpleCategoryConfig[kind];

  const can = useCategoryPermission();
  const navigate = useNavigate();
  const goBack = useSafeBack(path);
  const id = useId();

  const readOnly = mode === "view";
  const isEdit = mode === "edit";
  const isMobile = useIsMobile();
  const isMobileView = isMobile && readOnly;

  const detailPath = record
    ? `${path}/${encodeURIComponent(record.code)}`
    : path;

  const [name, setName] = useState(record?.name ?? "");
  const [code, setCode] = useState(record?.code ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [initialSnapshot] = useState(() =>
    toFormSnapshot({
      name: record?.name ?? "",
      code: record?.code ?? "",
      description: record?.description ?? "",
    }),
  );

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty:
      !readOnly &&
      toFormSnapshot({ name, code, description }) !== initialSnapshot,
    onConfirmCancel: () => goBack(isEdit ? detailPath : path),
  });

  const [errors, setErrors] = useState<
    Partial<Record<"name" | "code", string>>
  >({});

  return (
    <form
      className={[
        "content",
        styles.industryForm,
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onMouseDownCapture={(event) => preventReadOnlyMouseFocus(readOnly, event)}
      onSubmit={async (event) => {
        event.preventDefault();
        if (readOnly || submitting) return;

        const nextErrors: typeof errors = {};
        const trimmedName = name.trim();
        const trimmedCode = code.trim();

        if (!trimmedName) nextErrors.name = `Vui lòng nhập tên ${label}.`;

        if (!trimmedCode) {
          nextErrors.code = `Vui lòng nhập mã ${label}.`;
        } else if (
          !isEdit &&
          records.some(
            (item) =>
              item.code.toLocaleLowerCase("vi-VN") ===
              trimmedCode.toLocaleLowerCase("vi-VN"),
          )
        ) {
          nextErrors.code = `Mã ${label} đã tồn tại.`;
        }

        setErrors(nextErrors);

        if (nextErrors.name || nextErrors.code) {
          document
            .getElementById(`${id}-${nextErrors.name ? "name" : "code"}`)
            ?.focus();
          return;
        }

        const payload: SimplePayload = {
          code: isEdit && record ? record.code : trimmedCode,
          name: trimmedName,
          description: description.trim(),
        };

        const ok =
          isEdit && record
            ? await updateItem(record.code, payload)
            : await createItem(payload);

        if (ok) {
          goBack(isEdit ? detailPath : path);
        }
      }}
    >
      <h1 className="h1">
        {`${mode === "create" ? "Thêm" : readOnly ? "Chi tiết" : "Chỉnh sửa"} ${label}`}
      </h1>

      {isMobileView ? (
        <div className={styles.mobileDetailCard}>
          <div className={styles.mobileKvRow}>
            <span className={styles.mobileKvLabel}>
              {nameTitle} <span className={inputStyles["input-required"]}>*</span>
            </span>
            <span className={styles.mobileKvValue}>{name || "-"}</span>
          </div>
          <div className={styles.mobileKvRow}>
            <span className={styles.mobileKvLabel}>
              {codeTitle} <span className={inputStyles["input-required"]}>*</span>
            </span>
            <span className={styles.mobileKvValue}>{code || "-"}</span>
          </div>
          <div className={styles.mobileKvRow}>
            <span className={styles.mobileKvLabel}>Mô tả</span>
            <span className={styles.mobileKvValue}>{description || "-"}</span>
          </div>
        </div>
      ) : (
        <div className={styles.formColumns}>
          <div className={styles.formFields}>
            <Input
              id={`${id}-name`}
              name="name"
              label={nameTitle}
              required
              placeholder={`Nhập ${nameTitle.charAt(0).toLowerCase()}${nameTitle.slice(1)}`}
              value={name}
              readOnly={readOnly || submitting}
              onChange={(text) => {
                setName(text);
                setErrors((previous) => ({ ...previous, name: undefined }));
              }}
              error={errors.name}
            />

            <Input
              id={`${id}-code`}
              name="code"
              label={codeTitle}
              required
              placeholder={`Nhập ${codeTitle.charAt(0).toLowerCase()}${codeTitle.slice(1)}`}
              value={code}
              readOnly={readOnly || isEdit || submitting}
              onChange={(text) => {
                setCode(text);
                setErrors((previous) => ({ ...previous, code: undefined }));
              }}
              error={errors.code}
            />
          </div>

          <div className={styles.descriptionField}>
            <label
              htmlFor={`${id}-description`}
              className={inputStyles["input-label"]}
            >
              Mô tả
            </label>

            <textarea
              id={`${id}-description`}
              name="description"
              className={`${inputStyles["input-element"]} ${styles.description}`}
              placeholder={readOnly ? "-" : "Nhập mô tả"}
              readOnly={readOnly || submitting}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>
      )}

      <div className={`${styles.formActions} mobile-sticky-pill`}>
        <Button
          text={readOnly ? "Đóng" : "Hủy"}
          primary={false}
          disabled={submitting}
          onClick={
            readOnly ? () => goBack(isEdit ? detailPath : path) : requestCancel
          }
        />

        {(!readOnly || can(permissions.edit)) && (
          <Button
            text={readOnly ? "Chỉnh sửa" : "Lưu"}
            type={readOnly ? "button" : "submit"}
            loading={!readOnly && submitting}
            onClick={
              readOnly ? () => navigate(`${detailPath}/edit`) : undefined
            }
          />
        )}
      </div>
      {cancelModal}
    </form>
  );
};

const MissingCategory = ({ label, path }: { label: string; path: string }) => {
  const goBack = useSafeBack(path);

  return (
    <section className="content not-found-card">
      <h1 className="h1">Không tìm thấy {label}</h1>
      <p role="status" className="not-found-message">
        Dữ liệu không tồn tại hoặc đã bị xóa.
      </p>

      <div className="not-found-actions">
        <Button text="Đóng" primary={false} onClick={() => goBack(path)} />
      </div>
    </section>
  );
};

export const CategoryPage = ({
  mode,
  kind,
}: {
  mode: CategoryFormMode;
  kind: SimpleCategoryKind;
}) => {
  const params = useParams();
  const context = useOutletContext<IndustryContext>();

  const { items: records, loading } = getResourceByKind(context, kind);
  const { label, path, param } = simpleCategoryConfig[kind];
  const recordCode = params[param];

  if (mode !== "create" && loading) {
    return (
      <section className={`content ${styles.industryForm}`} aria-busy="true">
        <h1 className="h1">
          {mode === "view" ? `Chi tiết ${label}` : `Cập nhật ${label}`}
        </h1>
        <LoadingState text={`Đang tải thông tin ${label}...`} />
      </section>
    );
  }

  const record =
    mode === "create"
      ? undefined
      : records.find((item) => item.code === recordCode);

  if (mode !== "create" && !record) {
    return <MissingCategory label={label} path={path} />;
  }

  return (
    <CategoryForm
      key={`${kind}-${mode}-${record?.code ?? "new"}`}
      mode={mode}
      record={record}
      kind={kind}
    />
  );
};

const mapSimpleItem = (item: any, index: number): Industry => ({
  id: item.code || String(index + 1),
  code: item.code ?? "",
  name: item.name ?? "",
  description: item.description ?? "",
});

const mapFieldItem = (item: any, index: number): FieldRecord => ({
  id: item.code || String(index + 1),
  code: item.code ?? "",
  name: item.name ?? "",
  description: item.description ?? "",
  industryCode: item.industryCode ?? "",
  groups: Array.isArray(item.groups)
    ? item.groups.map((g: any) => ({
        id: g.id,
        name: g.name ?? "",
        description: g.description ?? "",
      }))
    : [],
});

const Categorie = () => {
  const context = useOutletContext<MainContext>();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "");

  const isFieldRoute = pathname.startsWith("/settings/categories/fields");
  const isMarketRoute = pathname.startsWith("/settings/categories/markets");
  const isTargetCustomerRoute = pathname.startsWith(
    "/settings/categories/target-customers",
  );
  const isOtherTabRoute = pathname.startsWith(
    "/settings/categories/certificates",
  );

  const isIndustryRoute =
    pathname === "/settings/categories" ||
    (!isFieldRoute &&
      !isMarketRoute &&
      !isTargetCustomerRoute &&
      !isOtherTabRoute &&
      pathname.startsWith("/settings/categories/"));

  const listIndustries = useCallback(
    (signal?: AbortSignal) => getIndustries(undefined, signal),
    [],
  );
  const listMarkets = useCallback(
    (signal?: AbortSignal) => getMarkets(undefined, signal),
    [],
  );
  const listTargetCustomers = useCallback(
    (signal?: AbortSignal) => getTargetCustomers(undefined, signal),
    [],
  );
  const listFields = useCallback(
    (signal?: AbortSignal) => getFields({ signal }),
    [],
  );

  const can = useCategoryPermission();

  const industryResource = useCategoryResource<Industry, SimplePayload>({
    resourceLabel: "ngành",
    enabled: isIndustryRoute && can("15.1"),
    list: listIndustries,
    mapItem: mapSimpleItem,
    create: createIndustry,
    update: updateIndustry,
    remove: deleteIndustry,
  });

  const marketResource = useCategoryResource<Industry, SimplePayload>({
    resourceLabel: "thị trường",
    enabled: isMarketRoute && can("17.1"),
    list: listMarkets,
    mapItem: mapSimpleItem,
    create: createMarket,
    update: updateMarket,
    remove: deleteMarket,
  });

  const targetCustomerResource = useCategoryResource<Industry, SimplePayload>({
    resourceLabel: "nhóm khách hàng mục tiêu",
    enabled: isTargetCustomerRoute && can("18.1"),
    list: listTargetCustomers,
    mapItem: mapSimpleItem,
    create: createTargetCustomer,
    update: updateTargetCustomer,
    remove: deleteTargetCustomer,
  });

  const fieldResource = useCategoryResource<FieldRecord, FieldPayload>({
    resourceLabel: "lĩnh vực",
    enabled: isFieldRoute && can("16.1"),
    list: listFields,
    mapItem: mapFieldItem,
    create: createField,
    update: updateField,
    remove: deleteField,
  });

  const outletContext: IndustryContext = {
    ...context,
    industryResource,
    marketResource,
    targetCustomerResource,
    fieldResource,
  };

  const activeTab = categorieTabs.find((tab) => tab.path === pathname);

  const title = activeTab
    ? (activeTab.title ??
      `Danh sách ${activeTab.label.toLocaleLowerCase("vi-VN")}`)
    : "";

  const visibleTabs = categorieTabs.filter((tab) => can(tab.permision));

  return (
    <div className={activeTab ? `content ${styles.page}` : undefined}>
      <div hidden={!activeTab}>
        {activeTab && (
          <>
            <h1 className="h1">{title}</h1>

            <div className={styles.tabs}>
              <TabNavigation tabs={visibleTabs} />
            </div>
          </>
        )}
      </div>

      <Outlet context={outletContext} />
    </div>
  );
};

export default Categorie;
