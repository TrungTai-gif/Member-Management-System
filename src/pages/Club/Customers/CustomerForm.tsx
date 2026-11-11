import { useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Radio from "../../../components/Radio/Radio";
import FormSection from "../../../features/Customers/FormSection/FormSection";
import ContactFields from "../../../features/Customers/ContactFields/ContactFields";
import {
  addClubCustomer,
  emptyClubCustomer,
  getClub,
  getClubCustomer,
  getClubSnapshot,
  subscribeClubs,
  updateClubCustomer,
} from "../../../data/clubs.mock";
import {
  certificateOptions,
  fieldOptions,
  genderOptions,
  industryOptions,
  marketOptions,
  sizeOptions,
  targetCustomerOptions,
  yesNoOptions,
} from "../../../constants/options";
import type {
  ClubCustomerValues,
  ClubMode,
  CustomerKind,
  PartnerKind,
} from "../../../types/typesClub";
import type { Contact, Errors } from "../../../types/typesCustomer";
import { normalizeText } from "../../../utils/search";
import { updateClubErrors, validateClubCustomer } from "../../../utils/club";
import { TODAY } from "../../../utils/validate/validateCommon";
import { formatMoneyInput } from "../../../utils/formatCustomer";
import { ClubContacts, FormFields, FormShell, type Field } from "../FormFields";
import ClubNotice from "../ClubNotice";
import styles from "../Club.module.css";

const regions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];
const identity: Field[] = [
  { name: "loginCode", label: "Mã đăng nhập", required: true },
  { name: "cardCode", label: "Mã thẻ", required: true },
];
const industries: Field[] = [
  { name: "industry", label: "Ngành", type: "select", required: true, options: industryOptions },
  { name: "field", label: "Lĩnh vực", type: "select", required: true, options: fieldOptions },
];
const requiredContacts: Array<keyof Contact> = ["fullName", "position", "phone", "gender", "email"];

// Các biến thể khách hàng dùng chung state, validation và vỏ form; chỉ khác schema từng frame.
const CustomerFields = ({
  clubId,
  id,
  kind,
  mode,
  initialValues,
  initialPartner,
}: {
  clubId: string;
  id?: string;
  kind: CustomerKind;
  mode: ClubMode;
  initialValues: ClubCustomerValues;
  initialPartner: PartnerKind;
}) => {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [partnerType, setPartnerType] = useState<PartnerKind>(initialPartner);
  const [errors, setErrors] = useState<Errors>({});
  const readOnly = mode === "view";
  const company = kind === "enterprise" || partnerType === "company";
  const snapshot = getClubSnapshot();
  const listPath = `/clubs/${clubId}/customers/${kind}`;

  // Hủy bản nháp và quay lại bước chọn loại đối tác, kể cả khi mở URL trực tiếp.
  const close = () => {
    if (mode === "create" && kind === "partner") {
      setPartnerType("");
      setValues(emptyClubCustomer(clubId));
      setErrors({});
    } else navigate(listPath);
  };

  // Kiểm tra trường vừa sửa và giữ lỗi còn hiệu lực ở các mục khác.
  const changeValues = (next: ClubCustomerValues, changes: Record<string, string | string[]> = {}) => {
    if (readOnly) return;
    setValues(next);
    setErrors((current) => updateClubErrors(current, validate(next), changes));
  };
  // Dùng lại bộ định dạng tiền của dự án cho hai ô có số tiền.
  const change = (name: string, value: string | string[]) => {
    const nextValue = ["charterCapital", "revenue2021"].includes(name) && typeof value === "string"
      ? formatMoneyInput(value)
      : value;
    changeValues({ ...values, [name]: nextValue }, { [name]: nextValue });
  };
  // Kiểm tra các yêu cầu theo đúng loại khách hàng và tính duy nhất của mã trong Club.
  const validate = (nextValues: ClubCustomerValues = values) => {
    const checked = validateClubCustomer(nextValues, kind, partnerType, clubId);
    if (
      getClubSnapshot().customers.some(
        (record) =>
          record.clubId === clubId &&
          record.id !== id &&
          normalizeText(record.loginCode) === normalizeText(nextValues.loginCode),
      )
    )
      checked.loginCode = "Mã đăng nhập đã tồn tại trong câu lạc bộ.";
    return checked;
  };
  // Chỉ đóng form sau khi ghi được đúng ID thuộc Club hiện tại.
  const save = () => {
    const saved =
      mode === "edit"
        ? Boolean(id && updateClubCustomer(clubId, kind, id, values))
        : Boolean(addClubCustomer(clubId, kind, partnerType, values));
    if (!saved) return "Câu lạc bộ hoặc khách hàng không còn tồn tại.";
    navigate(listPath);
    return undefined;
  };
  // Ghép các định nghĩa trường với component có sẵn, không nhân bản JSX của từng control.
  const fields = (items: Field[]) => (
    <FormFields
      fields={items}
      values={values}
      errors={errors}
      readOnly={readOnly}
      onChange={change}
    />
  );

  if (kind === "partner" && !partnerType)
    return (
      <section className={`content ${styles["form-card"]} ${styles["partner-picker"]}`}>
        <h1 className="h1">Thêm đối tác</h1>
        <div className={styles.picker}>
          <div className={styles["partner-choice"]}>
            <Radio
              name="partnerType"
              value={partnerType}
              options={[
                { value: "company", label: "Đối tác doanh nghiệp" },
                { value: "individual", label: "Đối tác cá nhân" },
              ]}
              onChange={(value) => setPartnerType(value as PartnerKind)}
            />
          </div>
        </div>
      </section>
    );

  const basic: Field[] = company
    ? [
        ...identity,
        ...(kind === "enterprise"
          ? [
              {
                name: "customerType",
                label: "Loại Khách hàng",
                type: "radio" as const,
                required: true,
                options: [
                  { value: "unit", label: "Khách hàng đơn vị" },
                  { value: "linked", label: "Khách hàng liên kết" },
                ],
              },
            ]
          : []),
        { name: "nameVi", label: "Tên doanh nghiệp (Tiếng Việt)", required: true },
        { name: "nameEn", label: "Tên doanh nghiệp (Tiếng Anh)" },
        { name: "shortName", label: "Tên doanh nghiệp (Tên viết tắt)" },
        ...(kind === "partner"
          ? [
              {
                name: "category",
                label: "Phân loại",
                type: "radio" as const,
                required: true,
                options: regions,
              },
            ]
          : []),
        {
          name: "headOffice",
          label: kind === "partner" ? "Địa chỉ" : "Địa chỉ trụ sở chính",
          required: kind === "enterprise",
        },
        ...(kind === "enterprise"
          ? [{ name: "transactionOffice", label: "Địa chỉ văn phòng giao dịch" }]
          : []),
        { name: "taxCode", label: "Mã số thuế" },
        { name: "phone", label: "Số điện thoại", type: "tel", required: kind === "enterprise" },
        { name: "website", label: "Website" },
        ...(kind === "enterprise"
          ? [
              { name: "fanpage", label: "Fanpage" },
              { name: "foundedDate", label: "Ngày thành lập", type: "date" as const, max: TODAY },
              { name: "charterCapital", label: "Vốn điều lệ", type: "number" as const },
              { name: "revenue2021", label: "Doanh thu trước gia nhập", type: "number" as const },
            ]
          : []),
      ]
    : [
        ...identity,
        { name: "fullName", label: "Họ và tên", required: true },
        { name: "position", label: "Chức vụ" },
        ...(kind === "individual"
          ? [
              { name: "birthday", label: "Ngày sinh", type: "date" as const, required: true, max: TODAY },
              {
                name: "gender",
                label: "Giới tính",
                type: "radio" as const,
                required: true,
                options: genderOptions,
              },
            ]
          : []),
        { name: "phone", label: "Số điện thoại", type: "tel", required: kind === "individual" },
        kind === "partner"
          ? { name: "emailRegion", label: "Email", type: "radio", required: true, options: regions }
          : { name: "email", label: "Email", type: "email", required: true },
        { name: "unit", label: "Đơn vị" },
      ];
  const title =
    kind === "partner"
      ? mode === "create"
        ? "Thêm đối tác"
        : mode === "edit"
          ? "Chỉnh sửa đối tác"
          : "Chi tiết đối tác"
      : mode === "create"
        ? "Thêm Khách hàng"
        : mode === "edit"
          ? "Chỉnh sửa Khách hàng"
          : kind === "enterprise"
            ? "Chi tiết hội viên"
            : "Chi tiết Khách hàng";
  const cardClass =
    kind === "enterprise"
      ? "enterprise-form"
      : kind === "individual"
        ? "individual-form"
        : partnerType === "company"
          ? "partner-company"
          : "partner-individual";

  return (
    <FormShell
      title={title}
      readOnly={readOnly}
      errors={errors}
      setErrors={setErrors}
      validate={validate}
      onSave={save}
      onClose={close}
      saveLabel={mode === "edit" ? "Lưu" : "Thêm"}
      className={styles[cardClass]}
    >
      <div className={styles["form-columns"]}>
        <div
          className={`${styles.column} ${kind === "enterprise" ? styles["enterprise-column"] : ""}`}
        >
          <FormSection title={company ? "1. Thông tin doanh nghiệp" : "1. Thông tin cá nhân"}>
            {fields(basic)}
          </FormSection>
          {kind === "enterprise" && (
            <>
              <FormSection title="2. Ngành - Lĩnh vực">{fields(industries)}</FormSection>
              <FormSection title="3. Thị trường">
                {fields([
                  {
                    name: "markets",
                    label: "Thị trường",
                    type: "select",
                    required: true,
                    multiple: true,
                    options: marketOptions,
                  },
                ])}
              </FormSection>
              <FormSection title="4. Khách hàng mục tiêu">
                {fields([
                  {
                    name: "targetCustomers",
                    label: "Khách hàng mục tiêu",
                    type: "select",
                    required: true,
                    multiple: true,
                    options: targetCustomerOptions,
                  },
                ])}
              </FormSection>
              <FormSection title="5. Quy mô doanh nghiệp" className={styles["size-section"]}>
                {fields([{ name: "size", label: "", type: "radio", options: sizeOptions }])}
              </FormSection>
            </>
          )}
          {kind === "partner" && company && (
            <FormSection title="2. Tổ chức & Doanh nghiệp">
              {fields([
                {
                  name: "organisationType",
                  label: "",
                  type: "radio",
                  alignControl: true,
                  options: [
                    { value: "organisation", label: "Tổ chức" },
                    { value: "company", label: "Doanh nghiệp" },
                  ],
                },
                {
                  name: "organisationId",
                  label: "Doanh nghiệp",
                  type: "select",
                  required: true,
                  options: snapshot.customers
                    .filter((record) => record.clubId === clubId && record.kind === "enterprise")
                    .map((record) => ({ value: record.id, label: record.nameVi })),
                },
              ])}
            </FormSection>
          )}
        </div>
        <div className={styles.column}>
          {!company && <FormSection title="2. Ngành - Lĩnh vực">{fields(industries)}</FormSection>}
          {kind === "enterprise" && (
            <>
              <FormSection title="6. Câu lạc bộ">
                <div className={styles["club-choice"]}>
                  {fields([
                    {
                      name: "hasClub",
                      label: "",
                      type: "radio",
                      options: yesNoOptions,
                      alignControl: true,
                    },
                  ])}
                </div>
                {fields([
                  ...(values.hasClub === "yes"
                    ? [
                        {
                          name: "clubs",
                          label: "Câu lạc bộ",
                          type: "select" as const,
                          required: true,
                          multiple: true,
                          options: snapshot.clubs.map((club) => ({
                            label: club.nameVi,
                            value: club.id,
                          })),
                        },
                      ]
                    : []),
                ])}
              </FormSection>
              <FormSection title="7. Chứng chỉ và giải thưởng">
                {fields([
                  {
                    name: "certificate",
                    label: "Chứng chỉ",
                    type: "select",
                    options: certificateOptions,
                  },
                  { name: "award", label: "Giải thưởng" },
                  { name: "commendation", label: "Bằng khen, giấy khen" },
                ])}
              </FormSection>
            </>
          )}
          {company && (
            <>
              <FormSection
                title={kind === "enterprise" ? "8. Lãnh đạo đơn vị" : "3. Lãnh đạo đơn vị"}
              >
                <ContactFields
                  value={values.leader}
                  fieldKey="leader"
                  readOnly={readOnly}
                  errors={errors}
                  required={
                    kind === "enterprise"
                      ? requiredContacts
                      : ["fullName", "phone", "gender", "email"]
                  }
                  onChange={(field, value) =>
                    changeValues(
                      { ...values, leader: { ...values.leader, [field]: value } },
                      { [`leader.${field}`]: value },
                    )
                  }
                />
              </FormSection>
              <ClubContacts
                title={kind === "enterprise" ? "9. Phụ trách kết nối" : "4. Phụ trách kết nối"}
                values={values.contacts}
                errors={errors}
                readOnly={readOnly}
                required={kind === "enterprise" ? requiredContacts : []}
                onChange={(contacts, changes) => changeValues({ ...values, contacts }, changes)}
              />
            </>
          )}
        </div>
      </div>
    </FormShell>
  );
};

// Đọc đúng ID ở đúng tab và Club; không lấy dữ liệu từ CustomersAndPartners.
const CustomerForm = ({ mode, kind }: { mode: ClubMode; kind: CustomerKind }) => {
  const { clubId = "", id } = useParams();
  useSyncExternalStore(subscribeClubs, getClubSnapshot);
  const customer = getClubCustomer(clubId, kind, id);
  if (!getClub(clubId) || (mode !== "create" && !customer)) return <ClubNotice />;
  return (
    <CustomerFields
      key={`${clubId}-${kind}-${id ?? "new"}-${mode}`}
      clubId={clubId}
      id={id}
      kind={kind}
      mode={mode}
      initialValues={customer ?? emptyClubCustomer(clubId)}
      initialPartner={customer?.partnerType ?? ""}
    />
  );
};
export default CustomerForm;
