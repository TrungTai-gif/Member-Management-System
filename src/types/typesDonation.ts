export type SponsorHistoryType =
  | "committee"
  | "partner"
  | "enterprise"
  | "individual";
  
export type SponsorHistoryRecord = {
  id: string;
  entityId: string;
  entityType: SponsorHistoryType;
  date: string;
  content: string;
  product: string;
  unit: string;
  quantity: number;
  amount: number;
  recipient: string;
  attachment?: string;
  attachmentUrl?: string;
  unitPrice?: number;
  programCode?: string;
  attachments?: File[];
};
