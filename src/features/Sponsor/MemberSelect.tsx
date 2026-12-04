import { useCallback, useEffect, useId, useRef, useState } from "react";
import { search, searchCount } from "../../services/apiSearch";
import type { SponsorSearchRecord as MemberOption } from "../../types/typesDonation";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import selectStyles from "../../components/Select/Select.module.css";
import LoadingState from "../../components/LoadingState/LoadingState";
import styles from "./MemberSelect.module.css";

export type { SponsorSearchRecord as MemberOption } from "../../types/typesDonation";

type Props = {
  memberType: number;
  value: string;
  selected?: MemberOption | null;
  onChange: (member: MemberOption | null) => void;
  label: string;
  placeholder: string;
  required?: boolean;
  readOnly?: boolean;
  className?: string;
};

type SearchSession = {
  controller: AbortController;
  memberType: number;
  searchText: string;
  page: number;
  total: number;
  loading: boolean;
  hasMore: boolean;
  failed: boolean;
};

const PAGE_SIZE = 20;
const labelOf = (member: MemberOption) => `${member.memberName} (${member.loginCode})`;

// Hai form dùng cùng lựa chọn theo trang; dữ liệu đã chọn do form giữ riêng.
const MemberSelect = ({ memberType, value, selected, onChange, label, placeholder, required, readOnly, className = "" }: Props) => {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<SearchSession | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [items, setItems] = useState<MemberOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchText = query?.trim() ?? "";
  const latestSearch = useRef(searchText);
  latestSearch.current = searchText;

  const loadPage = useCallback(async (session: SearchSession, pageNumber: number) => {
    if (sessionRef.current !== session || session.controller.signal.aborted || session.loading) return;
    session.loading = true;
    session.failed = false;
    setLoading(true);
    setError("");
    const params = { memberType: session.memberType, searchText: session.searchText, pageSize: PAGE_SIZE, signal: session.controller.signal };
    try {
      const [records, total] = await Promise.all([
        search({ ...params, pageNumber }),
        pageNumber === 1 ? searchCount({ ...params, pageNumber: 1 }) : Promise.resolve(session.total),
      ]);
      if (sessionRef.current !== session || session.controller.signal.aborted || latestSearch.current !== session.searchText) return;
      session.page = pageNumber;
      session.total = total;
      session.hasMore = records.length > 0 && pageNumber * PAGE_SIZE < total;
      setItems(previous => Array.from(new Map<string, MemberOption>(
        [...(pageNumber === 1 ? [] : previous), ...records].map(member => [member.loginCode, member]),
      ).values()));
    } catch (requestError) {
      if (sessionRef.current !== session || session.controller.signal.aborted || latestSearch.current !== session.searchText) return;
      session.failed = true;
      const message = getErrorMessage(requestError, "Không thể tải danh sách thành viên. Vui lòng thử lại!");
      setError(message);
      toast.error(message);
    } finally {
      session.loading = false;
      if (sessionRef.current === session && !session.controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || readOnly) return;
    const session: SearchSession = { controller: new AbortController(), memberType, searchText, page: 0, total: 0, loading: false, hasMore: true, failed: false };
    sessionRef.current = session;
    setItems([]);
    setError("");
    setLoading(true);
    setActiveIndex(-1);
    const timer = setTimeout(() => { void loadPage(session, 1); }, searchText ? 300 : 0);
    return () => {
      clearTimeout(timer);
      session.controller.abort();
      if (sessionRef.current === session) sessionRef.current = null;
    };
  }, [open, readOnly, memberType, searchText, loadPage]);

  useEffect(() => {
    if (readOnly) setOpen(false);
  }, [readOnly]);

  // Chọn xong vẫn giữ focus: lần gõ tiếp theo thay tên hiển thị bằng từ khóa mới.
  useEffect(() => {
    if ((!open || query === null) && document.activeElement === input.current) input.current?.select();
  }, [open, value, query]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [open]);

  const choose = (member: MemberOption) => {
    if (readOnly) return;
    onChange(member);
    setOpen(false);
    setQuery(null);
    input.current?.focus();
  };

  return (
    <div
      ref={root}
      className={`${selectStyles["select-field"]} ${className}`}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    >
      <label className={selectStyles["select-label"]} htmlFor={id}>
        {label}{required && <span className={selectStyles["select-required"]} aria-hidden="true"> *</span>}
      </label>
      <div className={`${selectStyles["select-control"]} ${styles.control}`}>
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          className={`${selectStyles["select-trigger"]} ${styles.input} ${open ? selectStyles["select-trigger-open"] : ""}`}
          value={open && query !== null ? query : selected?.loginCode === value ? labelOf(selected) : value}
          placeholder={open ? "Tìm theo tên hoặc mã khách hàng" : placeholder}
          readOnly={readOnly}
          aria-disabled={readOnly || undefined}
          aria-required={required || undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-options` : undefined}
          aria-activedescendant={open && activeIndex >= 0 && items[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          onFocus={() => { if (!readOnly && !open) { setQuery(null); setOpen(true); } }}
          onClick={() => {
            if (readOnly) return;
            if (!open) { setQuery(null); setOpen(true); }
            if (query === null || !open) input.current?.select();
          }}
          onChange={event => { setQuery(event.target.value); setOpen(true); }}
          onKeyDown={event => {
            if (readOnly) return;
            if (event.key === "Escape" && open) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            } else if (event.key === "Tab" && !error) {
              setOpen(false);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              const next = Math.max(0, Math.min(items.length - 1, activeIndex + (event.key === "ArrowDown" ? 1 : -1)));
              setActiveIndex(next);
              document.getElementById(`${id}-option-${next}`)?.scrollIntoView?.({ block: "nearest" });
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              if (items[activeIndex]) choose(items[activeIndex]);
            }
          }}
        />
        <span className={styles.arrow} aria-hidden="true">
          <span className={`${selectStyles["select-arrow"]} ${open ? selectStyles["select-arrow-open"] : ""}`} />
        </span>
        {open && !readOnly && (
          <div
            id={`${id}-options`}
            role="listbox"
            aria-label={label}
            aria-busy={loading}
            className={selectStyles["select-options"]}
            onScroll={event => {
              const list = event.currentTarget;
              const session = sessionRef.current;
              if (list.scrollHeight - list.scrollTop - list.clientHeight <= 80 && session?.page && session.hasMore && !session.failed) void loadPage(session, session.page + 1);
            }}
          >
            {items.map((member, index) => (
              <button
                id={`${id}-option-${index}`}
                key={member.loginCode}
                type="button"
                role="option"
                aria-selected={member.loginCode === value}
                tabIndex={-1}
                className={`${selectStyles["select-option"]} ${index === activeIndex || member.loginCode === value ? selectStyles["select-option-selected"] : ""}`}
                onMouseDown={event => event.preventDefault()}
                onClick={() => choose(member)}
              >
                {labelOf(member)}
              </button>
            ))}
            {loading && (
              <LoadingState
                variant="inline"
                size="sm"
                text="Đang tải thành viên..."
              />
            )}
            {!loading && error && (
              <div className={selectStyles["select-empty"]}>
                Không thể tải danh sách.
                <button type="button" className={styles.retry} onMouseDown={event => event.preventDefault()} onClick={() => { input.current?.focus(); const session = sessionRef.current; if (session) void loadPage(session, session.page + 1); }}>Thử lại</button>
              </div>
            )}
            {!loading && !error && items.length === 0 && <div className={selectStyles["select-empty"]}>Không tìm thấy thành viên</div>}
          </div>
        )}
      </div>
    </div>
  );
};

export default MemberSelect;
