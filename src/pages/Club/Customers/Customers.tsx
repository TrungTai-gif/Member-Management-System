import { useSyncExternalStore } from "react";
import { useParams } from "react-router-dom";
import TabNavigation from "../../../components/TabNavigation/TabNavigation";
import Status from "../../../components/Status/Status";
import type { TableColumn } from "../../../components/Table/Table";
import {
  addClubCustomer,
  emptyClubCustomer,
  getClub,
  getClubSnapshot,
  removeClubCustomer,
  subscribeClubs,
} from "../../../data/clubs.mock";
import {
  fieldOptions,
  industryOptions,
  marketOptions,
  targetCustomerOptions,
} from "../../../constants/options";
import type { ClubCustomer, CustomerKind, PartnerKind } from "../../../types/typesClub";
import type { Gender } from "../../../types/typesCustomer";
import { withAllOption } from "../../../utils/optionsCustomer";
import { clubLabel, validateClubCustomer } from "../../../utils/club";
import { normalizeText } from "../../../utils/search";
import { usePermission } from "../../../hooks/usePermission";
import ClubList, { type FilterSpec } from "../ClubList";
import ClubNotice from "../ClubNotice";
import styles from "../Club.module.css";

const labels = {
  enterprise: "Khách hàng doanh nghiệp",
  individual: "Khách hàng cá nhân",
  partner: "Đối tác",
};
const headers = [
  "Mã đăng nhập",
  "Mã thẻ",
  "Tên",
  "Email",
  "Số điện thoại",
  "Ngày sinh",
  "Giới tính",
  "Ngành",
  "Lĩnh vực",
  "Địa chỉ",
  "Thị trường",
  "Khách hàng mục tiêu",
  "Loại đối tác",
  "Phân loại",
  "Email khu vực",
  "Doanh nghiệp",
  "Họ tên lãnh đạo",
  "Chức vụ lãnh đạo",
  "Điện thoại lãnh đạo",
  "Giới tính lãnh đạo",
  "Email lãnh đạo",
  "Họ tên phụ trách",
  "Chức vụ phụ trách",
  "Điện thoại phụ trách",
  "Giới tính phụ trách",
  "Email phụ trách",
  "Tình trạng hoạt động",
];
// Dùng một định nghĩa tên cho danh sách, tìm kiếm và CSV.
const customerName = (record: ClubCustomer) =>
  record.kind === "enterprise" || record.partnerType === "company"
    ? record.nameVi
    : record.fullName;
// Giữ đầy đủ trường bắt buộc trong CSV, không tạo dữ liệu liên hệ giả khi import.
const csvRow = (record: ClubCustomer): string[] => [
  record.loginCode,
  record.cardCode,
  customerName(record),
  record.email,
  record.phone,
  record.birthday,
  record.gender,
  record.industry,
  record.field,
  record.headOffice,
  record.markets.join("|"),
  record.targetCustomers.join("|"),
  record.partnerType,
  record.category,
  record.emailRegion,
  record.organisationId,
  record.leader.fullName,
  record.leader.position,
  record.leader.phone,
  record.leader.gender,
  record.leader.email,
  record.contacts[0]?.fullName ?? "",
  record.contacts[0]?.position ?? "",
  record.contacts[0]?.phone ?? "",
  record.contacts[0]?.gender ?? "",
  record.contacts[0]?.email ?? "",
  record.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
];

// Ba tab dùng chung danh sách nhưng giữ dữ liệu và thao tác trong đúng Club hiện tại.
const Customers = ({ kind }: { kind: CustomerKind }) => {
  const { clubId = "" } = useParams();
  const { hasPermission } = usePermission();
  const snapshot = useSyncExternalStore(subscribeClubs, getClubSnapshot);
  if (!getClub(clubId)) return <ClubNotice />;
  const records = snapshot.customers.filter(
    (record) => record.clubId === clubId && record.kind === kind,
  );
  const base = `/clubs/${clubId}/customers`;
  const columns: TableColumn<ClubCustomer>[] = [
    {
      key: "loginCode",
      title: kind === "partner" ? "Mã đối tác" : "Mã Khách hàng",
      dataIndex: "loginCode",
      width: kind === "partner" ? "calc(120px * var(--s))" : "max(120px, calc(150px * var(--s)))",
      align: "center",
    },
    {
      key: "name",
      title:
        kind === "enterprise" ? "Tên Khách hàng" : kind === "partner" ? "Tên đối tác" : "Họ và tên",
      render: (_value, record) => customerName(record),
    },
  ];
  if (kind === "individual")
    columns.push(
      { key: "email", title: "Email", dataIndex: "email" },
      {
        key: "industry",
        title: "Ngành",
        render: (_value, record) => clubLabel(industryOptions, record.industry),
      },
    );
  if (kind !== "partner")
    columns.push({
      key: "field",
      title: "Lĩnh vực",
      render: (_value, record) => clubLabel(fieldOptions, record.field),
    });
  if (kind === "enterprise")
    columns.push(
      {
        key: "markets",
        title: "Thị trường",
        render: (_value, record) =>
          record.markets.map((value) => clubLabel(marketOptions, value)).join(", "),
      },
      {
        key: "target",
        title: "Khách hàng mục tiêu",
        width: "max(152px, calc(190px * var(--s)))",
        render: (_value, record) =>
          record.targetCustomers.map((value) => clubLabel(targetCustomerOptions, value)).join(", "),
      },
      {
        key: "type",
        title: "Loại Khách hàng",
        render: (_value, record) =>
          record.customerType === "linked" ? "Khách hàng liên kết" : "Khách hàng đơn vị",
      },
    );
  if (kind === "partner")
    columns.push(
      {
        key: "type",
        title: "Loại đối tác",
        width: "calc(190px * var(--s))",
        render: (_value, record) =>
          record.partnerType === "company" ? "Đối tác doanh nghiệp" : "Đối tác cá nhân",
      },
      {
        key: "category",
        title: "Phân loại",
        width: "calc(110px * var(--s))",
        render: (_value, record) =>
          record.partnerType !== "company"
            ? ""
            : record.category === "vn"
              ? "Việt Nam"
              : record.category === "intl"
                ? "Quốc tế"
                : "",
      },
    );
  columns.push({
    key: "status",
    title: "Tình trạng hoạt động",
    width: "max(152px, calc(190px * var(--s)))",
    render: (_value, record) => (
      <Status
        text={record.isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
        status={record.isActive ? "success" : "error"}
      />
    ),
  });
  const filters: FilterSpec<ClubCustomer>[] =
    kind === "partner"
      ? [
          {
            key: "type",
            label: "Loại đối tác",
            options: [
              { label: "Tất cả", value: "" },
              { label: "Đối tác cá nhân", value: "individual" },
              { label: "Đối tác doanh nghiệp", value: "company" },
            ],
            matches: (record: ClubCustomer, value: string) =>
              record.partnerType === value,
          },
          {
            key: "category",
            label: "Phân loại",
            options: [
              { label: "Tất cả", value: "" },
              { label: "Việt Nam", value: "vn" },
              { label: "Quốc tế", value: "intl" },
            ],
            matches: (record: ClubCustomer, value: string) =>
              record.partnerType === "company" && record.category === value,
          },
        ]
      : kind === "individual"
        ? [
            {
              key: "industry",
              label: "Ngành",
              options: withAllOption(industryOptions),
              matches: (record: ClubCustomer, value: string) =>
                record.industry === value,
            },
            {
              key: "field",
              label: "Lĩnh vực",
              options: withAllOption(fieldOptions),
              matches: (record: ClubCustomer, value: string) =>
                record.field === value,
            },
          ]
        : [
            {
              key: "field",
              label: "Lĩnh vực",
              options: withAllOption(fieldOptions),
              matches: (record: ClubCustomer, value: string) =>
                record.field === value,
            },
            {
              key: "market",
              label: "Thị trường",
              options: withAllOption(marketOptions),
              matches: (record: ClubCustomer, value: string) =>
                record.markets.includes(value),
            },
          ];
  // Kiểm tra toàn bộ khách hàng trước khi trả callback xác nhận import.
  const prepareImport = (rows: Record<string, string>[]) => {
    const codes = new Set(
      snapshot.customers
        .filter((record) => record.clubId === clubId)
        .map((record) => normalizeText(record.loginCode)),
    );
    const entries = rows.map((row, index) => {
      const value = (column: number) => row[headers[column]];
      const partnerType: PartnerKind =
        kind === "partner"
          ? value(12) === "company"
            ? "company"
            : value(12) === "individual"
              ? "individual"
              : ""
          : "";
      const values = {
        ...emptyClubCustomer(clubId),
        loginCode: value(0),
        cardCode: value(1),
        nameVi: value(2),
        fullName: value(2),
        email: value(3),
        phone: value(4),
        birthday: value(5),
        gender: value(6) as Gender,
        industry: value(7),
        field: value(8),
        headOffice: value(9),
        markets: value(10).split("|").filter(Boolean),
        targetCustomers: value(11).split("|").filter(Boolean),
        category: value(13),
        emailRegion: value(14),
        organisationId: value(15),
        leader: {
          fullName: value(16),
          position: value(17),
          phone: value(18),
          gender: value(19) as Gender,
          email: value(20),
          birthday: "",
        },
        contacts: [
          {
            fullName: value(21),
            position: value(22),
            phone: value(23),
            gender: value(24) as Gender,
            email: value(25),
            birthday: "",
          },
        ],
        isActive: value(26) === "Đang hoạt động",
      };
      const errors = validateClubCustomer(values, kind, partnerType, clubId);
      if (kind === "partner" && !partnerType)
        errors.partnerType = "Loại đối tác phải là company hoặc individual.";
      if (codes.has(normalizeText(values.loginCode))) errors.loginCode = "Mã đăng nhập bị trùng.";
      if (!["Đang hoạt động", "Ngưng hoạt động"].includes(value(26)))
        errors.isActive = "Tình trạng hoạt động không hợp lệ.";
      if (Object.keys(errors).length)
        throw new Error(`Dòng ${index + 2}: ${Object.values(errors).join(" ")}`);
      codes.add(normalizeText(values.loginCode));
      return { values, partnerType };
    });
    return () => {
      if (!getClub(clubId)) throw new Error("Câu lạc bộ không còn tồn tại.");
      entries.forEach((entry) => addClubCustomer(clubId, kind, entry.partnerType, entry.values));
    };
  };
  return (
    <ClubList
      key={`${clubId}-${kind}`}
      title={kind === "partner" ? "Danh sách đối tác" : "Danh sách khách hàng"}
      records={records}
      columns={columns}
      getFields={(record) => [
        record.loginCode,
        record.cardCode,
        customerName(record),
        record.email,
        record.phone,
        clubLabel(industryOptions, record.industry),
        clubLabel(fieldOptions, record.field),
        ...record.markets.map((value) => clubLabel(marketOptions, value)),
      ]}
      filters={filters}
      menu={(record) => [
        { key: "detail", label: "Chi tiết", path: `${base}/${kind}/${record.id}` },
        ...((kind === "partner" || kind === "individual") && hasPermission("2.4")
          ? [{ key: "edit", label: "Chỉnh sửa", path: `${base}/${kind}/${record.id}/edit` }]
          : []),
        ...(hasPermission("2.4")
          ? [{ key: "delete", label: "Xóa", danger: true }]
          : []),
      ]}
      addPath={`${base}/${kind}/new`}
      canCreate={hasPermission("2.4")}
      canExport={hasPermission("2.1")}
      onDelete={(record) => removeClubCustomer(clubId, kind, record.id)}
      deleteMessage={
        kind === "partner" ? "Bạn có muốn xóa đối tác này?" : "Bạn có muốn xóa Khách hàng này?"
      }
      csvHeaders={headers}
      csvRow={csvRow}
      prepareImport={prepareImport}
      tableClass={styles[kind === "partner" ? "partner-table" : "customer-table"]}
    >
      <TabNavigation
        tabs={(Object.keys(labels) as CustomerKind[]).map((tab) => ({
          label: labels[tab],
          path: `${base}/${tab}`,
        }))}
      />
    </ClubList>
  );
};
export default Customers;
