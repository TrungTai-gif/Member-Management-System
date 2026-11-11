import { useSyncExternalStore } from "react";
import { useParams } from "react-router-dom";
import {
  addBoard,
  emptyBoard,
  getClub,
  getClubSnapshot,
  removeBoard,
  subscribeClubs,
} from "../../../data/clubs.mock";
import type { BoardRecord } from "../../../types/typesClub";
import { validateBoard } from "../../../utils/club";
import { normalizeText } from "../../../utils/search";
import { usePermission } from "../../../hooks/usePermission";
import ClubList from "../ClubList";
import ClubNotice from "../ClubNotice";
import styles from "../Club.module.css";

const headers = [
  "Mã BĐH",
  "Họ và tên",
  "Giới tính",
  "Ngày sinh",
  "Số điện thoại",
  "Đơn vị",
  "Chức vụ",
  "Chức danh câu lạc bộ",
  "Nhiệm kỳ",
];
// Ban điều hành được lọc theo Club; form và danh sách cùng một store.
const CommitteeList = () => {
  const { clubId = "" } = useParams();
  const { hasPermission } = usePermission();
  const snapshot = useSyncExternalStore(subscribeClubs, getClubSnapshot);
  if (!getClub(clubId)) return <ClubNotice />;
  const records = snapshot.boards.filter((record) => record.clubId === clubId);
  const terms = Array.from(
    new Set(
      records.flatMap((record) =>
        record.terms
          .split(",")
          .map((term) => term.trim())
          .filter(Boolean),
      ),
    ),
  );
  // Chỉ ghi dữ liệu sau khi tất cả dòng import đã hợp lệ.
  const prepareImport = (rows: Record<string, string>[]) => {
    const codes = new Set(
      records.filter((item) => item.code).map((item) => normalizeText(item.code)),
    );
    const values = rows.map((row, index) => {
      const value = {
        ...emptyBoard(),
        code: row[headers[0]],
        fullName: row[headers[1]],
        gender:
          row[headers[2]] === "Nam"
            ? ("male" as const)
            : row[headers[2]] === "Nữ"
              ? ("female" as const)
              : ("" as const),
        birthday: row[headers[3]],
        phone: row[headers[4]],
        unit: row[headers[5]],
        position: row[headers[6]],
        clubTitle: row[headers[7]],
        terms: row[headers[8]],
      };
      const errors = validateBoard(value);
      if (row[headers[2]] && !["Nam", "Nữ"].includes(row[headers[2]]))
        errors.gender = "Giới tính không hợp lệ.";
      if (value.code && codes.has(normalizeText(value.code))) errors.code = "Mã BĐH bị trùng.";
      if (Object.keys(errors).length)
        throw new Error(`Dòng ${index + 2}: ${Object.values(errors).join(" ")}`);
      if (value.code) codes.add(normalizeText(value.code));
      return value;
    });
    return () => {
      if (!getClub(clubId)) throw new Error("Câu lạc bộ không còn tồn tại.");
      values.forEach((value) => addBoard(clubId, value));
    };
  };
  return (
    <ClubList
      title="Danh sách ban điều hành"
      records={records}
      columns={[
        { key: "fullName", title: "Họ và tên", dataIndex: "fullName" },
        { key: "terms", title: "Nhiệm kỳ", dataIndex: "terms" },
        { key: "clubTitle", title: "Chức vụ", dataIndex: "clubTitle" },
      ]}
      getFields={(record: BoardRecord) => [
        record.code,
        record.fullName,
        record.terms,
        record.clubTitle,
        record.phone,
      ]}
      filters={[
        {
          key: "term",
          label: "Nhiệm kỳ",
          options: [
            { label: "Tất cả", value: "" },
            ...terms.map((term) => ({ label: term, value: term })),
          ],
          matches: (record, value) =>
            record.terms
              .split(",")
              .map((term) => term.trim())
              .includes(value),
        },
      ]}
      menu={(record) => [
        { key: "detail", label: "Chi tiết", path: `/clubs/${clubId}/committee/${record.id}` },
        ...(hasPermission("2.3")
          ? [
              { key: "edit", label: "Chỉnh sửa", path: `/clubs/${clubId}/committee/${record.id}/edit` },
              { key: "delete", label: "Xóa", danger: true },
            ]
          : []),
      ]}
      addPath={`/clubs/${clubId}/committee/new`}
      canCreate={hasPermission("2.3")}
      canExport={hasPermission("2.1")}
      deleteMessage="Bạn có muốn xóa ban điều hành này?"
      onDelete={(record) => removeBoard(clubId, record.id)}
      csvHeaders={headers}
      csvRow={(record) => [
        record.code,
        record.fullName,
        record.gender === "male" ? "Nam" : record.gender === "female" ? "Nữ" : "",
        record.birthday,
        record.phone,
        record.unit,
        record.position,
        record.clubTitle,
        record.terms,
      ]}
      prepareImport={prepareImport}
      tableClass={styles["board-table"]}
    />
  );
};
export default CommitteeList;
