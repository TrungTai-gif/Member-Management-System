import { useEffect, useId, useState, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import TabNavigation from "../../components/TabNavigation/TabNavigation";
import Table, { type TableColumn } from "../../components/Table/Table";
import Search from "../../components/Search/Search";
import Filter from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import Button from "../../components/Button/Button";
import { Outlet, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import infoIcon from "../../assets/icons/fi_info.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import plusCircle from "../../assets/icons/plus-circle.svg";
import minusCircle from "../../assets/icons/minus-circle.svg";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Categorie.module.css";

export const categorieTabs = [
  { label: "Ngành", path: "/settings/categories" },
  { label: "Lĩnh vực", path: "/settings/categories/fields" },
  { label: "Thị trường", path: "/settings/categories/markets" },
  {
    label: "Khách hàng mục tiêu",
    path: "/settings/categories/target-customers",
    title: "Danh sách nhóm khách hàng mục tiêu",
  },
  { label: "Chứng chỉ", path: "/settings/categories/certificates" },
  { label: "Tổ chức", path: "/settings/categories/organizations" },
  { label: "Doanh nghiệp", path: "/settings/categories/enterprises" },
];

type Industry = {
  id: string;
  code: string;
  name: string;
  description: string;
};

const initialIndustries: Industry[] = [
  { id: "industry-1", code: "BCH22", name: "Công nghệ thông tin", description: "" },
];

const initialMarkets: Industry[] = [
  { id: "market-1", code: "TT43", name: "Giao thông vận tải", description: "" },
  { id: "market-2", code: "TT53", name: "Y tế", description: "" },
  { id: "market-3", code: "TT60", name: "Du lịch", description: "" },
  { id: "market-4", code: "TT99", name: "Tài nguyên - môi trường", description: "" },
];

const initialTargetCustomers: Industry[] = [
  { id: "target-customer-1", code: "KH43", name: "Cơ quan, tổ chức nhà nước", description: "" },
  { id: "target-customer-2", code: "KH53", name: "Doanh nghiệp lớn", description: "" },
  { id: "target-customer-3", code: "KH60", name: "Doanh nghiệp vừa và nhỏ", description: "" },
  { id: "target-customer-4", code: "KH99", name: "Doanh nghiệp siêu nhỏ", description: "" },
];

type SimpleCategoryKind = "industry" | "market" | "targetCustomer";
type CategoryFormMode = "create" | "view" | "edit";

type FieldSubgroup = {
  id: string;
  name: string;
  description: string;
};

type FieldRecord = {
  id: string;
  code: string;
  name: string;
  description: string;
  industryIds: string[];
  groups?: FieldSubgroup[];
};

const initialFields: FieldRecord[] = [
  { id: "field-1", code: "BCH22", name: "Tổ chức sự kiện", description: "Có thể thuộc nhiều ngành", industryIds: ["industry-1"] },
  { id: "field-2", code: "BCH16", name: "Sản xuất", description: "Có thể thuộc nhiều ngành", industryIds: ["industry-1"] },
  { id: "field-3", code: "BCH34", name: "Phân phối", description: "Có thể thuộc nhiều ngành", industryIds: ["industry-1"] },
  { id: "field-4", code: "BCH27", name: "Xây dựng công trình", description: "Có thể thuộc nhiều ngành", industryIds: ["industry-1"] },
];
const pageSize = 10;
const industryPath = "/settings/categories";
const fieldPath = `${industryPath}/fields`;
export const simpleCategoryConfig = {
  industry: {
    label: "ngành", path: industryPath, param: "industryId",
    codeTitle: "Mã ngành", nameTitle: "Tên ngành", deleteMessage: "Bạn chắc chắn muốn xóa ngành này?",
  },
  market: {
    label: "thị trường", path: `${industryPath}/markets`, param: "marketId",
    codeTitle: "Mã thị trường", nameTitle: "Tên thị trường", deleteMessage: "Bạn chắc chắn muốn xóa thị trường này?",
  },
  targetCustomer: {
    label: "nhóm khách hàng mục tiêu", path: `${industryPath}/target-customers`, param: "targetCustomerId",
    codeTitle: "Mã nhóm KHMT", nameTitle: "Tên nhóm KHMT", deleteMessage: "Bạn chắc chắn muốn xóa khách hàng mục tiêu này?",
  },
};

type IndustryContext = MainContext & {
  records: Industry[];
  setRecords: Dispatch<SetStateAction<Industry[]>>;
  fields: FieldRecord[];
  setFields: Dispatch<SetStateAction<FieldRecord[]>>;
  markets: Industry[];
  setMarkets: Dispatch<SetStateAction<Industry[]>>;
  targetCustomers: Industry[];
  setTargetCustomers: Dispatch<SetStateAction<Industry[]>>;
};

const getCategoryData = (context: IndustryContext, kind: SimpleCategoryKind) => ({
  industry: { records: context.records, setRecords: context.setRecords },
  market: { records: context.markets, setRecords: context.setMarkets },
  targetCustomer: { records: context.targetCustomers, setRecords: context.setTargetCustomers },
})[kind];

export const CategoryList = ({ kind }: { kind: SimpleCategoryKind }) => {
  const context = useOutletContext<IndustryContext>();
  const { setActions } = context;
  const { records, setRecords } = getCategoryData(context, kind);
  const { label, path, codeTitle, nameTitle, deleteMessage } = simpleCategoryConfig[kind];
  const listLabel = categorieTabs.find((tab) => tab.path === path)?.label.toLocaleLowerCase("vi-VN") ?? label;
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [selectedDeleteId, setSelectedDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setActions([{ type: "add", text: `Thêm ${listLabel}`, onClick: () => navigate(`${path}/new`) }]);
    return () => setActions([]);
  }, [setActions, navigate, listLabel, path]);
  const filteredRecords = searchItems(records, keyword, (record) => [record.code, record.name]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredRecords.length / pageSize)));
  const columns: TableColumn<Industry>[] = [
    { key: "index", title: "STT", width: "12%", align: "center", render: (_, __, index) => (currentPage - 1) * pageSize + index + 1 },
    { key: "code", title: codeTitle, dataIndex: "code", width: "14%", align: "center" },
    { key: "name", title: nameTitle, dataIndex: "name", width: "26%" },
    { key: "description", title: "Mô tả", dataIndex: "description", width: "30%" },
    {
      key: "actions", title: "Hành động", width: "18%", align: "center",
      render: (_, record) => (
        <div className={styles.rowActions}>
          <button type="button" className={styles.iconButton} aria-label={`Chi tiết ${label} ${record.name}`} onClick={() => navigate(`${path}/${encodeURIComponent(record.id)}`)}>
            <img src={infoIcon} alt="" />
          </button>
          <button type="button" className={styles.iconButton} aria-label={`Xóa ${label} ${record.name}`} onClick={() => setSelectedDeleteId(record.id)}>
            <img src={deleteIcon} alt="" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.list}>
      <div className={styles.searchGroup}>
        <span className={styles.searchLabel}>Tìm kiếm</span>
        <Search value={keyword} placeholder={`Tìm bằng mã/tên ${listLabel}`} onChange={(text) => { setKeyword(text); setPage(1); }} />
      </div>
      <Table columns={columns} data={filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize)} rowKey="id" />
      <Pagination total={filteredRecords.length} currentPage={currentPage} pageSize={pageSize} onChange={setPage} className={styles.pagination} />
      {createPortal(
        <ConfirmModal open={selectedDeleteId !== null} message={deleteMessage}
          onCancel={() => setSelectedDeleteId(null)}
          onConfirm={() => {
            setRecords((previous) => previous.filter((record) => record.id !== selectedDeleteId));
            setSelectedDeleteId(null);
          }} />,
        document.body,
      )}
    </div>
  );
};

export const FieldList = () => {
  const { records, fields, setFields, setActions } = useOutletContext<IndustryContext>();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [industry, setIndustry] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const [selectedDeleteId, setSelectedDeleteId] = useState<string | null>(null);
  const industryNames = new Map(records.map((record) => [record.id, record.name]));
  const filters = ["Tất cả", ...Array.from(new Set(records.map((record) => record.name)))];
  const filteredRecords = searchItems(fields, keyword, (field) => [field.code, field.name])
    .filter((field) => industry === "Tất cả" || field.industryIds.some((id) => industryNames.get(id) === industry));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredRecords.length / pageSize)));

  useEffect(() => {
    setActions([{ type: "add", text: "Thêm lĩnh vực", onClick: () => navigate(`${fieldPath}/new`) }]);
    return () => setActions([]);
  }, [setActions, navigate]);

  const columns: TableColumn<FieldRecord>[] = [
    { key: "index", title: "STT", width: "7%", align: "center", render: (_, __, index) => (currentPage - 1) * pageSize + index + 1 },
    { key: "code", title: "Mã lĩnh vực", dataIndex: "code", width: "10%" },
    { key: "name", title: "Tên lĩnh vực", dataIndex: "name", width: "21%" },
    { key: "description", title: "Mô tả", dataIndex: "description", width: "21%" },
    {
      key: "industries", title: "Ngành", width: "27%",
      render: (_, field) => field.industryIds.map((id) => industryNames.get(id)).filter(Boolean).join(", ") || "--",
    },
    {
      key: "actions", title: "Hành động", width: "14%", align: "center",
      render: (_, field) => (
        <div className={styles.rowActions}>
          <button type="button" className={styles.iconButton} aria-label={`Chi tiết lĩnh vực ${field.name}`} onClick={() => navigate(`${fieldPath}/${encodeURIComponent(field.id)}`)}>
            <img src={infoIcon} alt="" />
          </button>
          <button type="button" className={styles.iconButton} aria-label={`Xóa lĩnh vực ${field.name}`} onClick={() => setSelectedDeleteId(field.id)}>
            <img src={deleteIcon} alt="" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.list}>
      <div className={styles.fieldToolbar}>
        <Filter label="Ngành" filters={filters} value={industry} onChange={(value) => { setIndustry(value); setPage(1); }} />
        <Search value={keyword} placeholder="Tìm bằng mã/tên lĩnh vực" onChange={(text) => { setKeyword(text); setPage(1); }} />
      </div>
      <Table columns={columns} data={filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize)} rowKey="id" />
      <Pagination total={filteredRecords.length} currentPage={currentPage} pageSize={pageSize} onChange={setPage} className={styles.pagination} />
      {createPortal(
        <ConfirmModal open={selectedDeleteId !== null} message="Bạn chắc chắn muốn xóa lĩnh vực này?"
          onCancel={() => setSelectedDeleteId(null)}
          onConfirm={() => {
            setFields((previous) => previous.filter((field) => field.id !== selectedDeleteId));
            setSelectedDeleteId(null);
          }} />,
        document.body,
      )}
    </div>
  );
};

const createSubgroup = (): FieldSubgroup => ({ id: crypto.randomUUID(), name: "", description: "" });

const FieldForm = ({ mode, record }: { mode: CategoryFormMode; record?: FieldRecord }) => {
  const { records, fields, setFields } = useOutletContext<IndustryContext>();
  const navigate = useNavigate();
  const id = useId();
  const readOnly = mode === "view";
  const detailPath = record ? `${fieldPath}/${encodeURIComponent(record.id)}` : fieldPath;
  const [name, setName] = useState(record?.name ?? "");
  const [code, setCode] = useState(record?.code ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [industryIds, setIndustryIds] = useState<string[]>(() => [...(record?.industryIds ?? [])]);
  const [groups, setGroups] = useState<FieldSubgroup[]>(() => record
    ? (record.groups ?? []).map((group) => ({ ...group }))
    : [createSubgroup(), createSubgroup()]);
  const [errors, setErrors] = useState<Partial<Record<"name" | "code", string>>>({});

  const updateGroup = (groupId: string, key: "name" | "description", value: string) => {
    if (readOnly) return;
    setGroups((previous) => previous.map((group) => group.id === groupId ? { ...group, [key]: value } : group));
  };
  const groupRows = Array.from({ length: Math.ceil(groups.length / 2) }, (_, index) => groups.slice(index * 2, index * 2 + 2));

  return (
    <form className={`content ${styles.industryForm} ${styles.fieldForm}`} noValidate onSubmit={(event) => {
      event.preventDefault();
      if (readOnly) return;
      const nextErrors: typeof errors = {};
      const trimmedName = name.trim();
      const trimmedCode = code.trim();
      if (!trimmedName) nextErrors.name = "Vui lòng nhập tên lĩnh vực.";
      if (!trimmedCode) nextErrors.code = "Vui lòng nhập mã lĩnh vực.";
      else if (fields.some((field) => field.id !== record?.id && field.code.toLocaleLowerCase("vi-VN") === trimmedCode.toLocaleLowerCase("vi-VN"))) {
        nextErrors.code = "Mã lĩnh vực đã tồn tại.";
      }
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.code) {
        document.getElementById(`${id}-${nextErrors.name ? "name" : "code"}`)?.focus();
        return;
      }
      const field: FieldRecord = {
        id: record?.id ?? crypto.randomUUID(), name: trimmedName, code: trimmedCode, description: description.trim(),
        industryIds: industryIds.filter((industryId) => records.some((record) => record.id === industryId)),
        groups: groups.map((group) => ({ ...group, name: group.name.trim(), description: group.description.trim() }))
          .filter((group) => group.name || group.description),
      };
      setFields((previous) => record
        ? previous.map((item) => item.id === record.id ? field : item)
        : [field, ...previous]);
      navigate(mode === "edit" ? detailPath : fieldPath);
    }}>
      <h1 className="h1">{mode === "create" ? "Thêm lĩnh vực" : readOnly ? "Chi tiết lĩnh vực" : "Chỉnh sửa lĩnh vực"}</h1>
      <div className={styles.formColumns}>
        <div className={styles.formFields}>
          <Input id={`${id}-name`} name="name" label="Tên lĩnh vực" required placeholder="Nhập tên lĩnh vực"
            value={name} readOnly={readOnly} onChange={(text) => { setName(text); setErrors((previous) => ({ ...previous, name: undefined })); }} error={errors.name} />
          <Input id={`${id}-code`} name="code" label="Mã lĩnh vực" required placeholder="Nhập mã lĩnh vực"
            value={code} readOnly={readOnly} onChange={(text) => { setCode(text); setErrors((previous) => ({ ...previous, code: undefined })); }} error={errors.code} />
        </div>
        <div className={styles.formFields}>
          <Input label="Mô tả" name="description" placeholder="Nhập mô tả lĩnh vực" value={description} readOnly={readOnly} onChange={setDescription} />
          <Select label="Ngành" name="industries" placeholder="Chọn ngành" multiple readOnly={readOnly} className={styles.fieldSelect}
            options={records.map((industry) => ({ label: industry.name, value: industry.id }))}
            value={industryIds} onChange={(value) => setIndustryIds(Array.isArray(value) ? value : [])} />
        </div>
      </div>
      <section className={styles.groupSection} aria-labelledby={`${id}-groups`}>
        <h2 id={`${id}-groups`} className={inputStyles["input-label"]}>Nhóm con</h2>
        <div className={styles.subgroupsPanel}>
          <div className={styles.subgroupsRows}>
            {groupRows.map((row, rowIndex) => (
              <div key={row[0].id} className={styles.subgroupRow}>
              {row.map((group, columnIndex) => (
              <section key={group.id} className={styles.subgroup} aria-labelledby={`${id}-${group.id}-title`}>
                <div className={styles.subgroupHeader}>
                  <h3 id={`${id}-${group.id}-title`} className={styles.subgroupTitle}>Nhóm con {rowIndex * 2 + columnIndex + 1}</h3>
                  {!readOnly && <button type="button" className={styles.iconButton} aria-label={`Xóa nhóm con ${rowIndex * 2 + columnIndex + 1}`}
                    onClick={() => setGroups((previous) => previous.filter((item) => item.id !== group.id))}>
                    <img src={minusCircle} alt="" />
                  </button>}
                </div>
                <div className={`${styles.formFields} ${styles.subgroupFields}`}>
                  <Input className={styles.subgroupInput} label="Tên nhóm" name={`group-${group.id}-name`} placeholder="Nhập tên nhóm con" value={group.name} readOnly={readOnly}
                    onChange={(text) => updateGroup(group.id, "name", text)} />
                  <Input className={styles.subgroupInput} label="Mô tả" name={`group-${group.id}-description`} placeholder="Nhập mô tả nhóm" value={group.description} readOnly={readOnly}
                    onChange={(text) => updateGroup(group.id, "description", text)} />
                </div>
              </section>
              ))}
              </div>
            ))}
            {readOnly && groups.length === 0 && <p>Chưa có nhóm con.</p>}
          </div>
          {!readOnly && <div className={styles.subgroupActions}>
            <button type="button" className={styles.addSubgroup} onClick={() => {
              const group = createSubgroup();
              setGroups((previous) => [...previous, group]);
            }}>
              <img src={plusCircle} alt="" />
              Thêm nhóm con
            </button>
          </div>}
        </div>
      </section>
      <div className={styles.formActions}>
        <Button text={readOnly ? "Đóng" : "Hủy"} primary={false} onClick={() => navigate(mode === "edit" ? detailPath : fieldPath)} />
        <Button text={readOnly ? "Chỉnh sửa" : "Lưu"} type={readOnly ? "button" : "submit"} onClick={readOnly ? () => navigate(`${detailPath}/edit`) : undefined} />
      </div>
    </form>
  );
};

export const FieldPage = ({ mode }: { mode: CategoryFormMode }) => {
  const { fieldId } = useParams();
  const { fields } = useOutletContext<IndustryContext>();
  const record = mode === "create" ? undefined : fields.find((field) => field.id === fieldId);
  if (mode !== "create" && !record) return <MissingCategory label="lĩnh vực" path={fieldPath} />;
  return <FieldForm key={`${mode}-${record?.id ?? "new"}`} mode={mode} record={record} />;
};

const CategoryForm = ({ mode, record, kind }: { mode: CategoryFormMode; record?: Industry; kind: SimpleCategoryKind }) => {
  const context = useOutletContext<IndustryContext>();
  const { records, setRecords } = getCategoryData(context, kind);
  const { label, path, nameTitle, codeTitle } = simpleCategoryConfig[kind];
  const navigate = useNavigate();
  const id = useId();
  const readOnly = mode === "view";
  const detailPath = record ? `${path}/${encodeURIComponent(record.id)}` : path;
  const [name, setName] = useState(record?.name ?? "");
  const [code, setCode] = useState(record?.code ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [errors, setErrors] = useState<Partial<Record<"name" | "code", string>>>({});

  return (
    <form className={`content ${styles.industryForm}`} noValidate onSubmit={(event) => {
      event.preventDefault();
      if (readOnly) return;
      const nextErrors: typeof errors = {};
      const trimmedName = name.trim();
      const trimmedCode = code.trim();
      if (!trimmedName) nextErrors.name = `Vui lòng nhập tên ${label}.`;
      if (!trimmedCode) nextErrors.code = `Vui lòng nhập mã ${label}.`;
      else if (records.some((item) => item.id !== record?.id && item.code.toLocaleLowerCase("vi-VN") === trimmedCode.toLocaleLowerCase("vi-VN"))) {
        nextErrors.code = `Mã ${label} đã tồn tại.`;
      }
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.code) {
        document.getElementById(`${id}-${nextErrors.name ? "name" : "code"}`)?.focus();
        return;
      }
      const category: Industry = { id: record?.id ?? crypto.randomUUID(), name: trimmedName, code: trimmedCode, description: description.trim() };
      setRecords((previous) => record
        ? previous.map((item) => item.id === record.id ? category : item)
        : [category, ...previous]);
      navigate(mode === "edit" ? detailPath : path);
    }}>
      <h1 className="h1">{`${mode === "create" ? "Thêm" : readOnly ? "Chi tiết" : "Chỉnh sửa"} ${label}`}</h1>
      <div className={styles.formColumns}>
        <div className={styles.formFields}>
          <Input id={`${id}-name`} name="name" label={nameTitle} required placeholder={`Nhập ${nameTitle.charAt(0).toLowerCase()}${nameTitle.slice(1)}`}
            value={name} readOnly={readOnly} onChange={(text) => { setName(text); setErrors((previous) => ({ ...previous, name: undefined })); }} error={errors.name} />
          <Input id={`${id}-code`} name="code" label={codeTitle} required placeholder={`Nhập ${codeTitle.charAt(0).toLowerCase()}${codeTitle.slice(1)}`}
            value={code} readOnly={readOnly} onChange={(text) => { setCode(text); setErrors((previous) => ({ ...previous, code: undefined })); }} error={errors.code} />
        </div>
        <div className={styles.descriptionField}>
          <label htmlFor={`${id}-description`} className={inputStyles["input-label"]}>Mô tả</label>
          <textarea id={`${id}-description`} name="description" className={`${inputStyles["input-element"]} ${styles.description}`}
            placeholder={readOnly ? "-" : "Nhập mô tả"} readOnly={readOnly} value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
      </div>
      <div className={styles.formActions}>
        <Button text={readOnly ? "Đóng" : "Hủy"} primary={false} onClick={() => navigate(mode === "edit" ? detailPath : path)} />
        <Button text={readOnly ? "Chỉnh sửa" : "Lưu"} type={readOnly ? "button" : "submit"} onClick={readOnly ? () => navigate(`${detailPath}/edit`) : undefined} />
      </div>
    </form>
  );
};

const MissingCategory = ({ label, path }: { label: string; path: string }) => {
  const navigate = useNavigate();
  return (
      <section className={`content ${styles.industryForm}`}>
        <h1 className="h1">Không tìm thấy {label}</h1>
        <p role="status">Dữ liệu không tồn tại hoặc đã bị xóa.</p>
        <div className={styles.formActions}><Button text="Đóng" primary={false} onClick={() => navigate(path)} /></div>
      </section>
  );
};

export const CategoryPage = ({ mode, kind }: { mode: CategoryFormMode; kind: SimpleCategoryKind }) => {
  const params = useParams();
  const context = useOutletContext<IndustryContext>();
  const { records } = getCategoryData(context, kind);
  const { label, path, param } = simpleCategoryConfig[kind];
  const recordId = params[param];
  const record = mode === "create" ? undefined : records.find((item) => item.id === recordId);

  if (mode !== "create" && !record) return <MissingCategory label={label} path={path} />;
  return <CategoryForm key={`${kind}-${mode}-${record?.id ?? "new"}`} mode={mode} record={record} kind={kind} />;
};

const Categorie = () => {
  const context = useOutletContext<MainContext>();
  const [records, setRecords] = useState(initialIndustries);
  const [fields, setFields] = useState(initialFields);
  const [markets, setMarkets] = useState(initialMarkets);
  const [targetCustomers, setTargetCustomers] = useState(initialTargetCustomers);
  const location = useLocation();
  const outletContext: IndustryContext = {
    ...context, records, setRecords, fields, setFields, markets, setMarkets,
    targetCustomers, setTargetCustomers,
  };
  const activeTab = categorieTabs.find((tab) => tab.path === location.pathname.replace(/\/+$/, ""));
  if (!activeTab) {
    return <Outlet context={outletContext} />;
  }
  const title =
    activeTab?.title ??
    `Danh sách ${(activeTab?.label ?? categorieTabs[0].label).toLocaleLowerCase("vi-VN")}`;
  return (
    <div className={`content ${styles.page}`}>
      <h1 className="h1">{title}</h1>
      <div className={styles.tabs}><TabNavigation tabs={categorieTabs} /></div>
      <Outlet context={outletContext} />
    </div>
  );
};

export default Categorie;
