import { useCallback, useEffect, useState } from "react";
import type { StatusType } from "../components/Status/Status";
import { getCommittee } from "../services/apiCommittee";
import { getEnterpriseCustomer } from "../services/apiEnterpriseCustomer";
import { isAbortError, isNotFoundError } from "../services/apiHelper";
import { toast } from "../utils/toast";
import { getIndividualCustomer } from "../services/apiIndividualCustomer";
import { getListPartner, getPartnerByCode } from "../services/apiPartner";
import { getPaymentMobile, getPaymentStatus } from "../services/apiPayment";
import type {
  PaymentDetail,
  PaymentYearStatus,
} from "../types/typesMembershipFee";
import type { Partner } from "../types/typesPartner";

export type FeeHistoryVariant =
  | "committee"
  | "enterprise"
  | "individual"
  | "partner";

export type FeeStatus = { label: string; type: StatusType };

export type FeeRecord = {
  id: string;
  year: string;
  paidDate: string | null;
  amount: number | null;
  content: string | null;
  recipient: string | null;
  status: FeeStatus;
  note: string | null;
  attachmentUrl?: string;
  attachments?: File[];
};

export type MemberSummary = {
  name: string;
  email: string;
  activityStatus: { label: string; type: "success" | "error" };
};

export type MemberRequest = {
  id?: string;
  status: "loading" | "ready" | "notFound" | "error";
  member?: MemberSummary;
};

const DEFAULT_RECIPIENT = "Hội tin học Tp.HCM";

/* Định dạng chuỗi ngày ISO (YYYY-MM-DD...) sang DD/MM/YYYY. */
const formatPaidDate = (value?: string | null): string | null => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  return `${match[3]}/${match[2]}/${match[1]}`;
};

const buildActivityStatus = (
  isActive: boolean,
): MemberSummary["activityStatus"] => ({
  label: isActive ? "Đang hoạt động" : "Ngưng hoạt động",
  type: isActive ? "success" : "error",
});

/* Tra cứu thông tin tóm tắt hội viên/khách hàng/đối tác theo loại trang. */
export const fetchMemberSummary = async (
  id: string,
  variant: FeeHistoryVariant,
  signal: AbortSignal,
): Promise<(MemberSummary & { loginCode: string }) | undefined> => {
  try {
    if (variant === "committee") {
      const res = await getCommittee(id, signal);
      if (!res || !res.loginCode) return undefined;
      return {
        loginCode: res.loginCode,
        name: res.fullName || id,
        email: res.email || "",
        activityStatus: buildActivityStatus(res.activityStatus === "active"),
      };
    }

    if (variant === "enterprise") {
      const res = await getEnterpriseCustomer(id, signal);
      if (!res || !res.loginCode) return undefined;
      return {
        loginCode: res.loginCode,
        name: res.nameVi || id,
        email: res.email || "",
        activityStatus: buildActivityStatus(res.isActive !== false),
      };
    }

    if (variant === "individual") {
      const res = await getIndividualCustomer(id, signal);
      if (!res || !res.loginCode) return undefined;
      return {
        loginCode: res.loginCode,
        name: res.fullName || id,
        email: res.email || "",
        activityStatus: buildActivityStatus(res.isActive !== false),
      };
    }

    let matched: Partner | undefined;
    try {
      matched = await getPartnerByCode(id, signal);
    } catch (error) {
      if (isAbortError(error) || !isNotFoundError(error)) {
        throw error;
      }
      // Dự phòng trường hợp tìm theo mã thẻ nếu GET /api/Partner/{code} trả 404
      const partners = await getListPartner({
        searchText: id,
        pageSize: 50,
        signal,
      });
      matched = partners.find(
        (partner) =>
          partner.loginCode?.toLowerCase() === id.toLowerCase() ||
          partner.cardCode?.toLowerCase() === id.toLowerCase(),
      );
    }

    if (!matched || !matched.loginCode) return undefined;

    return {
      loginCode: matched.loginCode,
      name: matched.name || id,
      email: matched.email || matched.leaderEmail || "",
      activityStatus: buildActivityStatus(matched.isActive),
    };
  } catch (error) {
    if (isNotFoundError(error)) return undefined;
    throw error;
  }
};

/* Kết hợp bảng trạng thái đóng phí theo năm và chi tiết thanh toán từng năm. */
const buildFeeRecords = (
  statuses: PaymentYearStatus[],
  detailsByYear: Map<number, PaymentDetail[]>,
): FeeRecord[] => {
  const records: FeeRecord[] = [];
  const seenYears = new Set<number>();

  statuses.forEach((statusItem) => {
    const year = Number(statusItem.year);
    if (!year || Number.isNaN(year) || seenYears.has(year)) return;
    seenYears.add(year);

    const statusAmount = Number(statusItem.amountOfMoney) || null;

    if (statusItem.isPaid) {
      const details = detailsByYear.get(year) ?? [];
      if (details.length > 0) {
        details.forEach((detail, index) => {
          const noteText = detail.paymentNote?.trim();
          const billText = detail.billNumber?.trim();
          records.push({
            id: `fee-paid-${year}-${index}`,
            year: String(year),
            paidDate: formatPaidDate(detail.paymentDate),
            amount: Number(detail.paymentAmount) || statusAmount,
            content: noteText || `Nộp hội phí năm ${year}`,
            recipient: detail.receivedBy?.trim() || DEFAULT_RECIPIENT,
            status: { label: "Hoàn thành", type: "success" },
            note: billText || null,
          });
        });
        return;
      }

      records.push({
        id: `fee-paid-${year}`,
        year: String(year),
        paidDate: null,
        amount: statusAmount,
        content: `Nộp hội phí năm ${year}`,
        recipient: DEFAULT_RECIPIENT,
        status: { label: "Hoàn thành", type: "success" },
        note: null,
      });
      return;
    }

    records.push({
      id: `fee-unpaid-${year}`,
      year: String(year),
      paidDate: null,
      amount: statusAmount,
      content: `Chưa hoàn thành hội phí năm ${year}`,
      recipient: DEFAULT_RECIPIENT,
      status: { label: "Chưa hoàn thành", type: "warning" },
      note: null,
    });
  });

  return records.sort((a, b) => Number(b.year) - Number(a.year));
};

/* Tải thông tin hội viên và lịch sử đóng hội phí theo từng năm từ API. */
export const useFeeHistory = (
  id: string | undefined,
  variant: FeeHistoryVariant,
) => {
  const [memberRequest, setMemberRequest] = useState<MemberRequest>({
    status: "loading",
  });
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setRetryCount((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (!id) {
      setFeeRecords([]);
      setMemberRequest({ id, status: "notFound" });
      return () => {
        active = false;
        controller.abort();
      };
    }

    setFeeRecords([]);
    setMemberRequest({ id, status: "loading" });

    const loadData = async () => {
      try {
        const member = await fetchMemberSummary(
          id,
          variant,
          controller.signal,
        );
        if (!active || controller.signal.aborted) return;

        if (!member) {
          setFeeRecords([]);
          setMemberRequest({ id, status: "notFound" });
          return;
        }

        // API hội phí nhận mã đăng nhập, kể cả khi trang được mở bằng mã thẻ.
        const { loginCode, ...memberSummary } = member;
        const statuses = await getPaymentStatus(loginCode, controller.signal);
        if (!active || controller.signal.aborted) return;

        if (statuses != null && !Array.isArray(statuses)) {
          throw new Error("Dữ liệu trạng thái hội phí không hợp lệ.");
        }
        const safeStatuses = statuses ?? [];
        const paidYears = Array.from(
          new Set(
            safeStatuses
              .filter((item) => item.isPaid && Number(item.year) > 0)
              .map((item) => Number(item.year)),
          ),
        );

        const detailsEntries = await Promise.all(
          paidYears.map(async (year): Promise<[number, PaymentDetail[]]> => {
            try {
              const details = await getPaymentMobile(
                loginCode,
                year,
                controller.signal,
              );
              return [year, details];
            } catch (error) {
              if (isNotFoundError(error)) return [year, []];
              throw error;
            }
          }),
        );

        if (!active || controller.signal.aborted) return;

        const detailsByYear = new Map<number, PaymentDetail[]>(detailsEntries);
        setFeeRecords(buildFeeRecords(safeStatuses, detailsByYear));
        setMemberRequest({
          id,
          status: "ready",
          member: memberSummary,
        });
      } catch (error) {
        if (!active || controller.signal.aborted || isAbortError(error)) {
          return;
        }
        const isNetworkError =
          error instanceof TypeError ||
          (error instanceof Error &&
            /failed to fetch|networkerror|load failed/i.test(error.message));
        const message =
          !isNetworkError && error instanceof Error && error.message.trim()
            ? error.message
            : "Không thể tải lịch sử đóng hội phí. Vui lòng thử lại.";
        setFeeRecords([]);
        setMemberRequest({ id, status: "error" });
        toast.error(message);
      }
    };

    void loadData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, variant, retryCount]);

  return { memberRequest, feeRecords, retry };
};
