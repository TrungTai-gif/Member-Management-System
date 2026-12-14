import {
  fieldOptions,
  marketOptions,
  memberTypeOptions,
  targetCustomerOptions,
  sizeOptions,
  type Option,
} from "../constants/options";
import { WILDCARD } from "../types/api";
import type { SearchMemberDto } from "../services/apiMeeting";
import type { NotificationRecipientQuery } from "../services/apiNotificationRecipient";
import type {
  Attendee,
  AttendeeFilters,
  FilterKey,
} from "../types/typesMeeting";

type RecipientValue = string | string[] | null | undefined;
const memberTypeCodes: Record<string, string> = {
  Executive: "1",
  Enterprise: "2",
  IndividualPartner: "3",
  CustomerPartner: "4",
  Individual: "5",
};
const recipientCatalogs: Record<FilterKey, Option[]> = {
  memberType: memberTypeOptions,
  field: fieldOptions,
  market: marketOptions,
  targetCustomer: targetCustomerOptions,
  scale: sizeOptions,
};

const hasOwn = (target: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(target, key);

// Bộ lọc chỉ có khoảng trắng được coi như chưa chọn.
const isActiveFilter = (value: string | undefined): boolean =>
  Boolean(value?.trim());

export const splitRecipientValues = (value: RecipientValue): string[] => {
  const entries = (Array.isArray(value) ? value : [value]).filter(
    (entry): entry is string => typeof entry === "string",
  );
  const values = entries.reduce<string[]>(
    (result, entry) =>
      result.concat(entry.split(";").map((part) => part.trim())),
    [],
  );
  return Array.from(new Set(values.filter(Boolean)));
};

export const recipientFilterCode = (
  value: string,
  key: FilterKey,
  catalog?: Option[],
): string => {
  const normalized = value.trim();
  if (key === "memberType" && hasOwn(memberTypeCodes, normalized))
    return memberTypeCodes[normalized];
  const source = catalog ?? recipientCatalogs[key];
  return (
    source.find(
      (option) => option.value === normalized || option.label === normalized,
    )?.value ?? normalized
  );
};

export const mapRecipientLabels = (
  value: RecipientValue,
  key: FilterKey,
  catalog?: Option[], //  Hàm mapRecipientLabels nhận thêm tham số để tra tên trong danh mục API
): string => {
  const source = catalog ?? recipientCatalogs[key];
  const labels = splitRecipientValues(value).map((code) => {
    const canonical = recipientFilterCode(code, key, source);
    return source.find((option) => option.value === canonical)?.label ?? code;
  });
  return Array.from(new Set(labels)).join("; ");
};

export const mapNotificationRecipient = (
  member: SearchMemberDto,
  memberType = 0,
): Attendee => {
  const code = member.loginCode?.trim() ?? "";
  return {
    id: code,
    code,
    name: member.memberName?.trim() || code,
    email: member.email?.trim() ?? "",
    memberType: mapRecipientLabels(
      memberType ? String(memberType) : member.memberType,
      "memberType",
    ),
    field: mapRecipientLabels(member.field, "field"),
    market: mapRecipientLabels(member.market, "market"),
    targetCustomer: mapRecipientLabels(
      member.targetCustomers,
      "targetCustomer",
    ),
    scale: mapRecipientLabels(member.size, "scale"),
  };
};

export const mergeNotificationRecipients = (
  current: Attendee[],
  next: Attendee[],
): Attendee[] =>
  Array.from(
    new Map(
      [...current, ...next]
        .filter((recipient) => recipient.id)
        .map((recipient) => [recipient.id, recipient]),
    ).values(),
  );

export const getRecipientFilterOptions = (
  attendees: Attendee[],
  key: FilterKey,
  currentValue = "",
  catalog?: Option[],
): Option[] => {
  const source = catalog ?? recipientCatalogs[key];
  const options = new Map(source.map((option) => [option.value, option]));
  const values = attendees.reduce<string[]>(
    (result, attendee) => result.concat(splitRecipientValues(attendee[key])),
    [currentValue.trim()],
  );
  for (const value of values.filter(Boolean)) {
    const code = recipientFilterCode(value, key, source);
    if (!options.has(code)) options.set(code, { value: code, label: value });
  }
  return Array.from(options.values());
};

// catalogs: danh mục API dùng để đối chiếu mã với nhãn; thiếu thì dùng danh mục mặc định.
export const filterNotificationRecipients = (
  attendees: Attendee[],
  filters: AttendeeFilters,
  catalogs: Partial<Record<FilterKey, Option[]>> = {},
  search = "",
): Attendee[] => {
  const keyword = search.trim().toLowerCase();
  return attendees.filter((attendee) => {
    const matchesFilters = (Object.keys(filters) as FilterKey[]).every(
      (key) =>
        !isActiveFilter(filters[key]) ||
        splitRecipientValues(attendee[key]).some(
          (value) =>
            recipientFilterCode(value, key, catalogs[key]) ===
            recipientFilterCode(filters[key], key, catalogs[key]),
        ),
    );
    if (!matchesFilters) return false;
    if (!keyword) return true;
    return [attendee.code, attendee.name, attendee.email].some((value) =>
      value?.toLowerCase().includes(keyword),
    );
  });
};

export const notificationRecipientQuery = (
  filters: AttendeeFilters,
  search: string,
  pageNumber: number,
  pageSize: number,
): NotificationRecipientQuery | null => {
  let memberType =
    Number(recipientFilterCode(filters.memberType, "memberType")) || 0;
  const hasEnterpriseFilter = [
    filters.field,
    filters.market,
    filters.targetCustomer,
    filters.scale,
  ].some(isActiveFilter);
  // BE chỉ áp dụng bốn thuộc tính này cho khách hàng doanh nghiệp; các loại khác không có dữ liệu tương ứng.
  if (hasEnterpriseFilter) {
    if (memberType && memberType !== 2) return null;
    memberType = 2;
  }
  return {
    memberType,
    field: recipientFilterCode(filters.field, "field") || WILDCARD,
    market: recipientFilterCode(filters.market, "market") || WILDCARD,
    targetCustomer:
      recipientFilterCode(filters.targetCustomer, "targetCustomer") || WILDCARD,
    size: recipientFilterCode(filters.scale, "scale") || WILDCARD,
    searchText: search.trim() || WILDCARD,
    pageNumber,
    pageSize,
  };
};
