import { useSyncExternalStore } from "react";
import Status from "../../components/Status/Status";
import {
  addClub,
  emptyClub,
  getClubSnapshot,
  removeClub,
  subscribeClubs,
} from "../../data/clubs.mock";
import { fieldOptions, marketOptions, industryOptions } from "../../constants/options";
import type { ClubRecord } from "../../types/typesClub";
import { clubLabel, validateClub } from "../../utils/club";
import { normalizeText } from "../../utils/search";
import { withAllOption } from "../../utils/optionsCustomer";
import { usePermission } from "../../hooks/usePermission";
import ClubList from "./ClubList";
import styles from "./Club.module.css";

const csvHeaders = [
  "Mã câu lạc bộ",
  "Tên câu lạc bộ",
  "Ngành",
  "Lĩnh vực",
  "Thị trường",
  "Tình trạng hoạt động",
];
// Chấp nhận mã hoặc nhãn option trong CSV, không tự chọn giá trị không tồn tại.
const optionValue = (options: typeof fieldOptions, label: string) =>
  options.find((item) =>
    [normalizeText(item.label), normalizeText(item.value)].includes(normalizeText(label)),
  )?.value ?? "";
// Kiểm tra toàn bộ file trước khi tạo bất kỳ bản ghi nào.
const prepareImport = (rows: Record<string, string>[]) => {
  const codes = new Set(getClubSnapshot().clubs.map((item) => normalizeText(item.code)));
  const records = rows.map((row, index) => {
    const values = {
      ...emptyClub(),
      code: row[csvHeaders[0]],
      nameVi: row[csvHeaders[1]],
      industry: optionValue(industryOptions, row[csvHeaders[2]]),
      field: optionValue(fieldOptions, row[csvHeaders[3]]),
      market: optionValue(marketOptions, row[csvHeaders[4]]),
      isActive: row[csvHeaders[5]] === "Đang hoạt động",
    };
    const errors = validateClub(values);
    const code = normalizeText(values.code);
    if (codes.has(code)) errors.code = "Mã câu lạc bộ bị trùng.";
    if (!["Đang hoạt động", "Ngưng hoạt động"].includes(row[csvHeaders[5]]))
      errors.isActive = "Tình trạng hoạt động không hợp lệ.";
    if (Object.keys(errors).length)
      throw new Error(`Dòng ${index + 2}: ${Object.values(errors).join(" ")}`);
    codes.add(code);
    return values;
  });
  return () => records.forEach(addClub);
};
// Danh sách theo frame 1:9389, cùng nguồn dữ liệu với các form Club.
const Club = () => {
  const snapshot = useSyncExternalStore(subscribeClubs, getClubSnapshot);
  const { hasPermission } = usePermission();
  // Đếm một lần để bảng và tìm kiếm dùng cùng số thành viên của từng Club.
  const memberCounts = new Map<string, number>();
  for (const customer of snapshot.customers) {
    memberCounts.set(customer.clubId, (memberCounts.get(customer.clubId) ?? 0) + 1);
  }
  return (
    <ClubList
      title="Danh sách câu lạc bộ"
      records={snapshot.clubs}
      columns={[
        { key: "nameVi", title: "Tên câu lạc bộ", dataIndex: "nameVi" },
        {
          key: "field",
          title: "Lĩnh vực",
          render: (_value, club) => clubLabel(fieldOptions, club.field),
        },
        {
          key: "market",
          title: "Thị trường",
          width: "max(128px, calc(160px * var(--s)))",
          render: (_value, club) => clubLabel(marketOptions, club.market),
        },
        {
          key: "members",
          title: "Số lượng thành viên",
          width: "max(152px, calc(190px * var(--s)))",
          align: "center",
          render: (_value, club) =>
            memberCounts.get(club.id) ?? 0,
        },
        {
          key: "isActive",
          title: "Tình trạng hoạt động",
          width: "max(152px, calc(190px * var(--s)))",
          render: (_value, club) => (
            <Status
              text={club.isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
              status={club.isActive ? "success" : "error"}
            />
          ),
        },
      ]}
      getFields={(club: ClubRecord) => [
        club.code,
        club.nameVi,
        clubLabel(fieldOptions, club.field),
        clubLabel(marketOptions, club.market),
        memberCounts.get(club.id) ?? 0,
        club.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
      ]}
      filters={[
        {
          key: "field",
          label: "Lĩnh vực",
          options: withAllOption(fieldOptions),
          matches: (club, value) => club.field === value,
        },
        {
          key: "market",
          label: "Thị trường",
          options: withAllOption(marketOptions),
          matches: (club, value) => club.market === value,
        },
      ]}
      menu={(club) => [
        { key: "detail", label: "Chi tiết câu lạc bộ", path: `/clubs/${club.id}` },
        { key: "committee", label: "Ban điều hành", path: `/clubs/${club.id}/committee` },
        {
          key: "customers",
          label: "Danh sách khách hàng",
          path: `/clubs/${club.id}/customers/enterprise`,
        },
        ...(hasPermission("2.2")
          ? [{ key: "delete", label: "Xóa", danger: true }]
          : []),
      ]}
      addPath="/clubs/new"
      canCreate={hasPermission("2.5")}
      canExport={hasPermission("2.1")}
      deleteMessage="Bạn có muốn xóa câu lạc bộ này?"
      onDelete={(club) => removeClub(club.id)}
      csvHeaders={csvHeaders}
      csvRow={(club) => [
        club.code,
        club.nameVi,
        clubLabel(industryOptions, club.industry),
        clubLabel(fieldOptions, club.field),
        clubLabel(marketOptions, club.market),
        club.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
      ]}
      prepareImport={prepareImport}
      tableClass={styles["club-table"]}
    />
  );
};
export default Club;
