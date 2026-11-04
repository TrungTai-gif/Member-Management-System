import { useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FormSection from "../../features/Customers/FormSection/FormSection";
import {
  addClub,
  emptyClub,
  getClub,
  getClubSnapshot,
  subscribeClubs,
} from "../../data/clubs.mock";
import { industryOptions, fieldOptions, marketOptions } from "../../data/options.mock";
import type { ClubMode, ClubValues } from "../../types/typesClub";
import type { Errors } from "../../types/typesCustomer";
import { validateClub } from "../../utils/club";
import { normalizeText } from "../../utils/search";
import { ClubContacts, FormFields, FormShell, type Field } from "./FormFields";
import ClubNotice from "./ClubNotice";
import styles from "./Club.module.css";

const basicFields: Field[] = [
  { name: "code", label: "Mã câu lạc bộ", required: true },
  { name: "nameVi", label: "Tên Tiếng Việt", required: true },
  { name: "nameEn", label: "Tên Tiếng Anh" },
  { name: "shortName", label: "Tên viết tắt" },
  { name: "address", label: "Địa chỉ" },
  { name: "taxCode", label: "Mã số thuế" },
  { name: "phone", label: "Số điện thoại", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "foundedDate", label: "Ngày thành lập", type: "date" },
  { name: "decision", label: "Quyết định thành lập" },
];
// Chung form thêm và chi tiết; không thêm hành động sửa Club khi Figma chưa có.
const ClubFields = ({ mode, initialValues }: { mode: ClubMode; initialValues: ClubValues }) => {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const readOnly = mode === "view";
  // Giữ bản nháp ở form cho đến khi submit hợp lệ.
  const change = (name: string, value: string | string[]) => {
    if (readOnly) return;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  };
  // Xóa lỗi liên hệ đã được sửa hợp lệ, không đụng đến lỗi ở các mục khác.
  const changeContacts = (contacts: ClubValues["contacts"]) => {
    const next = { ...values, contacts };
    setValues(next);
    const checked = validateClub(next);
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) => !key.startsWith("contacts.") || checked[key]),
      ),
    );
  };
  // Kiểm tra trùng mã trước khi thêm vào store.
  const validate = () => {
    const next = validateClub(values);
    if (
      mode === "create" &&
      getClubSnapshot().clubs.some(
        (club) => normalizeText(club.code) === normalizeText(values.code),
      )
    )
      next.code = "Mã câu lạc bộ đã tồn tại.";
    return next;
  };
  // Ghép schema với controls dùng chung.
  const fields = (items: Field[]) => (
    <FormFields
      fields={items}
      values={values}
      errors={errors}
      readOnly={readOnly}
      onChange={change}
    />
  );
  return (
    <FormShell
      title={readOnly ? "Chi tiết câu lạc bộ" : "Thêm câu lạc bộ"}
      readOnly={readOnly}
      errors={errors}
      setErrors={setErrors}
      validate={validate}
      onClose={() => navigate("/clubs")}
      onSave={() => {
        addClub(values);
        navigate("/clubs");
        return undefined;
      }}
      className={styles["club-form"]}
    >
      <div className={styles["form-columns"]}>
        <FormSection title="1. Thông tin cơ bản">{fields(basicFields)}</FormSection>
        <div className={styles.column}>
          <FormSection title="2. Ngành - Lĩnh vực">
            {fields([
              {
                name: "industry",
                label: "Ngành",
                type: "select",
                required: true,
                options: industryOptions,
              },
              {
                name: "field",
                label: "Lĩnh vực",
                type: "select",
                required: true,
                options: fieldOptions,
              },
            ])}
          </FormSection>
          <FormSection title="3. Thị trường">
            {fields([
              {
                name: "market",
                label: "Thị trường",
                type: "select",
                required: true,
                options: marketOptions,
              },
            ])}
          </FormSection>
          <ClubContacts
            title="4. Phụ trách kết nối"
            values={values.contacts}
            errors={errors}
            readOnly={readOnly}
            onChange={changeContacts}
          />
        </div>
      </div>
    </FormShell>
  );
};
// Xác thực ID trước khi cấp dữ liệu cho form.
const ClubForm = ({ mode }: { mode: ClubMode }) => {
  const { clubId } = useParams();
  useSyncExternalStore(subscribeClubs, getClubSnapshot);
  const club = getClub(clubId);
  if (mode !== "create" && !club) return <ClubNotice />;
  return (
    <ClubFields
      key={`${clubId ?? "new"}-${mode}`}
      mode={mode}
      initialValues={club ?? emptyClub()}
    />
  );
};
export default ClubForm;
