import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./RecipientPicker.module.css";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../../components/Search/Search";
import AttendeeTable from "../../Calendar/AttendeeTable/AttendeeTable";
import EmailList from "../../Calendar/MeetingForm/EmailList";
import CompactRecipients from "./CompactRecipients";
import { emptyFilters } from "../../../constants/meeting";
import { recipientFilterFields } from "../../../constants/notification";
import { isValidNotificationEmail } from "../../../utils/validate/validateNotification";
import Pagination from "../../../components/Pagination/Pagination";
import useTableParams from "../../../hooks/useTableParams";
import { useCategoryOptions } from "../../../hooks/useCategoryOptions";
import { useSelectAllAcrossPages } from "../../../hooks/useSelectAllAcrossPages";
import { toast } from "../../../utils/toast";
import {
  getNotificationRecipientPage,
  getNotificationRecipientCount,
} from "../../../services/apiNotificationRecipient";
import { getErrorMessage } from "../../../utils/errorMessage";
import {
  notificationRecipientQuery,
  recipientFilterCode,
  filterNotificationRecipients,
  getRecipientFilterOptions,
  mapRecipientLabels,
} from "../../../utils/notificationRecipients";
import type {
  Attendee,
  ExtraEmail,
  FilterKey,
} from "../../../types/typesMeeting";

const RECIPIENT_PAGE_SIZE = 10;

type RecipientPickerProps = {
  attendees: Attendee[];
  serverPagination?: boolean; // phân trang bằng dữ liệu từ BE.
  onRecipientsLoaded?: (items: Attendee[]) => void;
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  extraEmails: ExtraEmail[];
  onExtraEmailsChange: (emails: ExtraEmail[]) => void;
  error?: string;
  extraError?: string;
  compact?: boolean;
};

// Component chọn người nhận thông báo gồm các bộ lọc và danh sách người nhận.
const RecipientPicker: React.FC<RecipientPickerProps> = ({
  attendees,
  serverPagination = false,
  onRecipientsLoaded,
  selectedIds,
  onSelectedChange,
  extraEmails,
  onExtraEmailsChange,
  error,
  extraError,
  compact = false,
}) => {
  const {
    filters,
    setFilter,
    setMultipleFilters,
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
  } = useTableParams({
    defaultFilters: emptyFilters,
  });

  const { fields, markets, targetCustomers } = useCategoryOptions({
    fields: true,
    markets: true,
    targetCustomers: true,
  });

  const categoryCatalogs = useMemo<Partial<Record<FilterKey, FilterOption[]>>>(
    () => ({
      field: fields,
      market: markets,
      targetCustomer: targetCustomers,
    }),
    [fields, markets, targetCustomers],
  );

  const shown = useMemo(
    () =>
      filterNotificationRecipients(attendees, filters, categoryCatalogs, search),
    [attendees, filters, categoryCatalogs, search],
  );
  // Dùng cùng điều kiện cho API danh sách và API đếm tổng.
  const query = useMemo(
    () => notificationRecipientQuery(filters, search, page, RECIPIENT_PAGE_SIZE),
    [filters, search, page],
  );
  const queryKey = JSON.stringify(query);
  const criteriaKey = JSON.stringify(
    query ? { ...query, pageNumber: 1 } : null,
  );
  const countCache = useRef(new Map<string, number>());
  const [result, setResult] = useState<{
    key: string;
    items: Attendee[];
    total: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!serverPagination) return;
    if (!query) {
      setResult({ key: queryKey, items: [], total: 0 });
      setLoadError("");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    const load = async () => {
      try {
        const cachedCount = countCache.current.get(criteriaKey);
        const [items, total] = await Promise.all([
          getNotificationRecipientPage(query, controller.signal),
          cachedCount === undefined
            ? getNotificationRecipientCount(query, controller.signal)
            : Promise.resolve(cachedCount),
        ]);
        if (controller.signal.aborted) return;
        countCache.current.set(criteriaKey, total);
        const lastPage = Math.max(1, Math.ceil(total / RECIPIENT_PAGE_SIZE));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setResult({ key: queryKey, items, total });
        onRecipientsLoaded?.(items);
      } catch (reason) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(
            reason,
            "Không thể tải danh sách người nhận. Vui lòng thử lại!",
          );
          setResult(null);
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [
    serverPagination,
    query,
    queryKey,
    criteriaKey,
    page,
    setPage,
    onRecipientsLoaded,
  ]);

  const remoteMode = serverPagination;
  const pending =
    remoteMode && (loading || (!loadError && result?.key !== queryKey));
  const totalRecipients = remoteMode
    ? (countCache.current.get(criteriaKey) ??
      (result?.key === queryKey ? result.total : 0))
    : shown.length;
  const currentPage = remoteMode
    ? page
    : Math.min(
        page,
        Math.max(1, Math.ceil(shown.length / RECIPIENT_PAGE_SIZE)),
      );
  const startIndex = (currentPage - 1) * RECIPIENT_PAGE_SIZE;
  // Đổi điều kiện của pageRecipients sang !loadError && result ? result.items : [] để giữ dữ liệu cũ trong lúc chuyển trang
  const pageRecipients = useMemo(
    () =>
      remoteMode
        ? !loadError && result
          ? result.items
          : []
        : shown.slice(startIndex, startIndex + RECIPIENT_PAGE_SIZE),
    [remoteMode, loadError, result, shown, startIndex],
  );

  // đổi sang tên cho 3 cột field, market, targetCustomer bằng fields, markets, targetCustomers lấy từ useCategoryOptions, rồi truyền attendees={displayedRecipients} vào <CompactRecipients> và <AttendeeTable>.
  const displayedRecipients = useMemo(
    () =>
      pageRecipients.map((recipient) => ({
        ...recipient,
        field: mapRecipientLabels(recipient.field, "field", fields),
        market: mapRecipientLabels(recipient.market, "market", markets),
        targetCustomer: mapRecipientLabels(
          recipient.targetCustomer,
          "targetCustomer",
          targetCustomers,
        ),
      })),
    [pageRecipients, fields, markets, targetCustomers],
  );

  const handleFilter = (key: FilterKey, value: string) => setFilter(key, value);

  // Enter ở ô tìm kiếm: áp dụng từ khóa ngay, không nhảy ô / không gửi form
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    flushSearch();
  };

  const toggle = (id: string) =>
    onSelectedChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );

  const handleSelectAllError = useCallback((reason: unknown) => {
    toast.error(
      getErrorMessage(
        reason,
        "Không thể tải toàn bộ danh sách người nhận. Vui lòng thử lại!",
      ),
    );
  }, []);

  const {
    allChecked: allRecipientsChecked,
    someChecked: someRecipientsChecked,
    selectingAll: selectingAllRecipients,
    toggleAllPages,
  } = useSelectAllAcrossPages({
    query,
    totalCount: totalRecipients,
    pageItems: pageRecipients,
    selectedIds,
    onSelectedChange,
    fetchPage: getNotificationRecipientPage,
    serverPagination: remoteMode,
    localItems: shown,
    onItemsLoaded: onRecipientsLoaded,
    onError: handleSelectAllError,
  });

  const filterEntries = recipientFilterFields.map(({ key, label }) => {
    const catalog = categoryCatalogs[key];
    const options: FilterOption[] = [
      { label: "Tất cả", value: "" },
      ...getRecipientFilterOptions(attendees, key, filters[key], catalog),
    ];
    const value = recipientFilterCode(filters[key] || "", key, catalog);
    return { key, label, options, value };
  });

  const activeFilters: ActiveFilterChip[] = filterEntries.reduce<
    ActiveFilterChip[]
  >((acc, { key, label, options, value }) => {
    if (value) {
      const valueLabel =
        options.find((opt) => opt.value === value)?.label || value;
      acc.push({
        key,
        label,
        valueLabel,
        onRemove: () => handleFilter(key, ""),
      });
    }
    return acc;
  }, []);

  return (
    <div className={styles.picker}>
      <ResponsiveToolbar
        tabletLayout="grid-5"
        className={styles.toolbar}
        activeFilters={activeFilters}
        onClearFilters={() => setMultipleFilters(emptyFilters)}
        filters={
          <>
            {filterEntries.map(({ key, label, options, value }) => (
              <Filter
                key={key}
                label={label}
                options={options}
                value={value}
                onChange={(val) => handleFilter(key, val)}
              />
            ))}
          </>
        }
        search={
          <Search
            value={searchInput}
            onChange={setSearchInput}
            onKeyDown={handleSearchKeyDown}
          />
        }
      />

      {compact ? (
        <CompactRecipients
          attendees={displayedRecipients}
          loading={pending}
          startIndex={startIndex}
          selectedIds={selectedIds}
          allSelected={allRecipientsChecked}
          someSelected={someRecipientsChecked}
          selectAllDisabled={selectingAllRecipients || !totalRecipients}
          onToggle={toggle}
          onToggleAll={(checked) => {
            void toggleAllPages(checked);
          }}
          emails={extraEmails}
          onEmailsChange={onExtraEmailsChange}
          emailError={extraError}
        />
      ) : (
        <AttendeeTable
          mode="select"
          attendees={displayedRecipients}
          loading={pending}
          startIndex={startIndex}
          selectedIds={selectedIds}
          allSelected={allRecipientsChecked}
          someSelected={someRecipientsChecked}
          selectAllDisabled={selectingAllRecipients || !totalRecipients}
          onToggle={toggle}
          onToggleAll={(checked) => {
            void toggleAllPages(checked);
          }}
          extra={
            <EmailList
              emails={extraEmails}
              error={extraError}
              isValid={isValidNotificationEmail}
              onChange={onExtraEmailsChange}
            />
          }
        />
      )}

      <Pagination
        total={totalRecipients}
        currentPage={currentPage}
        pageSize={RECIPIENT_PAGE_SIZE}
        onChange={setPage}
      />

      {(error || extraError) && (
        <span className={styles.error} role="alert">
          {error || extraError}
        </span>
      )}
    </div>
  );
};

export default RecipientPicker;
