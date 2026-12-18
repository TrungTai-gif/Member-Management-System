import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Status from "../../components/Status/Status";
import { getVietQrStatus } from "../../services/apiPayment";
import {
  getRegistrationStatus,
  type RegistrationStatusResponse,
} from "../../services/apiRegistration";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import PublicPortalHeader from "./PublicPortalHeader";
import styles from "./PublicRegistration.module.css";
import { scrollToFirstError } from "./hcaFormConstants";

const formatVnd = (amount?: number | null) =>
  `${Number(amount ?? 0).toLocaleString("vi-VN")} đ`;

const STATUS_BADGE: Record<
  string,
  { text: string; status: "success" | "warning" | "error" }
> = {
  PendingReview: { text: "Chờ văn phòng HCA thẩm định", status: "warning" },
  WaitingPayment: {
    text: "Chờ đóng hội phí kỳ đầu (VietQR)",
    status: "warning",
  },
  Completed: { text: "Đã kết nạp hội viên chính thức", status: "success" },
  Rejected: { text: "Hồ sơ chưa được duyệt", status: "error" },
};

const MILESTONE_STEPS = [
  {
    key: "received",
    label: "1. Tiếp nhận",
    desc: "Hệ thống ghi nhận phiếu & cấp mã hồ sơ",
  },
  {
    key: "review",
    label: "2. Thẩm định",
    desc: "Văn phòng HCA kiểm tra & xác nhận thông tin",
  },
  {
    key: "payment",
    label: "3. Thanh toán",
    desc: "Đóng hội phí kỳ đầu qua mã VietQR",
  },
  {
    key: "admitted",
    label: "4. Kết nạp",
    desc: "Cấp mã hội viên chính thức & mật khẩu qua Email",
  },
] as const;

const getStepState = (
  index: number,
  status?: string | null,
): "done" | "active" | "error" | "pending" => {
  if (!status) {
    return "pending";
  }
  if (status === "Rejected") {
    if (index === 0) return "done";
    if (index === 1) return "error";
    return "pending";
  }
  if (status === "Completed") {
    return "done";
  }
  if (status === "WaitingPayment") {
    if (index < 2) return "done";
    if (index === 2) return "active";
    return "pending";
  }
  if (index === 0) return "done";
  if (index === 1) return "active";
  return "pending";
};

const RegistrationStatusPage = () => {
  const { registrationCode: paramCode } = useParams<{
    registrationCode?: string;
  }>();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState(paramCode ?? "");
  const [searchError, setSearchError] = useState("");
  const [record, setRecord] = useState<RegistrationStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const loadStatus = useCallback(async (targetCode: string) => {
    const clean = targetCode.trim();
    if (!clean) return;
    setLoading(true);
    setNotFound(false);
    try {
      const data = await getRegistrationStatus(clean);
      if (!data) {
        setRecord(null);
        setNotFound(true);
        scrollToFirstError();
        return;
      }
      setRecord(data);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Không thể tra cứu trạng thái hồ sơ."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCode) {
      setCodeInput(paramCode);
      setSearchError("");
      void loadStatus(paramCode);
    } else {
      setRecord(null);
      setNotFound(false);
    }
  }, [paramCode, loadStatus]);

  // Tự động polling mỗi 3 giây khi hồ sơ đang chờ đóng tiền qua VietQR.
  useEffect(() => {
    if (!record?.registrationCode || record.status !== "WaitingPayment") {
      return;
    }

    let cancelled = false;
    const interval = setInterval(() => {
      void (async () => {
        try {
          if (record.qrOrderCode) {
            const qrRes = await getVietQrStatus(record.qrOrderCode);
            if (!cancelled && qrRes.status === "Paid") {
              const refreshed = await getRegistrationStatus(
                record.registrationCode!,
              );
              if (!cancelled && refreshed) setRecord(refreshed);
              return;
            }
          }
          const latest = await getRegistrationStatus(record.registrationCode!);
          if (!cancelled && latest) setRecord(latest);
        } catch {
          // Bỏ qua lỗi tạm thời trong lúc polling
        }
      })();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [record?.registrationCode, record?.qrOrderCode, record?.status]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const clean = codeInput.trim();
    if (!clean) {
      setSearchError("Vui lòng nhập mã hồ sơ đăng ký (ví dụ: DK000001).");
      scrollToFirstError();
      return;
    }
    setSearchError("");
    navigate(`/register/status/${encodeURIComponent(clean)}`);
  };

  const handleCopy = async (key: string, value?: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast.error("Không thể sao chép vào clipboard.");
    }
  };

  const badge =
    (record?.status && STATUS_BADGE[record.status]) ||
    STATUS_BADGE.PendingReview;

  return (
    <div className={styles.page}>
      <DecorativeBackground variant="main" />

      <main className={styles.wrapper}>
        <PublicPortalHeader activeTab="status" />

        <div className={styles.statusBentoGrid}>
          <section className={styles.statusCardPanel}>
            <div className={styles.cardHeaderGroup}>
              <h2 className={styles.cardHeading}>Tra cứu tiến độ hồ sơ</h2>
              <p className={styles.cardSubtitle}>
                Nhập mã hồ sơ đăng ký để kiểm tra tình trạng thẩm định và mã
                VietQR đóng hội phí kỳ đầu.
              </p>
            </div>

            <form
              className={styles.fusedSearchForm}
              onSubmit={handleSearch}
              noValidate
            >
              <label htmlFor="registration-code-search" className={styles.label}>
                Mã hồ sơ đăng ký <span className={styles.requiredMark}>*</span>
              </label>
              <div className={styles.fusedSearchRow}>
                <div className={styles.fusedSearchField}>
                  <Input
                    id="registration-code-search"
                    required
                    position="top"
                    placeholder="Nhập mã hồ sơ (VD: DK000001)..."
                    value={codeInput}
                    error={searchError}
                    onChange={(val) => {
                      setCodeInput(val);
                      if (searchError) setSearchError("");
                    }}
                  />
                </div>
                <Button
                  type="submit"
                  text="Tra cứu"
                  loading={loading}
                  className={styles.searchButton}
                />
              </div>
            </form>

            {loading && (
              <LoadingState
                variant="inline"
                text="Đang kiểm tra trạng thái hồ sơ..."
              />
            )}

            {!loading && notFound && (
              <div className={styles.bannerError} role="alert">
                Không tìm thấy hồ sơ đăng ký với mã "{codeInput.trim()}". Vui
                lòng kiểm tra lại mã hồ sơ.
              </div>
            )}

            {!loading && record && (
              <div className={styles.statusCard}>
                <div className={styles.statusTopBar}>
                  <span className={styles.regCodeBadge}>
                    {record.registrationCode}
                  </span>
                  <Status text={badge.text} status={badge.status} />
                </div>

                <div className={styles.statusGrid}>
                  <div className={styles.statusItem}>
                    <span className={styles.statusItemLabel}>
                      Tên đơn vị / Cá nhân
                    </span>
                    <span className={styles.statusItemValue}>
                      {record.displayName || "—"}
                    </span>
                  </div>
                  <div className={styles.statusItem}>
                    <span className={styles.statusItemLabel}>
                      Email liên hệ
                    </span>
                    <span className={styles.statusItemValue}>
                      {record.email || "—"}
                    </span>
                  </div>
                  <div className={styles.statusItem}>
                    <span className={styles.statusItemLabel}>
                      Loại / Hạng hội viên
                    </span>
                    <span className={styles.statusItemValue}>
                      {record.memberType === "Individual"
                        ? "Hội viên Cá nhân"
                        : `${record.memberTierName || "Hội viên Tiêu chuẩn"}${record.isAffiliate ? " · Liên kết" : ""}`}
                    </span>
                  </div>
                  <div className={styles.statusItem}>
                    <span className={styles.statusItemLabel}>
                      Chi phí kỳ đầu
                    </span>
                    <span className={styles.statusItemValue}>
                      {formatVnd(record.expectedFirstYearAmount)}
                    </span>
                  </div>
                </div>

                {record.status === "PendingReview" && (
                  <p className={styles.policyWarning}>
                    Hồ sơ đã được tiếp nhận và đang trong bước Thẩm định. Văn
                    phòng HCA sẽ liên hệ xác nhận trước khi mở mã VietQR đóng
                    phí.
                  </p>
                )}

                {record.status === "WaitingPayment" && record.qrImageUrl && (
                  <div className={styles.qrBox}>
                    <img
                      src={record.qrImageUrl}
                      alt={record.qrOrderCode || "VietQR"}
                      className={styles.qrImg}
                    />
                    <div className={styles.bankRows}>
                      <div className={styles.bankRow}>
                        <span>Ngân hàng</span>
                        <strong>{record.bankShortName || "—"}</strong>
                      </div>
                      <div className={styles.bankRow}>
                        <span>Số tài khoản</span>
                        <span
                          style={{
                            display: "inline-flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <strong>{record.accountNumber || "—"}</strong>
                          {record.accountNumber && (
                            <button
                              type="button"
                              className={styles.copyChip}
                              onClick={() =>
                                void handleCopy("stk", record.accountNumber)
                              }
                            >
                              {copiedKey === "stk" ? "Đã chép" : "Copy"}
                            </button>
                          )}
                        </span>
                      </div>
                      <div className={styles.bankRow}>
                        <span>Chủ tài khoản</span>
                        <strong>{record.accountName || "—"}</strong>
                      </div>
                      <div className={styles.bankRow}>
                        <span>Số tiền</span>
                        <strong>
                          {formatVnd(record.expectedFirstYearAmount)}
                        </strong>
                      </div>
                      <div className={styles.bankRow}>
                        <span>Nội dung chuyển khoản</span>
                        <span
                          style={{
                            display: "inline-flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <strong>{record.qrOrderCode || "—"}</strong>
                          {record.qrOrderCode && (
                            <button
                              type="button"
                              className={styles.copyChip}
                              onClick={() =>
                                void handleCopy("content", record.qrOrderCode)
                              }
                            >
                              {copiedKey === "content" ? "Đã chép" : "Copy"}
                            </button>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {record.status === "Completed" && (
                  <div className={styles.bannerSuccess}>
                    Chúc mừng! Hồ sơ đã hoàn tất đóng phí và được kết nạp chính
                    thức. Mã hội viên của bạn là{" "}
                    <strong>{record.approvedLoginCode}</strong> (mật khẩu 8 ký
                    tự đã được gửi tới Email đăng ký).{" "}
                    <Link
                      to="/login"
                      style={{ fontWeight: 700, color: "#166534" }}
                    >
                      Đăng nhập ngay
                    </Link>
                  </div>
                )}

                {record.status === "Rejected" && (
                  <div className={styles.bannerError} role="alert">
                    Hồ sơ chưa được duyệt.
                    {record.rejectReason
                      ? ` Lý do: ${record.rejectReason}`
                      : ""}
                  </div>
                )}
              </div>
            )}
          </section>

          <aside
            className={styles.sideStack}
            aria-label="Thanh tiến độ xử lý hồ sơ"
          >
            <div className={styles.sideCard}>
              <h2 className={styles.sectionTitle}>Thanh tiến độ hồ sơ</h2>
              <p className={styles.cardSubtitle}>
                {record
                  ? `Trạng thái hiện tại của ${record.registrationCode}`
                  : "Tiến trình 4 bước xử lý và kết nạp hội viên HCA."}
              </p>

              <ol
                className={styles.timelineList}
                aria-label="Tiến độ xử lý hồ sơ"
              >
                {MILESTONE_STEPS.map((step, index) => {
                  const state = getStepState(index, record?.status);
                  const stateClass =
                    state === "done"
                      ? styles.timelineItemDone
                      : state === "active"
                        ? styles.timelineItemActive
                        : state === "error"
                          ? styles.timelineItemError
                          : "";
                  return (
                    <li
                      key={step.key}
                      className={`${styles.timelineItem} ${stateClass}`}
                    >
                      <span className={styles.timelineDot}>
                        {state === "done"
                          ? "✓"
                          : state === "error"
                            ? "!"
                            : index + 1}
                      </span>
                      <span className={styles.timelineContent}>
                        <span className={styles.timelineTitle}>
                          {step.label}
                        </span>
                        <span className={styles.timelineSub}>{step.desc}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default RegistrationStatusPage;
