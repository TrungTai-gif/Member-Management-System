import type {
  SponsorCustomer,
  SponsorSearchRecord,
} from "../types/typesDonation";
import { search } from "../services/apiSearch";

// Tải lựa chọn từ Search; chỉ lấy thêm trang khi số bản ghi vượt pageSize.
export const loadSponsorCustomers = async (
  signal: AbortSignal,
): Promise<SponsorCustomer[]> => {
  const pageSize = 1000;
  const customers: SponsorCustomer[] = [];
  const seenCodes = new Set<string>();
  let pageNumber = 1;
  while (true) {
    if (signal.aborted) return [];
    const response: unknown = await search({
      memberType: 0,
      pageNumber,
      pageSize,
      signal,
    });
    const records: SponsorSearchRecord[] = Array.isArray(response)
      ? response
      : [];
    const valid = records.filter(
      (record) =>
        typeof record?.loginCode === "string" && record.loginCode.trim() !== "",
    );
    let added = 0;
    valid.forEach((record) => {
      if (seenCodes.has(record.loginCode)) return;
      seenCodes.add(record.loginCode);
      added += 1;
      customers.push({
        code: record.loginCode,
        name: record.memberName,
        email: record.email,
      });
    });
    if (valid.length && !added)
      throw new Error("Không thể tải đầy đủ danh sách người tài trợ.");
    if (records.length < pageSize) return customers;
    pageNumber += 1;
  }
};
