import { useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FormSection from "../../../features/Customers/FormSection/FormSection";
import {
  addBoard,
  emptyBoard,
  getBoard,
  getClub,
  getClubSnapshot,
  subscribeClubs,
  updateBoard,
} from "../../../data/clubs.mock";
import { boardTermOptions, genderOptions } from "../../../constants/options";
import type { BoardValues, ClubMode } from "../../../types/typesClub";
import type { Errors } from "../../../types/typesCustomer";
import { updateClubErrors, validateBoard } from "../../../utils/club";
import { TODAY } from "../../../utils/validate/validateCommon";
import { normalizeText } from "../../../utils/search";
import { FormFields, FormShell, type Field } from "../FormFields";
import ClubNotice from "../ClubNotice";
import styles from "../Club.module.css";

const personalFields: Field[] = [
  { name: "code", label: "Mã BĐH", placeholder: "Nhập mã ban điều hành" },
  { name: "fullName", label: "Họ và tên" },
  { name: "gender", label: "Giới tính", type: "radio", options: genderOptions },
  { name: "birthday", label: "Ngày sinh", type: "date", max: TODAY },
  { name: "phone", label: "Số điện thoại", type: "tel" },
  { name: "unit", label: "Đơn vị" },
  { name: "position", label: "Chức vụ" },
];
// Một bản JSX cho thêm, xem và cập nhật ban điều hành.
const CommitteeFields = ({
  mode,
  initialValues,
  clubId,
  id,
}: {
  mode: ClubMode;
  initialValues: BoardValues;
  clubId: string;
  id?: string;
}) => {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const readOnly = mode === "view";
  const terms = values.terms.split(",").map((term) => term.trim()).filter(Boolean);
  // Dùng lựa chọn nhiệm kỳ chung và giữ các giá trị đã lưu từ CSV.
  const termOptions = Array.from(
    new Set([...boardTermOptions.map((option) => option.label), ...terms]),
  ).map((term) => ({ label: term, value: term }));
  // Kiểm tra ô vừa nhập ngay; lỗi form trống chỉ xuất hiện khi submit.
  const change = (name: string, value: string | string[]) => {
    if (readOnly) return;
    const nextValue = name === "terms" && Array.isArray(value) ? value.join(", ") : value;
    const nextValues = { ...values, [name]: nextValue };
    setValues(nextValues);
    const checked = validate(nextValues);
    setErrors((current) => updateClubErrors(current, checked, { [name]: nextValue }));
  };
  // Không cho trùng mã BĐH trong cùng Club khi mã được nhập.
  const validate = (nextValues: BoardValues = values) => {
    const next = validateBoard(nextValues);
    if (
      nextValues.code &&
      getClubSnapshot().boards.some(
        (record) =>
          record.clubId === clubId &&
          record.id !== id &&
          normalizeText(record.code) === normalizeText(nextValues.code),
      )
    )
      next.code = "Mã BĐH đã tồn tại.";
    return next;
  };
  // Chỉ điều hướng khi store xác nhận đúng bản ghi đã được ghi.
  const save = () => {
    const saved =
      mode === "edit"
        ? Boolean(id && updateBoard(clubId, id, values))
        : Boolean(addBoard(clubId, values));
    if (!saved) return "Bản ghi hoặc câu lạc bộ không còn tồn tại.";
    navigate(`/clubs/${clubId}/committee`);
    return undefined;
  };
  return (
    <FormShell
      title={
        mode === "view"
          ? "Chi tiết ban điều hành"
          : mode === "edit"
            ? "Chỉnh sửa ban điều hành"
            : "Thêm ban điều hành"
      }
      readOnly={readOnly}
      errors={errors}
      setErrors={setErrors}
      validate={validate}
      onClose={() => navigate(`/clubs/${clubId}/committee`)}
      onSave={save}
      saveLabel={mode === "edit" ? "Lưu" : "Thêm"}
      className={styles["board-form"]}
    >
      <div className={styles["form-columns"]}>
        <FormSection title="1. Thông tin cá nhân">
          <FormFields
            fields={personalFields}
            values={values}
            readOnly={readOnly}
            errors={errors}
            onChange={change}
          />
        </FormSection>
        <FormSection title="2. Về Câu lạc bộ">
          <FormFields
            fields={[
              { name: "clubTitle", label: "Chức danh câu lạc bộ" },
              {
                name: "terms",
                label: "Nhiệm kỳ",
                type: "select",
                multiple: true,
                options: termOptions,
                placeholder: "Chọn nhiệm kỳ (được phép chọn nhiều)",
              },
            ]}
            values={{ ...values, terms }}
            readOnly={readOnly}
            errors={errors}
            onChange={change}
          />
        </FormSection>
      </div>
    </FormShell>
  );
};
// Không hiển thị thành viên của Club khác khi ID bị nhập sai.
const CommitteeForm = ({ mode }: { mode: ClubMode }) => {
  const { clubId = "", id } = useParams();
  useSyncExternalStore(subscribeClubs, getClubSnapshot);
  const board = getBoard(clubId, id);
  if (!getClub(clubId) || (mode !== "create" && !board)) return <ClubNotice />;
  return (
    <CommitteeFields
      key={`${clubId}-${id ?? "new"}-${mode}`}
      clubId={clubId}
      id={id}
      mode={mode}
      initialValues={board ?? emptyBoard()}
    />
  );
};
export default CommitteeForm;
