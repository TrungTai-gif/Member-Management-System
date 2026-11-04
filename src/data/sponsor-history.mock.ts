
import type {
  SponsorHistoryRecord,
  SponsorHistoryType,
} from "../types/typesDonation";

import { memberRecords } from "./committee.mock";
import { getPartners } from "./partners.mock";
import { getCustomersState } from "./customers.mock";

type SponsorEntity = {
  id: string;
  name: string;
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
        id: member.id,
        name: member.name,
        organisation: member.organisation,
      }));

    case "partner":
      return getPartners().map((partner) => ({
        id: partner.id,
        name: partner.name,
      }));

    case "enterprise": {
      const { enterprises } = getCustomersState();

      return enterprises.map((customer) => ({
        id: customer.id,
        name: customer.nameVi,
      }));
    }

    case "individual": {
      const { individuals } = getCustomersState();

      return individuals.map((customer) => ({
        id: customer.id,
        name: customer.fullName,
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


export const getSponsorHistory = (
  type: SponsorHistoryType,
  id?: string,
): SponsorHistoryRecord[] => {
  if (!id) return [];

  const entity = getEntities(type).find((item) => item.id === id);

  if (!entity) return [];

  // Giu nguyen du lieu mau da co cua ban chap hanh.
  if (type === "committee" && committeeTemplates[id]) {
    return createHistory(type, entity, committeeTemplates[id]);
  }

  // Cac doi tuong khac dung chung mau lich su tai tro.
  return createGeneratedHistory(type, entity);
};
