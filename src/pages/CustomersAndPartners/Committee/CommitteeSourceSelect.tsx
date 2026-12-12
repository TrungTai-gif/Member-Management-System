import { useCallback, useEffect, useId, useRef, useState } from "react";
import LoadingState from "../../../components/LoadingState/LoadingState";
import selectStyles from "../../../components/Select/Select.module.css";
import memberSelectStyles from "../../../features/Sponsor/MemberSelect.module.css";
import { lookupCommitteeSource } from "../../../services/apiCommittee";
import type { ExecutiveSourceLookupItem } from "../../../services/generated";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";

type CommitteeSourceSelectProps = {
  selected: ExecutiveSourceLookupItem | null;
  onChange: (item: ExecutiveSourceLookupItem) => void;
  label?: string;
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
};

const formatOptionLabel = (item: ExecutiveSourceLookupItem) => {
  const displayName = item.fullName || item.organisationName || "";
  return item.sourceLoginCode
    ? `${displayName} (${item.sourceLoginCode})`
    : displayName;
};

/** Combobox chọn hội viên gốc theo đúng cơ chế tìm kiếm & chọn từ danh sách như MemberSelect (Tạo hội phí). */
const CommitteeSourceSelect = ({
  selected,
  onChange,
  label = "Chọn từ hội viên",
  placeholder = "Chọn hội viên",
  readOnly = false,
  className = "",
}: CommitteeSourceSelectProps) => {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [items, setItems] = useState<ExecutiveSourceLookupItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchText = query?.trim() ?? "";

  const loadOptions = useCallback(async (keyword: string) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError("");

    try {
      const records = await lookupCommitteeSource(keyword, controller.signal);
      if (!controller.signal.aborted) {
        setItems(Array.isArray(records) ? records : []);
      }
    } catch (requestError) {
      if (controller.signal.aborted) return;
      const message = getErrorMessage(
        requestError,
        "Không thể tải danh sách hội viên. Vui lòng thử lại!",
      );
      setError(message);
      setItems([]);
      toast.error(message);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!open || readOnly) return;
    setActiveIndex(-1);
    const timer = window.setTimeout(
      () => {
        void loadOptions(searchText);
      },
      searchText ? 300 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controllerRef.current?.abort();
    };
  }, [open, readOnly, searchText, loadOptions]);

  useEffect(() => {
    if (readOnly) setOpen(false);
  }, [readOnly]);

  useEffect(() => {
    if ((!open || query === null) && document.activeElement === input.current) {
      input.current?.select();
    }
  }, [open, selected, query]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [open]);

  const choose = (item: ExecutiveSourceLookupItem) => {
    if (readOnly) return;
    onChange(item);
    setOpen(false);
    setQuery(null);
    input.current?.focus();
  };

  const selectedCode = selected?.sourceLoginCode ?? "";
  const closedText = selected ? formatOptionLabel(selected) : "";

  return (
    <div
      ref={root}
      className={`${selectStyles["select-field"]} ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <label className={selectStyles["select-label"]} htmlFor={id}>
        {label}
      </label>
      <div
        className={`${selectStyles["select-control"]} ${memberSelectStyles.control}`}
      >
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          className={`${selectStyles["select-trigger"]} ${memberSelectStyles.input} ${
            open ? selectStyles["select-trigger-open"] : ""
          }`}
          value={open && query !== null ? query : closedText}
          placeholder={open ? "Tìm theo tên hoặc mã khách hàng" : placeholder}
          readOnly={readOnly}
          aria-disabled={readOnly || undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-options` : undefined}
          aria-activedescendant={
            open && activeIndex >= 0 && items[activeIndex]
              ? `${id}-option-${activeIndex}`
              : undefined
          }
          onFocus={() => {
            if (!readOnly && !open) {
              setQuery(null);
              setOpen(true);
            }
          }}
          onClick={() => {
            if (readOnly) return;
            if (!open) {
              setQuery(null);
              setOpen(true);
            }
            if (query === null || !open) {
              input.current?.select();
            }
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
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
              const next = Math.max(
                0,
                Math.min(
                  items.length - 1,
                  activeIndex + (event.key === "ArrowDown" ? 1 : -1),
                ),
              );
              setActiveIndex(next);
              document
                .getElementById(`${id}-option-${next}`)
                ?.scrollIntoView?.({ block: "nearest" });
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              if (items[activeIndex]) {
                choose(items[activeIndex]);
              }
            }
          }}
        />
        <span className={memberSelectStyles.arrow} aria-hidden="true">
          <span
            className={`${selectStyles["select-arrow"]} ${
              open ? selectStyles["select-arrow-open"] : ""
            }`}
          />
        </span>
        {open && !readOnly && (
          <div
            id={`${id}-options`}
            role="listbox"
            aria-label={label}
            aria-busy={loading}
            className={selectStyles["select-options"]}
          >
            {items.map((item, index) => {
              const isSelected = Boolean(
                selectedCode && item.sourceLoginCode === selectedCode,
              );
              return (
                <button
                  id={`${id}-option-${index}`}
                  key={`${item.sourceMemberType}-${item.sourceLoginCode}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  className={`${selectStyles["select-option"]} ${
                    index === activeIndex || isSelected
                      ? selectStyles["select-option-selected"]
                      : ""
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(item)}
                >
                  {formatOptionLabel(item)}
                </button>
              );
            })}
            {loading && (
              <LoadingState
                variant="inline"
                size="sm"
                text="Đang tải hội viên..."
              />
            )}
            {!loading && error && (
              <div className={selectStyles["select-empty"]}>
                Không thể tải danh sách.
                <button
                  type="button"
                  className={memberSelectStyles.retry}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    input.current?.focus();
                    void loadOptions(searchText);
                  }}
                >
                  Thử lại
                </button>
              </div>
            )}
            {!loading && !error && items.length === 0 && (
              <div className={selectStyles["select-empty"]}>
                Không tìm thấy hội viên
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CommitteeSourceSelect;

