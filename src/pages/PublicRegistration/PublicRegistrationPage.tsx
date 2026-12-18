import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button/Button";
import Checkbox from "../../components/Checkbox/Checkbox";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Radio from "../../components/Radio/Radio";
import Select from "../../components/Select/Select";
import { sizeOptions } from "../../constants/options";
import { type FieldOption, type SelectOption } from "../../hooks/useCategoryOptions";
import { useIndustryFieldSelect } from "../../hooks/useIndustryFieldSelect";
import {
  Gender,
  checkRegistrationDuplicate,
  getPublicRegistrationInfo,
  registerEnterprise,
  registerEnterpriseWithFile,
  registerIndividual,
  type PublicRegistrationInfoResponse,
  type RegistrationSubmissionResponse,
} from "../../services/apiRegistration";
import type {
  PublicCatalogOptionDto,
  PublicRegistrationTierDto,
} from "../../services/generated";
import { getErrorMessage } from "../../utils/errorMessage";
import { formatMoneyInput, formatPhoneInput } from "../../utils/formatCustomer";
import { toast } from "../../utils/toast";
import PublicPortalHeader from "./PublicPortalHeader";
import styles from "./PublicRegistration.module.css";
import {
  INDIVIDUAL_PRESENTATION,
  getTierPresentation,
  scrollToFirstError,
  scrollToPageTop,
} from "./hcaFormConstants";

type MemberTypeChoice = "Enterprise" | "Individual";
type WizardStep = 1 | 2 | 3 | 4;

type ProductEntry = {
  name: string;
  description: string;
};

type ConnectorEntry = {
  fullName: string;
  position: string;
  gender: string;
  phone: string;
  email: string;
  viber: string;
};

const EMPTY_CONNECTOR: ConnectorEntry = {
  fullName: "",
  position: "",
  gender: "0",
  phone: "",
  email: "",
  viber: "",
};

const GENDER_OPTIONS = [
  { value: "0", label: "Nam" },
  { value: "1", label: "Nữ" },
  { value: "2", label: "Khác" },
];

const WIZARD_STEPS: { step: WizardStep; title: string }[] = [
  { step: 1, title: "Loại & Gói hội viên" },
  { step: 2, title: "Thông tin doanh nghiệp" },
  { step: 3, title: "Lãnh đạo & Kết nối" },
  { step: 4, title: "Sản phẩm & GPKD" },
];

const formatVnd = (amount?: number | null) =>
  `${Number(amount ?? 0).toLocaleString("vi-VN")} đ`;

const toGenderEnum = (val: string): Gender => {
  if (val === "1") return Gender._1;
  if (val === "2") return Gender._2;
  return Gender._0;
};

const toCatalogSelectOptions = (
  list?: PublicCatalogOptionDto[] | null,
): SelectOption[] =>
  (list ?? []).flatMap((item) => {
    const label = (item.name || item.code || "").trim();
    const value = (item.code || item.name || "").trim();
    return label && value ? [{ label, value }] : [];
  });

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PublicRegistrationPage = () => {
  const [info, setInfo] = useState<PublicRegistrationInfoResponse | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [memberType, setMemberType] = useState<MemberTypeChoice>("Enterprise");
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bước 1 & 2: Hạng hội viên & Thông tin chung Doanh nghiệp
  const [selectedTierId, setSelectedTierId] = useState<number>(1);
  const [isAffiliate, setIsAffiliate] = useState(false);
  const [nameVi, setNameVi] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [shortName, setShortName] = useState("");
  const [taxCode, setTaxCode] = useState("");
  const [headOffice, setHeadOffice] = useState("");
  const [transactionOffice, setTransactionOffice] = useState("");
  const [entPhone, setEntPhone] = useState("");
  const [entEmail, setEntEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [fanpage, setFanpage] = useState("");
  const [foundedDate, setFoundedDate] = useState("");
  const [charterCapital, setCharterCapital] = useState("");
  const [revenue2025, setRevenue2025] = useState("");
  const [totalStaff, setTotalStaff] = useState("");
  const [fullTimeStaff, setFullTimeStaff] = useState("");
  const [entSize, setEntSize] = useState("");

  // Bước 3: Lãnh đạo (LeaderName bắt buộc *) & Phụ trách kết nối 1, 2
  const [leaderName, setLeaderName] = useState("");
  const [leaderPosition, setLeaderPosition] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [leaderEmail, setLeaderEmail] = useState("");
  const [leaderViber, setLeaderViber] = useState("");
  const [leaderGender, setLeaderGender] = useState("0");
  const [leaderBirthday, setLeaderBirthday] = useState("");
  const [connector1, setConnector1] = useState<ConnectorEntry>({
    ...EMPTY_CONNECTOR,
  });
  const [connector2, setConnector2] = useState<ConnectorEntry>({
    ...EMPTY_CONNECTOR,
  });
  const [showConnector2, setShowConnector2] = useState(false);

  // Bước 4: Sản phẩm chủ lực, Danh mục từ API & các ô tự điền mở rộng + GPKD
  const [keyProducts, setKeyProducts] = useState<ProductEntry[]>([
    { name: "", description: "" },
    { name: "", description: "" },
    { name: "", description: "" },
  ]);
  const [entIndustry, setEntIndustry] = useState("");
  const [entField, setEntField] = useState("");
  const [otherSolution, setOtherSolution] = useState("");
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);
  const [otherMarket, setOtherMarket] = useState("");
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [otherTarget, setOtherTarget] = useState("");
  const [businessLicenseFile, setBusinessLicenseFile] = useState<File | null>(
    null,
  );

  // Individual state
  const [fullName, setFullName] = useState("");
  const [position, setPosition] = useState("");
  const [indBirthday, setIndBirthday] = useState("");
  const [indGender, setIndGender] = useState("0");
  const [indPhone, setIndPhone] = useState("");
  const [indEmail, setIndEmail] = useState("");
  const [unit, setUnit] = useState("");
  const [indIndustry, setIndIndustry] = useState("");
  const [indField, setIndField] = useState("");

  // Errors & duplicate check & submission result
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicateMessages, setDuplicateMessages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] =
    useState<RegistrationSubmissionResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingInfo(true);
    getPublicRegistrationInfo(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setInfo(data);
        const allTiers = data.enterpriseTiers ?? [];
        const preferred =
          allTiers.find((t) => t.code?.toLowerCase() === "standard") ??
          allTiers[0];
        if (preferred?.id) setSelectedTierId(preferred.id);
      })
      .catch(() => {
        // Giữ form hoạt động bình thường nếu chưa tải được dữ liệu danh mục
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingInfo(false);
      });
    return () => controller.abort();
  }, []);

  const visibleTiers = useMemo(
    () => info?.enterpriseTiers ?? [],
    [info],
  );

  const activeTier = useMemo(
    () =>
      visibleTiers.find((tier) => tier.id === selectedTierId) ?? visibleTiers[0],
    [visibleTiers, selectedTierId],
  );

  // Dữ liệu danh mục lấy trực tiếp từ GET /api/Registration/tiers
  const industryOptions = useMemo(
    () => toCatalogSelectOptions(info?.industries),
    [info?.industries],
  );

  const allFieldOptions = useMemo<FieldOption[]>(
    () =>
      (info?.fields ?? []).flatMap((item) => {
        const label = (item.name || item.code || "").trim();
        const value = (item.code || item.name || "").trim();
        return label && value
          ? [
              {
                label,
                value,
                industryCode: item.industryCode || undefined,
              },
            ]
          : [];
      }),
    [info?.fields],
  );

  const filteredFieldOptions = useMemo(() => {
    if (!entIndustry) return allFieldOptions;
    const target = entIndustry.toLowerCase();
    return allFieldOptions.filter(
      (item) =>
        !item.industryCode || item.industryCode.toLowerCase() === target,
    );
  }, [allFieldOptions, entIndustry]);

  const { handleIndustryChange, handleFieldChange } = useIndustryFieldSelect({
    fields: allFieldOptions,
    industry: entIndustry,
    field: entField,
    onIndustryChange: setEntIndustry,
    onFieldChange: setEntField,
  });

  const marketOptions = useMemo(
    () => toCatalogSelectOptions(info?.markets),
    [info?.markets],
  );

  const targetCustomerOptions = useMemo(
    () => toCatalogSelectOptions(info?.targetCustomers),
    [info?.targetCustomers],
  );

  const runDuplicateCheck = async (
    nextEmail?: string,
    nextTaxCode?: string,
    type: MemberTypeChoice = memberType,
  ) => {
    const emailVal = nextEmail?.trim();
    const taxVal = nextTaxCode?.trim();
    if (!emailVal && !taxVal) {
      setDuplicateMessages([]);
      return;
    }
    try {
      const res = await checkRegistrationDuplicate({
        email: emailVal,
        taxCode: taxVal,
        memberType: type,
      });
      setDuplicateMessages(
        res.isDuplicate && Array.isArray(res.messages) ? res.messages : [],
      );
    } catch {
      // Bỏ qua lỗi kiểm tra realtime để không chặn nhập liệu
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setWizardStep(1);
    setErrors({});
    setDuplicateMessages([]);
    setNameVi("");
    setNameEn("");
    setShortName("");
    setTaxCode("");
    setHeadOffice("");
    setTransactionOffice("");
    setEntPhone("");
    setEntEmail("");
    setWebsite("");
    setFanpage("");
    setFoundedDate("");
    setCharterCapital("");
    setRevenue2025("");
    setTotalStaff("");
    setFullTimeStaff("");
    setEntSize("");
    setLeaderName("");
    setLeaderPosition("");
    setLeaderPhone("");
    setLeaderEmail("");
    setLeaderViber("");
    setLeaderGender("0");
    setLeaderBirthday("");
    setConnector1({ ...EMPTY_CONNECTOR });
    setConnector2({ ...EMPTY_CONNECTOR });
    setShowConnector2(false);
    setKeyProducts([
      { name: "", description: "" },
      { name: "", description: "" },
      { name: "", description: "" },
    ]);
    setOtherSolution("");
    setEntIndustry("");
    setEntField("");
    setSelectedMarkets([]);
    setOtherMarket("");
    setSelectedTargets([]);
    setOtherTarget("");
    setBusinessLicenseFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFullName("");
    setPosition("");
    setIndBirthday("");
    setIndPhone("");
    setIndEmail("");
    setUnit("");
    setIndIndustry("");
    setIndField("");
    scrollToPageTop();
  };

  const validateStep2Enterprise = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!nameVi.trim()) next.nameVi = "Vui lòng nhập tên doanh nghiệp.";
    if (!headOffice.trim()) next.headOffice = "Vui lòng nhập địa chỉ trụ sở.";
    if (!entPhone.trim()) next.entPhone = "Vui lòng nhập số điện thoại.";
    if (!entEmail.trim()) next.entEmail = "Vui lòng nhập email.";
    else if (!EMAIL_REGEX.test(entEmail.trim()))
      next.entEmail = "Email không đúng định dạng.";
    return next;
  };

  const validateStep3Enterprise = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!leaderName.trim()) {
      next.leaderName = "Vui lòng nhập họ và tên lãnh đạo đơn vị.";
    }
    if (!leaderEmail.trim()) {
      next.leaderEmail = "Vui lòng nhập email lãnh đạo đơn vị.";
    } else if (!EMAIL_REGEX.test(leaderEmail.trim())) {
      next.leaderEmail = "Email lãnh đạo không đúng định dạng.";
    }
    if (!connector1.fullName.trim()) {
      next.connector1FullName = "Vui lòng nhập họ và tên phụ trách kết nối 1.";
    }
    if (!connector1.position.trim()) {
      next.connector1Position = "Vui lòng nhập chức vụ phụ trách kết nối 1.";
    }
    if (!connector1.gender.trim()) {
      next.connector1Gender = "Vui lòng chọn giới tính phụ trách kết nối 1.";
    }
    if (!connector1.phone.trim()) {
      next.connector1Phone = "Vui lòng nhập số điện thoại phụ trách kết nối 1.";
    }
    if (!connector1.email.trim()) {
      next.connector1Email = "Vui lòng nhập email phụ trách kết nối 1.";
    } else if (!EMAIL_REGEX.test(connector1.email.trim())) {
      next.connector1Email = "Email phụ trách kết nối 1 không đúng định dạng.";
    }
    if (showConnector2) {
      if (!connector2.fullName.trim()) {
        next.connector2FullName =
          "Vui lòng nhập họ và tên phụ trách kết nối 2.";
      }
      if (!connector2.position.trim()) {
        next.connector2Position = "Vui lòng nhập chức vụ phụ trách kết nối 2.";
      }
      if (!connector2.gender.trim()) {
        next.connector2Gender = "Vui lòng chọn giới tính phụ trách kết nối 2.";
      }
      if (!connector2.phone.trim()) {
        next.connector2Phone =
          "Vui lòng nhập số điện thoại phụ trách kết nối 2.";
      }
      if (!connector2.email.trim()) {
        next.connector2Email = "Vui lòng nhập email phụ trách kết nối 2.";
      } else if (!EMAIL_REGEX.test(connector2.email.trim())) {
        next.connector2Email =
          "Email phụ trách kết nối 2 không đúng định dạng.";
      }
    }
    return next;
  };

  const validateStep4Enterprise = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!businessLicenseFile) {
      next.businessLicenseFile = "Vui lòng tải lên Giấy phép kinh doanh.";
    }
    return next;
  };

  const validateIndividual = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = "Vui lòng nhập họ và tên.";
    if (!indBirthday.trim()) next.indBirthday = "Vui lòng nhập ngày sinh.";
    if (!indPhone.trim()) next.indPhone = "Vui lòng nhập số điện thoại.";
    if (!indEmail.trim()) next.indEmail = "Vui lòng nhập email.";
    else if (!EMAIL_REGEX.test(indEmail.trim()))
      next.indEmail = "Email không đúng định dạng.";
    if (!indGender.trim()) next.indGender = "Vui lòng chọn giới tính.";
    return next;
  };

  const goToStep = (targetStep: WizardStep) => {
    if (targetStep <= wizardStep) {
      setWizardStep(targetStep);
      scrollToPageTop();
      return;
    }
    if (wizardStep <= 2 && targetStep >= 3) {
      const step2Errors = validateStep2Enterprise();
      setErrors((prev) => ({ ...prev, ...step2Errors }));
      if (Object.keys(step2Errors).length > 0) {
        setWizardStep(2);
        scrollToFirstError();
        return;
      }
    }
    if (targetStep >= 4) {
      const step3Errors = validateStep3Enterprise();
      setErrors((prev) => ({ ...prev, ...step3Errors }));
      if (Object.keys(step3Errors).length > 0) {
        setWizardStep(3);
        scrollToFirstError();
        return;
      }
    }
    setWizardStep(targetStep);
    scrollToPageTop();
  };

  const submitRegistration = async () => {
    if (submitting) return;

    if (memberType === "Enterprise") {
      const s2 = validateStep2Enterprise();
      if (Object.keys(s2).length > 0) {
        setErrors((prev) => ({ ...prev, ...s2 }));
        setWizardStep(2);
        scrollToFirstError();
        return;
      }
      const s3 = validateStep3Enterprise();
      if (Object.keys(s3).length > 0) {
        setErrors((prev) => ({ ...prev, ...s3 }));
        setWizardStep(3);
        scrollToFirstError();
        return;
      }
      const s4 = validateStep4Enterprise();
      if (Object.keys(s4).length > 0) {
        setErrors((prev) => ({ ...prev, ...s4 }));
        setWizardStep(4);
        scrollToFirstError();
        return;
      }
    } else {
      const indErrors = validateIndividual();
      setErrors(indErrors);
      if (Object.keys(indErrors).length > 0) {
        scrollToFirstError();
        return;
      }
    }

    setSubmitting(true);
    try {
      let response: RegistrationSubmissionResponse;
      if (memberType === "Enterprise") {
        const foundedIso = foundedDate
          ? new Date(`${foundedDate}T00:00:00Z`).toISOString()
          : undefined;
        const leaderBirthdayIso = leaderBirthday
          ? new Date(`${leaderBirthday}T00:00:00Z`).toISOString()
          : undefined;

        const computedSize =
          entSize.trim() ||
          (totalStaff.trim() || fullTimeStaff.trim()
            ? `Tổng CNV: ${totalStaff.trim() || "-"} | Toàn thời gian: ${fullTimeStaff.trim() || "-"}`
            : undefined);

        const computedField =
          entField.trim() || otherSolution.trim() || undefined;

        const finalMarkets = [
          ...selectedMarkets,
          ...(otherMarket.trim() ? [`Khác: ${otherMarket.trim()}`] : []),
        ];
        const finalTargets = [
          ...selectedTargets,
          ...(otherTarget.trim() ? [`Khác: ${otherTarget.trim()}`] : []),
        ];

        if (businessLicenseFile) {
          response = await registerEnterpriseWithFile({
            NameVi: nameVi.trim(),
            NameEn: nameEn.trim() || undefined,
            ShortName: shortName.trim() || undefined,
            HeadOffice: headOffice.trim(),
            TransactionOffice: transactionOffice.trim() || undefined,
            TaxCode: taxCode.trim() || undefined,
            Phone: entPhone.trim(),
            Email: entEmail.trim(),
            Website: website.trim() || undefined,
            Fanpage: fanpage.trim() || undefined,
            FoundedDate: foundedIso,
            Industry: entIndustry.trim() || undefined,
            Field: computedField,
            Size: computedSize,
            Markets: finalMarkets.length > 0 ? finalMarkets : undefined,
            TargetCustomers:
              finalTargets.length > 0 ? finalTargets : undefined,
            MemberTierId: selectedTierId,
            IsAffiliate: isAffiliate,
            LeaderName: leaderName.trim(),
            LeaderPosition: leaderPosition.trim() || undefined,
            LeaderPhone: leaderPhone.trim() || undefined,
            LeaderEmail: leaderEmail.trim(),
            LeaderGender: toGenderEnum(leaderGender),
            LeaderBirthday: leaderBirthdayIso,
            BusinessLicenseFile: businessLicenseFile,
          });
        } else {
          response = await registerEnterprise({
            nameVi: nameVi.trim(),
            nameEn: nameEn.trim() || null,
            shortName: shortName.trim() || null,
            headOffice: headOffice.trim(),
            transactionOffice: transactionOffice.trim() || null,
            taxCode: taxCode.trim() || null,
            phone: entPhone.trim(),
            email: entEmail.trim(),
            website: website.trim() || null,
            fanpage: fanpage.trim() || null,
            foundedDate: foundedIso ?? null,
            industry: entIndustry.trim() || null,
            field: computedField ?? null,
            size: computedSize ?? null,
            markets: finalMarkets.length > 0 ? finalMarkets : null,
            targetCustomers: finalTargets.length > 0 ? finalTargets : null,
            memberTierId: selectedTierId,
            isAffiliate,
            leaderName: leaderName.trim(),
            leaderPosition: leaderPosition.trim() || null,
            leaderPhone: leaderPhone.trim() || null,
            leaderEmail: leaderEmail.trim(),
            leaderGender: toGenderEnum(leaderGender),
            leaderBirthday: leaderBirthdayIso ?? null,
          });
        }
      } else {
        response = await registerIndividual({
          fullName: fullName.trim(),
          position: position.trim() || null,
          birthday: indBirthday
            ? new Date(`${indBirthday}T00:00:00Z`).toISOString()
            : null,
          gender: toGenderEnum(indGender),
          phone: indPhone.trim(),
          email: indEmail.trim(),
          unit: unit.trim() || null,
          industry: indIndustry.trim() || null,
          field: indField.trim() || null,
        });
      }

      setSubmitted(response);
      scrollToPageTop();
      toast.success("Đã tiếp nhận hồ sơ đăng ký hội viên.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Gửi hồ sơ đăng ký thất bại. Vui lòng thử lại."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (memberType === "Individual" || wizardStep === 4) {
      void submitRegistration();
    }
  };

  const updateProduct = (
    index: number,
    key: keyof ProductEntry,
    value: string,
  ) => {
    setKeyProducts((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [key]: value } : row)),
    );
  };

  const updateConnector = (
    setter: React.Dispatch<React.SetStateAction<ConnectorEntry>>,
    key: keyof ConnectorEntry,
    value: string,
    errorKey?: string,
  ) => {
    setter((prev) => ({ ...prev, [key]: value }));
    if (errorKey) {
      setErrors((prev) => ({ ...prev, [errorKey]: "" }));
    }
  };

  const currentQuarter = info?.currentQuarter ?? 4;
  const ratePercent = Math.round(Number(info?.firstYearRate ?? 0.5) * 100);
  const discountPercent = Math.max(0, 100 - ratePercent);
  const enterpriseJoiningFee = Number(info?.enterpriseJoiningFee ?? 1000000);
  const individualJoiningFee = Number(info?.individualJoiningFee ?? 1000000);
  const individualAnnualFee =
    info?.individualAnnualFee !== undefined &&
    info?.individualAnnualFee !== null
      ? Number(info.individualAnnualFee)
      : undefined;
  const individualTotal =
    info?.estimatedIndividualFee !== undefined &&
    info?.estimatedIndividualFee !== null
      ? Number(info.estimatedIndividualFee)
      : individualAnnualFee !== undefined
        ? Math.round(individualAnnualFee * Number(info?.firstYearRate ?? 0.5)) +
          individualJoiningFee
        : individualJoiningFee;
  const individualFirstYearFee =
    info?.estimatedIndividualFee !== undefined &&
    info?.estimatedIndividualFee !== null
      ? Math.max(0, Number(info.estimatedIndividualFee) - individualJoiningFee)
      : individualAnnualFee !== undefined
        ? Math.round(individualAnnualFee * Number(info?.firstYearRate ?? 0.5))
        : 0;

  const getTierFirstYearFee = (tier?: PublicRegistrationTierDto | null) => {
    if (!tier) return 0;
    if (tier.estimatedFirstYearTotal !== undefined) {
      return Math.max(
        0,
        Number(tier.estimatedFirstYearTotal) - enterpriseJoiningFee,
      );
    }
    return Math.round(
      Number(tier.annualFee ?? 0) * Number(info?.firstYearRate ?? 0.5),
    );
  };

  const activeTierFirstYearFee = getTierFirstYearFee(activeTier);

  const estimatedTotal =
    memberType === "Enterprise"
      ? (activeTier?.estimatedFirstYearTotal ??
        activeTierFirstYearFee + enterpriseJoiningFee)
      : individualTotal;

  return (
    <div className={styles.page}>
      <DecorativeBackground variant="main" />

      <main className={styles.wrapper}>
        <PublicPortalHeader activeTab="register" />

        <div className={styles.mainCard}>
          {submitted ? (
            <section className={styles.successBox} aria-label="Kết quả nộp hồ sơ">
              <span className={styles.regCodeBadge}>
                Mã hồ sơ: {submitted.registrationCode}
              </span>
              <h2 className={styles.cardHeading}>
                Đã tiếp nhận hồ sơ đăng ký thành công
              </h2>
              <p className={styles.cardSubtitle}>
                {submitted.message ||
                  `Hồ sơ ${submitted.registrationCode} đã được gửi tới Văn phòng HCA.`}
              </p>
              <div className={styles.statusGrid}>
                <div className={styles.statusItem}>
                  <span className={styles.statusItemLabel}>Loại hội viên</span>
                  <span className={styles.statusItemValue}>
                    {submitted.memberType === "Individual"
                      ? "Hội viên Cá nhân"
                      : `Hội viên Doanh nghiệp (${submitted.memberTierName || "Tiêu chuẩn"})`}
                  </span>
                </div>
                <div className={styles.statusItem}>
                  <span className={styles.statusItemLabel}>
                    Dự kiến chi phí năm đầu
                  </span>
                  <span className={styles.statusItemValue}>
                    {formatVnd(submitted.estimatedFirstYearAmount)}
                    {submitted.includesJoiningFee
                      ? " (đã gồm 1.000.000 đ lệ phí gia nhập)"
                      : ""}
                  </span>
                </div>
              </div>
              <p className={styles.policyWarning}>
                Vui lòng chưa chuyển khoản; Văn phòng HCA sẽ liên hệ xác nhận
                trước khi gửi mã VietQR đóng phí.
              </p>
              <div className={styles.actions}>
                <Button
                  text="Đăng ký hồ sơ khác"
                  primary={false}
                  className={styles.wideButton}
                  onClick={resetForm}
                />
                <Link
                  to={`/register/status/${submitted.registrationCode}`}
                  className={styles.navPill}
                >
                  Xem tiến độ hồ sơ
                </Link>
              </div>
            </section>
          ) : (
            <form onSubmit={handleFormSubmit} noValidate>
              {memberType === "Enterprise" && (
                <div
                  className={styles.stepperRail}
                  role="tablist"
                  aria-label="Các bước đăng ký doanh nghiệp"
                >
                  {WIZARD_STEPS.map(({ step, title }) => {
                    const isActive = wizardStep === step;
                    const isDone = wizardStep > step;
                    return (
                      <button
                        key={step}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`${styles.stepperStepBtn} ${
                          isActive
                            ? styles.stepperStepActive
                            : isDone
                              ? styles.stepperStepDone
                              : ""
                        }`}
                        onClick={() => goToStep(step)}
                      >
                        <span className={styles.stepperNum}>
                          {isDone ? "✓" : step}
                        </span>
                        <span className={styles.stepperLabel}>{title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className={styles.formBody}>
                {/* Bước 1 (hoặc Cá nhân): Chọn loại & gói hội viên */}
                {(memberType === "Individual" || wizardStep === 1) && (
                  <>
                    <div className={styles.section}>
                      <h2 className={styles.sectionTitle}>
                        1. Loại hình Hội viên
                      </h2>
                      <div
                        className={styles.typeSwitch}
                        role="radiogroup"
                        aria-label="Loại hình hội viên"
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={memberType === "Enterprise"}
                          className={`${styles.typeButton} ${
                            memberType === "Enterprise"
                              ? styles.typeButtonActive
                              : ""
                          }`}
                          onClick={() => {
                            setMemberType("Enterprise");
                            setWizardStep(1);
                            setErrors({});
                            setDuplicateMessages([]);
                          }}
                        >
                          <div className={styles.typeTextGroup}>
                            <span className={styles.typeTitle}>
                              Hội viên Doanh nghiệp / Đơn vị
                            </span>
                            <span className={styles.typeDesc}>
                              Công ty, tổ chức hoạt động trong lĩnh vực CNTT
                              &amp; liên quan
                            </span>
                          </div>
                          <span
                            className={styles.tierRadioDot}
                            aria-hidden="true"
                          >
                            {memberType === "Enterprise" ? "✓" : ""}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={memberType === "Individual"}
                          className={`${styles.typeButton} ${
                            memberType === "Individual"
                              ? styles.typeButtonActive
                              : ""
                          }`}
                          onClick={() => {
                            setMemberType("Individual");
                            setErrors({});
                            setDuplicateMessages([]);
                          }}
                        >
                          <div className={styles.typeTextGroup}>
                            <span className={styles.typeTitle}>
                              Hội viên Cá nhân
                            </span>
                            <span className={styles.typeDesc}>
                              Chuyên gia, giảng viên, cá nhân hoạt động ngành
                              CNTT
                            </span>
                          </div>
                          <span
                            className={styles.tierRadioDot}
                            aria-hidden="true"
                          >
                            {memberType === "Individual" ? "✓" : ""}
                          </span>
                        </button>
                      </div>
                    </div>

                    {memberType === "Enterprise" &&
                      (loadingInfo ? (
                        <LoadingState
                          variant="inline"
                          size="sm"
                          text="Đang tải bảng hạng hội viên..."
                        />
                      ) : (
                        Boolean(visibleTiers.length) && (
                          <div className={styles.section}>
                            <h2 className={styles.sectionTitle}>
                              2. Đăng ký cấp Hội viên
                            </h2>
                            <div
                              className={`${styles.tierGrid} ${
                                visibleTiers.length >= 4
                                  ? styles.tierGridTwoCol
                                  : ""
                              }`}
                            >
                              {visibleTiers.map((tier) => {
                                const isSelected = selectedTierId === tier.id;
                                const details = getTierPresentation(
                                  tier.code,
                                  tier.name,
                                );
                                const annualFee = Number(tier.annualFee ?? 0);
                                const tierFirstYearFee =
                                  getTierFirstYearFee(tier);
                                const showDiscount =
                                  discountPercent > 0 &&
                                  annualFee > tierFirstYearFee;
                                return (
                                  <button
                                    key={tier.id}
                                    type="button"
                                    className={`${styles.tierCard} ${
                                      isSelected ? styles.tierCardActive : ""
                                    }`}
                                    onClick={() =>
                                      setSelectedTierId(Number(tier.id ?? 1))
                                    }
                                  >
                                    <div className={styles.tierHead}>
                                      <div className={styles.tierNameGroup}>
                                        <span className={styles.tierName}>
                                          {tier.name}
                                        </span>
                                        {details?.badge && (
                                          <span className={styles.tierBadge}>
                                            {details.badge}
                                          </span>
                                        )}
                                      </div>
                                      <span
                                        className={styles.tierRadioDot}
                                        aria-hidden="true"
                                      >
                                        {isSelected ? "✓" : ""}
                                      </span>
                                    </div>
                                    {showDiscount ? (
                                      <div className={styles.tierDiscountRow}>
                                        <span
                                          className={styles.tierAnnualStrike}
                                        >
                                          {formatVnd(annualFee)}/năm
                                        </span>
                                        <span
                                          className={styles.tierDiscountBadge}
                                        >
                                          -{discountPercent}% Quý{" "}
                                          {currentQuarter}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className={styles.tierAnnual}>
                                        Thường niên: {formatVnd(annualFee)}
                                        /năm
                                      </span>
                                    )}
                                    <div className={styles.tierPriceRow}>
                                      <span className={styles.tierFirstYear}>
                                        {formatVnd(tierFirstYearFee)}
                                      </span>
                                      <span className={styles.tierPriceUnit}>
                                        Hội phí năm đầu
                                      </span>
                                    </div>
                                    <span className={styles.tierJoiningNote}>
                                      Chưa bao gồm{" "}
                                      {formatVnd(enterpriseJoiningFee)} lệ phí
                                      gia nhập
                                    </span>
                                    {details ? (
                                      <>
                                        <span className={styles.tierSummary}>
                                          {details.summary}
                                        </span>
                                        <ul className={styles.tierBenefitsList}>
                                          {details.benefits.map((benefit) => (
                                            <li
                                              key={benefit}
                                              className={styles.tierBenefitItem}
                                            >
                                              <span
                                                className={
                                                  styles.tierBenefitCheck
                                                }
                                                aria-hidden="true"
                                              >
                                                ✓
                                              </span>
                                              <span>{benefit}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </>
                                    ) : (
                                      tier.description && (
                                        <span className={styles.tierNote}>
                                          {tier.description}
                                        </span>
                                      )
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            <div className={styles.affiliateCheckbox}>
                              <Checkbox
                                label="Doanh nghiệp ngoài TP.HCM hoặc có vốn đầu tư nước ngoài (Hội viên Liên kết)"
                                checked={isAffiliate}
                                onChange={(event) =>
                                  setIsAffiliate(event.target.checked)
                                }
                              />
                            </div>
                          </div>
                        )
                      ))}

                    {memberType === "Individual" && !loadingInfo && (
                      <div className={styles.section}>
                        <h2 className={styles.sectionTitle}>
                          2. Mức hội phí Hội viên Cá nhân
                        </h2>
                        <div
                          className={`${styles.tierCard} ${styles.tierCardActive}`}
                        >
                          <div className={styles.tierHead}>
                            <div className={styles.tierNameGroup}>
                              <span className={styles.tierName}>
                                Hội viên Cá nhân
                              </span>
                            </div>
                            <span
                              className={styles.tierRadioDot}
                              aria-hidden="true"
                            >
                              ✓
                            </span>
                          </div>
                          {individualAnnualFee !== undefined &&
                            individualAnnualFee > 0 &&
                            (discountPercent > 0 ? (
                              <div className={styles.tierAnnualRow}>
                                <span className={styles.tierAnnualStrike}>
                                  {formatVnd(individualAnnualFee)}/năm
                                </span>
                                <span className={styles.tierDiscountBadge}>
                                  -{discountPercent}% Quý {currentQuarter}
                                </span>
                              </div>
                            ) : (
                              <span className={styles.tierAnnual}>
                                Thường niên: {formatVnd(individualAnnualFee)}
                                /năm
                              </span>
                            ))}
                          <div className={styles.tierPriceRow}>
                            <span className={styles.tierFirstYear}>
                              {formatVnd(individualFirstYearFee)}
                            </span>
                            <span className={styles.tierPriceUnit}>
                              Hội phí năm đầu
                            </span>
                          </div>
                          <span className={styles.tierJoiningNote}>
                            {individualJoiningFee > 0
                              ? `Chưa bao gồm ${formatVnd(individualJoiningFee)} lệ phí gia nhập`
                              : "Không thu lệ phí gia nhập (0 đ)"}
                          </span>
                          <span className={styles.tierSummary}>
                            {INDIVIDUAL_PRESENTATION.summary}
                          </span>
                          <ul className={styles.tierBenefitsList}>
                            {INDIVIDUAL_PRESENTATION.benefits.map((benefit) => (
                              <li
                                key={benefit}
                                className={styles.tierBenefitItem}
                              >
                                <span
                                  className={styles.tierBenefitCheck}
                                  aria-hidden="true"
                                >
                                  ✓
                                </span>
                                <span>{benefit}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Bước 2 (Enterprise): Thông tin chung về Doanh nghiệp */}
                {memberType === "Enterprise" && wizardStep === 2 && (
                  <div className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                      Thông tin chung về Doanh nghiệp
                    </h2>
                    <div className={styles.grid2}>
                      <div className={`${styles.field} ${styles.fullSpan}`}>
                        <Input
                          label="Tên doanh nghiệp (Tiếng Việt)"
                          required
                          position="top"
                          value={nameVi}
                          error={errors.nameVi}
                          placeholder="Nhập tên doanh nghiệp theo giấy phép kinh doanh"
                          onChange={(val) => {
                            setNameVi(val);
                            setErrors((p) => ({ ...p, nameVi: "" }));
                          }}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Tên doanh nghiệp (Tiếng Anh)"
                          position="top"
                          value={nameEn}
                          placeholder="VD: ABC Technology Joint Stock Company"
                          onChange={setNameEn}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Tên viết tắt"
                          position="top"
                          value={shortName}
                          placeholder="VD: ABCTECH"
                          onChange={setShortName}
                        />
                      </div>
                      <div
                        className={styles.field}
                        onBlur={() =>
                          void runDuplicateCheck(entEmail, taxCode, "Enterprise")
                        }
                      >
                        <Input
                          label="Mã số thuế"
                          position="top"
                          value={taxCode}
                          placeholder="Nhập mã số thuế doanh nghiệp"
                          onChange={(val) => {
                            setTaxCode(val);
                            if (!val.trim() && !entEmail.trim()) {
                              setDuplicateMessages([]);
                            }
                          }}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Ngày thành lập"
                          type="date"
                          position="top"
                          value={foundedDate}
                          placeholder="dd/mm/yyyy"
                          onChange={setFoundedDate}
                        />
                      </div>
                      <div
                        className={styles.field}
                        onBlur={() =>
                          void runDuplicateCheck(entEmail, taxCode, "Enterprise")
                        }
                      >
                        <Input
                          label="Email liên hệ doanh nghiệp"
                          type="email"
                          required
                          position="top"
                          value={entEmail}
                          error={errors.entEmail}
                          placeholder="contact@company.vn"
                          onChange={(val) => {
                            setEntEmail(val);
                            setErrors((p) => ({ ...p, entEmail: "" }));
                            if (!val.trim() && !taxCode.trim()) {
                              setDuplicateMessages([]);
                            }
                          }}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Số điện thoại"
                          type="tel"
                          required
                          position="top"
                          value={entPhone}
                          error={errors.entPhone}
                          placeholder="VD: 028 3822 1234"
                          onChange={(val) => {
                            setEntPhone(formatPhoneInput(val));
                            setErrors((p) => ({ ...p, entPhone: "" }));
                          }}
                        />
                      </div>

                      {duplicateMessages.length > 0 && (
                        <div
                          className={`${styles.duplicateWarning} ${styles.fullSpan}`}
                          role="alert"
                        >
                          {duplicateMessages.join(" ")}
                        </div>
                      )}

                      <div className={`${styles.field} ${styles.fullSpan}`}>
                        <Input
                          label="Địa chỉ trụ sở chính"
                          required
                          position="top"
                          value={headOffice}
                          error={errors.headOffice}
                          placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/TP"
                          onChange={(val) => {
                            setHeadOffice(val);
                            setErrors((p) => ({ ...p, headOffice: "" }));
                          }}
                        />
                      </div>
                      <div className={`${styles.field} ${styles.fullSpan}`}>
                        <Input
                          label="Địa chỉ văn phòng giao dịch"
                          position="top"
                          value={transactionOffice}
                          placeholder="Nhập địa chỉ văn phòng giao dịch (nếu khác trụ sở)"
                          onChange={setTransactionOffice}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Website"
                          position="top"
                          value={website}
                          placeholder="https://company.vn"
                          onChange={setWebsite}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Fanpage doanh nghiệp"
                          position="top"
                          value={fanpage}
                          placeholder="https://facebook.com/company"
                          onChange={setFanpage}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Vốn điều lệ (VNĐ)"
                          position="top"
                          inputMode="numeric"
                          value={charterCapital}
                          placeholder="VD: 5.000.000.000"
                          onChange={(val) =>
                            setCharterCapital(formatMoneyInput(val))
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Doanh thu năm 2025 (VNĐ)"
                          position="top"
                          inputMode="numeric"
                          value={revenue2025}
                          placeholder="VD: 20.000.000.000"
                          onChange={(val) =>
                            setRevenue2025(formatMoneyInput(val))
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Tổng số cán bộ CNV"
                          type="number"
                          position="top"
                          value={totalStaff}
                          placeholder="Nhập tổng số cán bộ CNV"
                          onChange={setTotalStaff}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Nhân viên toàn thời gian"
                          type="number"
                          position="top"
                          value={fullTimeStaff}
                          placeholder="Nhập số nhân viên toàn thời gian"
                          onChange={setFullTimeStaff}
                        />
                      </div>
                      <div className={`${styles.field} ${styles.fullSpan}`}>
                        <Select
                          label="Quy mô doanh nghiệp"
                          className={styles.selectTop}
                          placeholder="Vui lòng chọn quy mô doanh nghiệp"
                          options={sizeOptions}
                          value={entSize}
                          onChange={(v) =>
                            setEntSize(typeof v === "string" ? v : "")
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Cá nhân (1 bước) */}
                {memberType === "Individual" && (
                  <div className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                      Thông tin Hội viên Cá nhân
                    </h2>
                    <div className={styles.grid2}>
                      <div className={styles.field}>
                        <Input
                          label="Họ và tên"
                          required
                          position="top"
                          value={fullName}
                          error={errors.fullName}
                          placeholder="Nhập họ và tên"
                          onChange={(val) => {
                            setFullName(val);
                            setErrors((p) => ({ ...p, fullName: "" }));
                          }}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Chức vụ"
                          position="top"
                          value={position}
                          placeholder="VD: Chuyên gia / Giảng viên / Quản lý"
                          onChange={setPosition}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Đơn vị công tác"
                          position="top"
                          value={unit}
                          placeholder="Nhập tên cơ quan / doanh nghiệp đang công tác"
                          onChange={setUnit}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Ngày sinh"
                          type="date"
                          required
                          position="top"
                          value={indBirthday}
                          error={errors.indBirthday}
                          placeholder="dd/mm/yyyy"
                          onChange={(val) => {
                            setIndBirthday(val);
                            setErrors((p) => ({ ...p, indBirthday: "" }));
                          }}
                        />
                      </div>
                      <div className={styles.field}>
                        <Input
                          label="Số điện thoại"
                          type="tel"
                          required
                          position="top"
                          value={indPhone}
                          error={errors.indPhone}
                          placeholder="VD: 0909 123 456"
                          onChange={(val) => {
                            setIndPhone(formatPhoneInput(val));
                            setErrors((p) => ({ ...p, indPhone: "" }));
                          }}
                        />
                      </div>
                      <div
                        className={styles.field}
                        onBlur={() =>
                          void runDuplicateCheck(
                            indEmail,
                            undefined,
                            "Individual",
                          )
                        }
                      >
                        <Input
                          label="Email liên hệ"
                          type="email"
                          required
                          position="top"
                          value={indEmail}
                          error={errors.indEmail}
                          placeholder="email@example.com"
                          onChange={(val) => {
                            setIndEmail(val);
                            setErrors((p) => ({ ...p, indEmail: "" }));
                          }}
                        />
                      </div>

                      {duplicateMessages.length > 0 && (
                        <div
                          className={`${styles.duplicateWarning} ${styles.fullSpan}`}
                          role="alert"
                        >
                          {duplicateMessages.join(" ")}
                        </div>
                      )}

                      <div className={styles.field}>
                        <Select
                          label="Ngành"
                          className={styles.selectTop}
                          placeholder="Chọn ngành hoạt động"
                          options={industryOptions}
                          value={indIndustry}
                          onChange={(v) =>
                            setIndIndustry(typeof v === "string" ? v : "")
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <Select
                          label="Lĩnh vực"
                          className={styles.selectTop}
                          placeholder="Chọn lĩnh vực chuyên môn"
                          options={allFieldOptions}
                          value={indField}
                          onChange={(v) =>
                            setIndField(typeof v === "string" ? v : "")
                          }
                        />
                      </div>
                      <div
                        className={`${styles.field} ${styles.genderField} ${styles.fullSpan}`}
                      >
                        <Radio
                          name="indGender"
                          label="Giới tính"
                          required
                          options={GENDER_OPTIONS}
                          value={indGender}
                          error={errors.indGender}
                          onChange={(val) => {
                            setIndGender(val);
                            setErrors((p) => ({ ...p, indGender: "" }));
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Bước 3 (Enterprise): Lãnh đạo đơn vị (Bắt buộc LeaderName *) & Phụ trách kết nối */}
                {memberType === "Enterprise" && wizardStep === 3 && (
                  <div className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                      Thông tin Lãnh đạo &amp; Nhân sự Phụ trách kết nối
                    </h2>

                    <div className={styles.personCard}>
                      <div className={styles.personCardHeader}>
                        <h3 className={styles.personCardTitle}>
                          1. Lãnh đạo đơn vị
                        </h3>
                      </div>
                      <div className={styles.grid2}>
                        <div className={styles.field}>
                          <Input
                            label="Họ và tên lãnh đạo đơn vị"
                            required
                            position="top"
                            value={leaderName}
                            error={errors.leaderName}
                            placeholder="Nhập họ và tên lãnh đạo đơn vị"
                            onChange={(val) => {
                              setLeaderName(val);
                              setErrors((p) => ({ ...p, leaderName: "" }));
                            }}
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Chức vụ"
                            position="top"
                            value={leaderPosition}
                            placeholder="VD: Giám đốc / Tổng Giám đốc"
                            onChange={setLeaderPosition}
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Ngày sinh"
                            type="date"
                            position="top"
                            value={leaderBirthday}
                            placeholder="dd/mm/yyyy"
                            onChange={setLeaderBirthday}
                          />
                        </div>
                        <div className={`${styles.field} ${styles.genderField}`}>
                          <Radio
                            name="leaderGender"
                            label="Giới tính"
                            options={GENDER_OPTIONS}
                            value={leaderGender}
                            onChange={setLeaderGender}
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Di động lãnh đạo"
                            type="tel"
                            position="top"
                            value={leaderPhone}
                            placeholder="VD: 0909 123 456"
                            onChange={(val) =>
                              setLeaderPhone(formatPhoneInput(val))
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Email liên hệ trực tiếp"
                            type="email"
                            required
                            position="top"
                            value={leaderEmail}
                            error={errors.leaderEmail}
                            placeholder="ceo@company.vn"
                            onChange={(val) => {
                              setLeaderEmail(val);
                              setErrors((p) => ({ ...p, leaderEmail: "" }));
                            }}
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Viber lãnh đạo"
                            position="top"
                            value={leaderViber}
                            placeholder="Nhập số điện thoại hoặc tên Viber"
                            onChange={setLeaderViber}
                          />
                        </div>
                      </div>
                    </div>

                    <div className={styles.personCard}>
                      <div className={styles.personCardHeader}>
                        <h3 className={styles.personCardTitle}>
                          2. Phụ trách kết nối 1
                        </h3>
                      </div>
                      <div className={styles.grid2}>
                        <div className={styles.field}>
                          <Input
                            label="Họ và tên phụ trách kết nối 1"
                            required
                            position="top"
                            value={connector1.fullName}
                            error={errors.connector1FullName}
                            placeholder="Nhập họ và tên người phụ trách kết nối 1"
                            onChange={(val) =>
                              updateConnector(
                                setConnector1,
                                "fullName",
                                val,
                                "connector1FullName",
                              )
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Chức vụ"
                            required
                            position="top"
                            value={connector1.position}
                            error={errors.connector1Position}
                            placeholder="VD: Trưởng phòng Đối ngoại / Marketing"
                            onChange={(val) =>
                              updateConnector(
                                setConnector1,
                                "position",
                                val,
                                "connector1Position",
                              )
                            }
                          />
                        </div>
                        <div className={`${styles.field} ${styles.genderField}`}>
                          <Radio
                            name="connector1Gender"
                            label="Giới tính"
                            required
                            options={GENDER_OPTIONS}
                            value={connector1.gender}
                            error={errors.connector1Gender}
                            onChange={(val) =>
                              updateConnector(
                                setConnector1,
                                "gender",
                                val,
                                "connector1Gender",
                              )
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Di động"
                            type="tel"
                            required
                            position="top"
                            value={connector1.phone}
                            error={errors.connector1Phone}
                            placeholder="VD: 0909 123 456"
                            onChange={(val) =>
                              updateConnector(
                                setConnector1,
                                "phone",
                                formatPhoneInput(val),
                                "connector1Phone",
                              )
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Email liên hệ trực tiếp"
                            type="email"
                            required
                            position="top"
                            value={connector1.email}
                            error={errors.connector1Email}
                            placeholder="ketnoi1@company.vn"
                            onChange={(val) =>
                              updateConnector(
                                setConnector1,
                                "email",
                                val,
                                "connector1Email",
                              )
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Viber"
                            position="top"
                            value={connector1.viber}
                            placeholder="Nhập số điện thoại hoặc tên Viber"
                            onChange={(val) =>
                              updateConnector(setConnector1, "viber", val)
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className={styles.personCard}>
                      <div className={styles.personCardHeader}>
                        <h3 className={styles.personCardTitle}>
                          3. Phụ trách kết nối 2 (tùy chọn)
                        </h3>
                        <button
                          type="button"
                          className={styles.toggleLinkBtn}
                          onClick={() =>
                            setShowConnector2((v) => {
                              if (v) {
                                setConnector2({ ...EMPTY_CONNECTOR });
                                setErrors((p) => ({
                                  ...p,
                                  connector2FullName: "",
                                  connector2Position: "",
                                  connector2Gender: "",
                                  connector2Phone: "",
                                  connector2Email: "",
                                }));
                              }
                              return !v;
                            })
                          }
                        >
                          {showConnector2 ? "Thu gọn" : "+ Thêm người kết nối 2"}
                        </button>
                      </div>
                      {showConnector2 && (
                        <div className={styles.grid2}>
                          <div className={styles.field}>
                            <Input
                              label="Họ và tên phụ trách kết nối 2"
                              required
                              position="top"
                              value={connector2.fullName}
                              error={errors.connector2FullName}
                              placeholder="Nhập họ và tên người phụ trách kết nối 2"
                              onChange={(val) =>
                                updateConnector(
                                  setConnector2,
                                  "fullName",
                                  val,
                                  "connector2FullName",
                                )
                              }
                            />
                          </div>
                          <div className={styles.field}>
                            <Input
                              label="Chức vụ"
                              required
                              position="top"
                              value={connector2.position}
                              error={errors.connector2Position}
                              placeholder="VD: Chuyên viên Kinh doanh / Dự án"
                              onChange={(val) =>
                                updateConnector(
                                  setConnector2,
                                  "position",
                                  val,
                                  "connector2Position",
                                )
                              }
                            />
                          </div>
                          <div
                            className={`${styles.field} ${styles.genderField}`}
                          >
                            <Radio
                              name="connector2Gender"
                              label="Giới tính"
                              required
                              options={GENDER_OPTIONS}
                              value={connector2.gender}
                              error={errors.connector2Gender}
                              onChange={(val) =>
                                updateConnector(
                                  setConnector2,
                                  "gender",
                                  val,
                                  "connector2Gender",
                                )
                              }
                            />
                          </div>
                          <div className={styles.field}>
                            <Input
                              label="Di động"
                              type="tel"
                              required
                              position="top"
                              value={connector2.phone}
                              error={errors.connector2Phone}
                              placeholder="VD: 0909 123 456"
                              onChange={(val) =>
                                updateConnector(
                                  setConnector2,
                                  "phone",
                                  formatPhoneInput(val),
                                  "connector2Phone",
                                )
                              }
                            />
                          </div>
                          <div className={styles.field}>
                            <Input
                              label="Email liên hệ trực tiếp"
                              type="email"
                              required
                              position="top"
                              value={connector2.email}
                              error={errors.connector2Email}
                              placeholder="ketnoi2@company.vn"
                              onChange={(val) =>
                                updateConnector(
                                  setConnector2,
                                  "email",
                                  val,
                                  "connector2Email",
                                )
                              }
                            />
                          </div>
                          <div className={styles.field}>
                            <Input
                              label="Viber"
                              position="top"
                              value={connector2.viber}
                              placeholder="Nhập số điện thoại hoặc tên Viber"
                              onChange={(val) =>
                                updateConnector(setConnector2, "viber", val)
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Bước 4 (Enterprise): Sản phẩm chủ lực, Danh mục từ API & GPKD */}
                {memberType === "Enterprise" && wizardStep === 4 && (
                  <>
                    <div className={styles.section}>
                      <h2 className={styles.sectionTitle}>
                        Sản phẩm chủ lực (tối đa 03 sản phẩm)
                      </h2>
                      <div className={styles.productTable}>
                        <div className={styles.productTableHead}>
                          <span>STT</span>
                          <span>Tên sản phẩm chủ lực</span>
                          <span>Giới thiệu (Mô tả ngắn hoặc link sản phẩm)</span>
                        </div>
                        {keyProducts.map((product, index) => (
                          <div key={index} className={styles.productRow}>
                            <span className={styles.productStt}>
                              {index + 1}
                            </span>
                            <div className={styles.field}>
                              <Input
                                label={`Sản phẩm chủ lực ${index + 1}`}
                                position="top"
                                value={product.name}
                                placeholder={`Nhập tên sản phẩm chủ lực ${index + 1}`}
                                onChange={(val) =>
                                  updateProduct(index, "name", val)
                                }
                              />
                            </div>
                            <div className={styles.field}>
                              <Input
                                label={`Giới thiệu sản phẩm ${index + 1}`}
                                position="top"
                                value={product.description}
                                placeholder="Mô tả tóm tắt hoặc https://..."
                                onChange={(val) =>
                                  updateProduct(index, "description", val)
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={styles.section}>
                      <h2 className={styles.sectionTitle}>
                        Ngành nghề, Lĩnh vực, Thị trường &amp; Nhóm khách hàng
                      </h2>
                      <div className={styles.grid2}>
                        <div className={styles.field}>
                          <Select
                            label="Ngành chính"
                            className={styles.selectTop}
                            placeholder="Chọn ngành từ danh mục HCA"
                            options={industryOptions}
                            value={entIndustry}
                            onChange={handleIndustryChange}
                          />
                        </div>
                        <div className={styles.field}>
                          <Select
                            label="Lĩnh vực hoạt động"
                            className={styles.selectTop}
                            placeholder="Chọn lĩnh vực từ danh mục HCA"
                            options={filteredFieldOptions}
                            value={entField}
                            onChange={handleFieldChange}
                          />
                        </div>
                        <div className={`${styles.field} ${styles.fullSpan}`}>
                          <Input
                            label="Giải pháp – Sản phẩm – Dịch vụ chủ lực khác (tự điền)"
                            position="top"
                            value={otherSolution}
                            placeholder="Nhập chi tiết giải pháp, sản phẩm, dịch vụ khác nếu chưa có trong danh mục"
                            onChange={setOtherSolution}
                          />
                        </div>
                        <div className={styles.field}>
                          <Select
                            label="Thị trường hoạt động"
                            multiple
                            className={styles.selectTop}
                            placeholder="Chọn một hoặc nhiều thị trường"
                            options={marketOptions}
                            value={selectedMarkets}
                            onChange={(val) =>
                              setSelectedMarkets(Array.isArray(val) ? val : [])
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Thị trường khác (ghi rõ)"
                            position="top"
                            value={otherMarket}
                            placeholder="Nhập thị trường khác nếu có..."
                            onChange={setOtherMarket}
                          />
                        </div>
                        <div className={styles.field}>
                          <Select
                            label="Nhóm khách hàng mục tiêu"
                            multiple
                            className={styles.selectTop}
                            placeholder="Chọn một hoặc nhiều nhóm khách hàng"
                            options={targetCustomerOptions}
                            value={selectedTargets}
                            onChange={(val) =>
                              setSelectedTargets(Array.isArray(val) ? val : [])
                            }
                          />
                        </div>
                        <div className={styles.field}>
                          <Input
                            label="Nhóm khách hàng khác (ghi rõ)"
                            position="top"
                            value={otherTarget}
                            placeholder="Nhập nhóm khách hàng khác nếu có..."
                            onChange={setOtherTarget}
                          />
                        </div>
                      </div>
                    </div>

                    <div className={styles.section}>
                      <h2 className={styles.sectionTitle}>Hồ sơ đính kèm</h2>
                      <div className={styles.field}>
                        <span className={styles.label}>
                          Giấy phép kinh doanh (PDF, PNG, JPG, DOCX - tối đa
                          10MB)
                          <span className={styles.requiredMark}> *</span>
                        </span>
                        <div
                          className={`${styles.dropzone} ${
                            errors.businessLicenseFile ? styles.dropzoneError : ""
                          }`}
                        >
                          <label
                            htmlFor="business-license-input"
                            className={styles.dropzoneLabel}
                          >
                            <span
                              className={styles.dropzoneIcon}
                              aria-hidden="true"
                            >
                              ↑
                            </span>
                            <span className={styles.dropzoneTextGroup}>
                              <span className={styles.dropzoneTitle}>
                                {businessLicenseFile
                                  ? businessLicenseFile.name
                                  : "Tải lên Giấy phép kinh doanh"}
                              </span>
                              <span className={styles.dropzoneHint}>
                                Nhấn để chọn tệp từ thiết bị của bạn
                              </span>
                            </span>
                          </label>
                          <input
                            ref={fileInputRef}
                            id="business-license-input"
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.docx"
                            className={styles.hiddenFileInput}
                            aria-label="Giấy phép kinh doanh"
                            aria-invalid={Boolean(errors.businessLicenseFile)}
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null;
                              setBusinessLicenseFile(file);
                              if (file) {
                                setErrors((p) => ({
                                  ...p,
                                  businessLicenseFile: "",
                                }));
                              }
                            }}
                          />
                          {businessLicenseFile && (
                            <button
                              type="button"
                              className={styles.dropzoneRemoveBtn}
                              aria-label="Gỡ tệp"
                              title="Gỡ tệp"
                              onClick={() => {
                                setBusinessLicenseFile(null);
                                if (fileInputRef.current) {
                                  fileInputRef.current.value = "";
                                }
                              }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {errors.businessLicenseFile && (
                          <span
                            className={styles.errorMessage}
                            role="alert"
                          >
                            {errors.businessLicenseFile}
                          </span>
                        )}
                      </div>

                      <p className={styles.confidentialNote}>
                        (Thông tin trên nhằm phục vụ Hội viên tốt hơn, HCA sẽ
                        giữ bí mật không phát hành ra ngoài).
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className={styles.wizardFooter}>
                <div className={styles.footerMainRow}>
                  <div className={styles.footerSummaryColumns}>
                    <div className={styles.footerSummaryCol}>
                      <span className={styles.footerSummaryLabel}>
                        {memberType === "Enterprise"
                          ? `Phí ${activeTier?.name || "Hội viên Tiêu chuẩn"} (${ratePercent}% Quý ${currentQuarter})`
                          : discountPercent > 0
                            ? `Phí Hội viên Cá nhân (${ratePercent}% Quý ${currentQuarter})`
                            : "Phí Hội viên Cá nhân"}
                      </span>
                      <strong className={styles.footerSummaryValue}>
                        {memberType === "Enterprise"
                          ? formatVnd(activeTierFirstYearFee)
                          : formatVnd(individualFirstYearFee)}
                      </strong>
                    </div>
                    <div className={styles.footerSummaryCol}>
                      <span className={styles.footerSummaryLabel}>
                        Lệ phí gia nhập (1 lần)
                      </span>
                      <strong className={styles.footerSummaryValue}>
                        {memberType === "Enterprise"
                          ? formatVnd(enterpriseJoiningFee)
                          : individualJoiningFee > 0
                            ? formatVnd(individualJoiningFee)
                            : "0 đ (Miễn phí)"}
                      </strong>
                    </div>
                    <div
                      className={`${styles.footerSummaryCol} ${styles.footerTotalCol}`}
                    >
                      <span className={styles.footerSummaryLabel}>
                        Tổng dự kiến năm đầu
                      </span>
                      <strong className={styles.footerPrice}>
                        {formatVnd(estimatedTotal)}
                      </strong>
                    </div>
                  </div>

                  <div className={styles.footerButtons}>
                    {memberType === "Enterprise" && wizardStep > 1 && (
                      <Button
                        key="wizard-prev"
                        type="button"
                        text="← Quay lại"
                        primary={false}
                        className={styles.navActionBtn}
                        onClick={() =>
                          goToStep(
                            wizardStep === 4 ? 3 : wizardStep === 3 ? 2 : 1,
                          )
                        }
                      />
                    )}
                    {memberType === "Enterprise" && wizardStep < 4 ? (
                      <Button
                        key="wizard-next"
                        type="button"
                        text="Tiếp tục →"
                        className={styles.navActionBtn}
                        onClick={() =>
                          goToStep(
                            wizardStep === 1 ? 2 : wizardStep === 2 ? 3 : 4,
                          )
                        }
                      />
                    ) : (
                      <Button
                        key="wizard-submit"
                        type="button"
                        text="Gửi hồ sơ đăng ký"
                        loading={submitting}
                        className={styles.navActionBtn}
                        onClick={() => void submitRegistration()}
                      />
                    )}
                  </div>
                </div>

                <span className={styles.footerPolicyNote}>
                  Vui lòng chưa chuyển khoản; Văn phòng HCA sẽ liên hệ xác nhận
                  trước khi gửi mã VietQR đóng phí.
                </span>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default PublicRegistrationPage;
