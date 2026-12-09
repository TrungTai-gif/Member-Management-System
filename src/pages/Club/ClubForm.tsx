import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import FormSection from "../../features/Customers/FormSection/FormSection";
import { emptyClub, emptyContact } from "../../constants/initialValues";
import { createClub, getClubs } from "../../services/apiClub";
import { useCategoryOptions } from "../../hooks/useCategoryOptions";
import { useIndustryFieldSelect } from "../../hooks/useIndustryFieldSelect";
import type { ClubMode, ClubRecord, ClubValues } from "../../types/typesClub";
import type { Errors } from "../../types/typesCustomer";
import { updateClubErrors, validateClub } from "../../utils/club";
import { TODAY } from "../../utils/validate/validateCommon";
import { normalizeText } from "../../utils/search";
import { mapFormToApiClub } from "../../utils/mapper/mapperClub";
import { usePermission } from "../../hooks/usePermission";
import { useSafeBack } from "../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import { toast } from "../../utils/toast";
import { ClubContacts, FormFields, FormShell, type Field } from "./FormFields";
import ClubNotice from "./ClubNotice";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import MobileFormStepper from "../../components/MobileForm/MobileFormStepper";
import { useClubs } from "../../hooks/useClubs";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useMobileStepForm } from "../../hooks/useMobileStepForm";
import styles from "./Club.module.css";

const basicFields: Field[] = [
  { name: "code", label: "Mã câu lạc bộ", required: true },
  { name: "nameVi", label: "Tên Tiếng Việt", required: true },
  { name: "nameEn", label: "Tên Tiếng Anh" },
  { name: "shortName", label: "Tên viết tắt" },
  { name: "address", label: "Địa chỉ" },
  { name: "taxCode", label: "Mã số thuế", inputMode: "numeric" },
  { name: "phone", label: "Số điện thoại", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "foundedDate", label: "Ngày thành lập", type: "date", max: TODAY },
  { name: "decision", label: "Quyết định thành lập" },
];
// Chung form thêm và chi tiết; không thêm hành động sửa Club khi Figma chưa có.
const ClubFields = ({
  mode,
  initialValues,
  clubs,
}: {
  mode: ClubMode;
  initialValues: ClubValues;
  clubs: ClubRecord[];
}) => {
  const goBack = useSafeBack("/clubs");
  const { hasAllPermissions } = usePermission();
  const saveController = useRef<AbortController | null>(null);
  const [values, setValues] = useState(initialValues);
  const [initialSnapshot] = useState(() => toFormSnapshot(initialValues));
  const [errors, setErrors] = useState<Errors>({});
  const readOnly = mode !== "create";
  const isMobile = useIsMobile();

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: !readOnly && toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: () => goBack("/clubs"),
  });

  const steps = [
    { key: "basic", shortLabel: "Thông tin", label: "1. Thông tin cơ bản" },
    {
      key: "industry",
      shortLabel: "Ngành & TT",
      label: "2–3. Ngành & Thị trường",
    },
    { key: "contacts", shortLabel: "Liên hệ", label: "4. Phụ trách kết nối" },
  ];

  const getStepForField = (field: string) => {
    if (field === "industry" || field === "field" || field === "market") {
      return 1;
    }
    if (field.startsWith("contacts")) return 2;
    return 0;
  };
  const { industries, fields: fieldOptions, markets, loading: categoriesLoading } = useCategoryOptions({
    industries: true,
    fields: true,
    markets: true,
    industryCode: values.industry,
    freshness: mode === "create" ? "swr" : "cache-first",
  });
  const { handleIndustryChange, handleFieldChange } = useIndustryFieldSelect({
    fields: fieldOptions,
    industry: values.industry,
    field: values.field,
    readOnly,
    onIndustryChange: (value) => change("industry", value),
    onFieldChange: (value) => change("field", value),
  });
  useEffect(() => () => saveController.current?.abort(), []);
  // Kiểm tra định dạng ngay theo giá trị mới, không báo required khi vừa xóa ô nhập.
  const change = (name: string, value: string | string[]) => {
    if (readOnly) return;
    setValues((current) => {
      const nextValues = { ...current, [name]: value };
      setErrors((errors) => updateClubErrors(errors, validate(nextValues), { [name]: value }));
      return nextValues;
    });
  };
  // Áp dụng cùng kiểm tra cho từng ô liên hệ; thêm một dòng trống chưa tạo lỗi required.
  const changeContacts = (
    contacts: ClubValues["contacts"],
    changes: Record<string, string> = {},
  ) => {
    if (readOnly) return;
    const next = { ...values, contacts };
    setValues(next);
    setErrors((current) => updateClubErrors(current, validate(next), changes));
  };
  // Dùng cùng quy tắc kiểm tra form và mã trùng khi nhập hoặc submit.
  const validate = (nextValues: ClubValues = values) => {
    const next = validateClub(nextValues);
    if (
      mode === "create" &&
      clubs.some(
        (club) => normalizeText(club.code) === normalizeText(nextValues.code),
      )
    )
      next.code = "Mã câu lạc bộ đã tồn tại.";
    return next;
  };
  // Chỉ thông báo thành công khi GET xác nhận mã vừa gửi đã được lưu.
  const stepper = useMobileStepForm({
    mode: "create",
    steps,
    errors,
    getStepForField,
    validateStep: (stepIndex) => {
      const { submit, ...checked } = validate();
      const stepErrors: Errors = {};
      Object.entries(checked).forEach(([key, msg]) => {
        if (msg && getStepForField(key) === stepIndex) {
          stepErrors[key] = msg;
        }
      });
      setErrors((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (getStepForField(key) === stepIndex) delete next[key];
        });
        return { ...next, ...stepErrors };
      });
      return Object.keys(stepErrors).length === 0;
    },
  });

  const showMobileStepper = isMobile && !readOnly;
  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  const save = async () => {
    if (!hasAllPermissions(["2.1", "2.5"])) throw new Error("Bạn không có quyền thêm câu lạc bộ.");
    const controller = new AbortController();
    saveController.current = controller;
    try {
      const payload = mapFormToApiClub(values);
      await createClub(payload);
      if (controller.signal.aborted) return undefined;
      const stored = await getClubs(controller.signal);
      if (!stored.some((club) => club.code === payload.code)) {
        throw new Error("Chưa xác nhận được câu lạc bộ đã lưu. Vui lòng kiểm tra danh sách trước khi gửi lại.");
      }
      if (!controller.signal.aborted) {
        toast.success("Đã thêm câu lạc bộ thành công.");
        goBack("/clubs");
      }
    } catch (error) {
      if (!controller.signal.aborted) throw error;
    }
    return undefined;
  };
  // Ghép schema với controls dùng chung.
  const fields = (items: Field[]) => (
    <FormFields
      fields={items}
      values={values}
      errors={errors}
      readOnly={readOnly}
      onChange={(name, value) => {
        if (name === "industry") handleIndustryChange(value);
        else if (name === "field") handleFieldChange(value);
        else change(name, value);
      }}
    />
  );
  return (
    <FormShell
      title={readOnly ? "Chi tiết câu lạc bộ" : "Thêm câu lạc bộ"}
      readOnly={readOnly}
      setErrors={setErrors}
      validate={validate}
      onClose={readOnly ? () => goBack("/clubs") : requestCancel}
      onBeforeSubmit={() => {
        if (showMobileStepper && !stepper.isLastStep) {
          stepper.goNext();
          return false;
        }
        return true;
      }}
      onSave={save}
      footer={
        showMobileStepper ? (
          <>
            <Button
              text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
              primary={false}
              onClick={() =>
                stepper.isFirstStep ? requestCancel() : stepper.goPrev()
              }
            />
            {stepper.isLastStep ? (
              <Button key="mobile-step-submit" text="Thêm" type="submit" />
            ) : (
              <Button
                key="mobile-step-next"
                text="Tiếp theo →"
                type="button"
                onClick={() => stepper.goNext()}
              />
            )}
          </>
        ) : undefined
      }
      className={styles["club-form"]}
    >
      {showMobileStepper && (
        <MobileFormStepper
          steps={stepper.enrichedSteps}
          activeStep={stepper.activeStep}
          maxReachedStep={stepper.maxReachedStep}
          mode="linear"
          onStepChange={stepper.selectStep}
        />
      )}

      <div className={styles["form-columns"]}>
        {showStep(0) && (
        <FormSection title="1. Thông tin cơ bản">
          {fields(basicFields)}
        </FormSection>
        )}
        {(showStep(1) || showStep(2)) && (
        <div className={styles.column}>
          {showStep(1) && (
          <>
          <FormSection title="2. Ngành - Lĩnh vực">
            {fields([
              {
                name: "industry",
                label: "Ngành",
                type: "select",
                required: true,
                options: industries,
                loading: categoriesLoading,
              },
              {
                name: "field",
                label: "Lĩnh vực",
                type: "select",
                required: true,
                options: fieldOptions,
                loading: categoriesLoading,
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
                options: markets,
                loading: categoriesLoading,
              },
            ])}
          </FormSection>
          </>
          )}
          {showStep(2) && (
          <ClubContacts
            title="4. Phụ trách kết nối"
            values={values.contacts.length ? values.contacts : [emptyContact()]}
            errors={errors}
            readOnly={readOnly}
            onChange={changeContacts}
          />
          )}
        </div>
        )}
      </div>
      {cancelModal}
    </FormShell>
  );
};
// Đọc chi tiết theo code trong danh sách API; không dùng dữ liệu Club giả lập dự phòng.
const ClubForm = ({ mode }: { mode: ClubMode }) => {
  const { clubId } = useParams();
  const { hasPermission, hasAllPermissions } = usePermission();
  const canAccess = mode === "create" ? hasAllPermissions(["2.1", "2.5"]) : hasPermission("2.1");
  const { clubs, loading, error } = useClubs(canAccess, mode === "create" ? undefined : clubId);
  const club = clubs.find((item) => item.code === clubId);
  if (mode !== "create" && loading) {
    return (
      <section className={`content ${styles["list-card"]}`}>
        <LoadingState text="Đang tải thông tin câu lạc bộ..." />
      </section>
    );
  }
  if (mode !== "create" && error) return <ClubNotice title="Không thể tải dữ liệu" message="Vui lòng mở lại trang để thử lại." />;
  if (mode !== "create" && !club) return <ClubNotice />;
  return (
    <ClubFields
      key={`${clubId ?? "new"}-${mode}`}
      mode={mode}
      clubs={clubs}
      initialValues={club ?? emptyClub()}
    />
  );
};
export default ClubForm;
