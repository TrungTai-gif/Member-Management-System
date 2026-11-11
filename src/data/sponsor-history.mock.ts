import type {
  SponsorHistoryRecord,
  SponsorHistoryType,
} from "../types/typesDonation";

import { memberRecords } from "./committee.mock";
import { getPartners } from "./partners.mock";
import { getCustomersState } from "./customers.mock";
import createId from "../utils/createId";

type SponsorEntity = {
  id: string;
  name: string;
  code?: string;
  email?: string;
  organisation?: string;
};

type SponsorTemplate = {
  date: string;
  content: string;
  product: string;
  unit: string;
  quantity: number;
  amount: number;
  recipient: string;
  attachment: string;
};

const sponsorTemplates: SponsorTemplate[] = [
  {
    date: "2021-10-12",
    content: "Ủng hộ ABC...",
    product: "Hiện kim",
    unit: "VNĐ",
    quantity: 1,
    amount: 12500000,
    recipient: "Người dùng 1",
    attachment: "Xem file đính kèm",
  },
  {
    date: "2022-01-14",
    content: "Ủng hộ ABC...",
    product: "Khẩu trang",
    unit: "Hộp",
    quantity: 136,
    amount: 10000000,
    recipient: "Người dùng 2",
    attachment: "Xem file đính kèm",
  },
  {
    date: "2022-06-15",
    content: "Ủng hộ ABC...",
    product: "Hiện kim",
    unit: "VNĐ",
    quantity: 1,
    amount: 50000000,
    recipient: "Người dùng 1",
    attachment: "Xem file đính kèm",
  },
  {
    date: "2023-10-10",
    content: "Ủng hộ ABC...",
    product: "Gạo",
    unit: "Kg",
    quantity: 150,
    amount: 30000000,
    recipient: "Người dùng 2",
    attachment: "Xem file đính kèm",
  },
  {
    date: "2024-02-05",
    content: "Ủng hộ ABC...",
    product: "Hiện kim",
    unit: "VNĐ",
    quantity: 1,
    amount: 15500000,
    recipient: "Người dùng 1",
    attachment: "Xem file đính kèm",
  },
  {
    date: "2025-08-18",
    content: "Ủng hộ ABC...",
    product: "Hiện kim",
    unit: "VNĐ",
    quantity: 1,
    amount: 30000000,
    recipient: "Người dùng 2",
    attachment: "Xem file đính kèm",
  },
];

const committeeTemplates: Record<string, SponsorTemplate[]> = {
  "1": sponsorTemplates,
  "2": [
    {
      date: "2021-09-05",
      content: "Ủng hộ ABC Corporation",
      product: "Bút",
      unit: "Cây",
      quantity: 500,
      amount: 12500000,
      recipient: "Người dùng 3",
      attachment: "Xem file đính kèm",
    },
    {
      date: "2021-09-20",
      content: "Ủng hộ XYZ Company",
      product: "Sách",
      unit: "Bộ",
      quantity: 80,
      amount: 24000000,
      recipient: "Người dùng 4",
      attachment: "Xem file đính kèm",
    },
  ],
};

const getEntities = (type: SponsorHistoryType): SponsorEntity[] => {
  switch (type) {
    case "committee":
      return memberRecords.map((member) => ({
        id: member.loginCode,
        name: member.name,
        code: member.loginCode,
        email: member.email,
        organisation: member.organisation,
      }));

    case "partner":
      return getPartners().map((partner) => ({
        id: partner.loginCode,
        name: partner.name,
        code: partner.loginCode,
      }));

    case "enterprise": {
      const { enterprises } = getCustomersState();

      return enterprises.map((customer) => ({
        id: customer.loginCode,
        name: customer.nameVi,
        code: customer.loginCode,
        email: customer.email,
      }));
    }

    case "individual": {
      const { individuals } = getCustomersState();

      return individuals.map((customer) => ({
        id: customer.loginCode,
        name: customer.fullName,
        code: customer.loginCode,
        email: customer.email,
      }));
    }

    default:
      return [];
  }
};

const createHistory = (
  type: SponsorHistoryType,
  entity: SponsorEntity,
  templates: SponsorTemplate[],
): SponsorHistoryRecord[] => {
  return templates.map((record, index) => ({
    id: `${type}-${entity.id}-sponsor-${index + 1}`,
    entityId: entity.id,
    entityType: type,
    date: record.date,
    content: record.content,
    product: record.product,
    unit: record.unit,
    quantity: record.quantity,
    amount: record.amount,
    recipient: record.recipient,
    attachment: record.attachment,
  }));
};

const createGeneratedHistory = (
  type: SponsorHistoryType,
  entity: SponsorEntity,
): SponsorHistoryRecord[] => {
  return createHistory(type, entity, sponsorTemplates);
};

const getSeedSponsorHistory = (
  type: SponsorHistoryType,
  id?: string,
): SponsorHistoryRecord[] => {
  if (!id) return [];

  const entity = getEntities(type).find((item) => item.id === id || item.code === id) || {
    id,
    name: `Khách hàng ${id}`,
    code: id,
  };

  // Giu nguyen du lieu mau da co cua ban chap hanh.
  if (type === "committee" && committeeTemplates[id]) {
    return createHistory(type, entity, committeeTemplates[id]);
  }

  // Cac doi tuong khac dung chung mau lich su tai tro.
  return createGeneratedHistory(type, entity);
};

export type SponsorCustomer = SponsorEntity & { type: SponsorHistoryType };
export type SponsorListRecord = SponsorHistoryRecord & { customerName: string };
export type SponsorInput = Omit<SponsorHistoryRecord, "id" | "amount" | "unitPrice" | "programCode" | "recipient"> & {
  unitPrice: number;
  programCode: string;
  recipient?: string;
};

// Thành tiền VNĐ được làm tròn đến đồng để tránh sai số số thực.
export const calculateSponsorAmount = (unitPrice: number, quantity: number): number =>
  Math.round(unitPrice * quantity);

type SponsorChanges = {
  added: SponsorHistoryRecord[];
  removedIds: ReadonlySet<string>;
};

const sponsorTypes: SponsorHistoryType[] = ["committee", "enterprise", "individual", "partner"];
let changes: SponsorChanges = { added: [], removedIds: new Set() };
const listeners = new Set<() => void>();

export const getSponsorSnapshot = (): SponsorChanges => changes;

export const subscribeSponsors = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const publishSponsorChanges = (next: SponsorChanges): void => {
  changes = next;
  listeners.forEach((listener) => listener());
};

export const getSponsorCustomers = (): SponsorCustomer[] => sponsorTypes.flatMap((type) =>
  getEntities(type).map((entity) => ({ ...entity, type })),
);

export const getSponsorHistory = (
  type: SponsorHistoryType,
  id?: string,
  snapshot: SponsorChanges = changes,
): SponsorHistoryRecord[] => {
  if (!id) return [];
  return [
    ...snapshot.added.filter((record) => record.entityType === type && record.entityId === id),
    ...getSeedSponsorHistory(type, id),
  ].filter((record) => !snapshot.removedIds.has(record.id));
};

export const getSponsorList = (snapshot: SponsorChanges = changes): SponsorListRecord[] => {
  const histories = getSponsorCustomers().map((customer) =>
    getSeedSponsorHistory(customer.type, customer.id)
      .filter((record) => !snapshot.removedIds.has(record.id))
      .map((record) => ({ ...record, customerName: customer.name })),
  );
  const added = snapshot.added.flatMap((record) => {
    const customer = getEntities(record.entityType).find((entity) => entity.id === record.entityId);
    return customer && !snapshot.removedIds.has(record.id) ? [{ ...record, customerName: customer.name }] : [];
  });
  return [
    ...added,
    ...Array.from({ length: Math.max(0, ...histories.map((history) => history.length)) }, (_, index) =>
      histories.flatMap((history) => history[index] ? [history[index]] : []),
    ).flat(),
  ];
};

export const addSponsorRecord = (input: SponsorInput): void => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? new Date(`${input.date}T00:00:00Z`) : new Date(NaN);
  const amount = calculateSponsorAmount(input.unitPrice, input.quantity);
  if (
    !getSponsorCustomers().some((customer) => customer.type === input.entityType && customer.id === input.entityId) ||
    !Number.isFinite(date.getTime()) || Number(input.date.slice(0, 4)) < 1 || date.toISOString().slice(0, 10) !== input.date ||
    !input.product.trim() || !input.unit.trim() || !input.programCode.trim() ||
    !Number.isFinite(input.unitPrice) || input.unitPrice <= 0 ||
    !Number.isFinite(input.quantity) || input.quantity <= 0 ||
    !Number.isSafeInteger(amount) || amount <= 0
  ) throw new Error("Thông tin tài trợ không hợp lệ. Vui lòng kiểm tra lại.");

  const record: SponsorHistoryRecord = {
    ...input,
    id: `sponsor-${createId()}`,
    amount,
    programCode: input.programCode.trim(),
    product: input.product.trim(),
    unit: input.unit.trim(),
    recipient: input.recipient?.trim() ?? "",
    content: input.content.trim(),
    attachments: [...(input.attachments ?? [])],
    attachment: input.attachments?.length ? input.attachments.map((file) => file.name).join(", ") : undefined,
  };
  publishSponsorChanges({ ...changes, added: [record, ...changes.added] });
};

export const removeSponsor = (id: string): void => {
  if (!getSponsorList().some((record) => record.id === id)) return;
  publishSponsorChanges({
    added: changes.added.filter((record) => record.id !== id),
    removedIds: new Set([...Array.from(changes.removedIds), id]),
  });
};
