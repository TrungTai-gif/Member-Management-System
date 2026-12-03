import type {
  SponsorCustomer,
  SponsorDisplayRecord,
  SponsorFormValues,
  SponsorRecord,
} from "../../types/typesDonation";
import { formatDate } from "../date";
import { formatDateForInput } from "../formatCustomer";

// Chuyển dữ liệu API sang UI và giữ nguyên ngày lịch của bản ghi.
export const mapSponsorList = (
  records: SponsorRecord[],
  customers: SponsorCustomer[] = [],
): SponsorDisplayRecord[] =>
  records.map((record) => {
    const customer = customers.find(
      (customer) => customer.code === record.memberCode,
    );
    return {
      ...record,
      customerName: record.memberName || customer?.name,
      email: customer?.email,
      product: record.productName ?? undefined,
      unit: record.unitCalculation ?? undefined,
      date: record.sponsorDate
        ? formatDate(`${formatDateForInput(record.sponsorDate)}T00:00:00`)
        : undefined,
    };
  });

// Ghép mã thành viên từ profile với dữ liệu form để gửi API.
export const mapSponsorForm = (
  values: SponsorFormValues,
  memberCode: string,
  memberName: string,
): FormData => {
  const data = new FormData();
  const fields = {
    MemberCode: memberCode.trim(),
    MemberName: memberName.trim(),
    Quantity: String(Number(values.quantity)),
    UnitPrice: String(Number(values.unitPrice)),
    SponsorContent: values.sponsorContent.trim(),
    ProductName: values.product.trim(),
    UnitCalculation: values.unit.trim(),
    SponsorDate: new Date(values.sponsorDate).toISOString(),
  };
  Object.entries(fields).forEach(([key, value]) => data.append(key, value));
  values.attachments.forEach((file) => data.append("Files", file));
  return data;
};
