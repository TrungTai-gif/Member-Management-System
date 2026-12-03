import { useEffect, useMemo, useState } from "react";
import {
  CategoryItem,
  FieldItem,
  getCertificates,
  getFields,
  getIndustries,
  getMarkets,
  getTargetCustomers,
} from "../services/apiCategory";
import {
  CategoryCacheKey,
  fetchCategoryWithCache,
  getCachedCategoryData,
  isCategoryCacheFresh,
  shouldSwrRevalidate,
} from "../services/categoryCache";
import { getClubs } from "../services/apiClub";
import { getListEnterprise } from "../services/apiEnterpriseCustomer";
import type { ClubDto } from "../types/typesClub";
import type { EnterpriseFormValues } from "../types/typesCustomer";

export type SelectOption = {
  label: string;
  value: string;
};

export type FieldOption = SelectOption & {
  industryCode?: string;
};

export type CategoryFreshnessMode = "cache-first" | "swr" | "always";

export type CategoryOptionsConfig = {
  industries?: boolean;
  fields?: boolean;
  markets?: boolean;
  targetCustomers?: boolean;
  certificates?: boolean;
  clubs?: boolean;
  enterprises?: boolean;
  industryCode?: string;
  freshness?: CategoryFreshnessMode;
  ttlMs?: number;
};

// Giữ tham chiếu ổn định khi danh mục bị tắt.
const emptyOptions: SelectOption[] = [];

// Chỉ tạo lựa chọn có mã hợp lệ; dùng mã khi API thiếu tên hiển thị.
const toOption = (
  item: unknown,
  valueKey = "code",
  labelKey = "name",
): SelectOption | null => {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  const value = record[valueKey];
  if (typeof value !== "string" || !value.trim()) return null;
  const label = record[labelKey];
  return { value, label: typeof label === "string" && label.trim() ? label : value };
};

const toOptions = (
  list?: CategoryItem[] | unknown,
  valueKey = "code",
  labelKey = "name",
): SelectOption[] => {
  // Chuyển danh sách danh mục thô từ API sang dạng SelectOption chuẩn.
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    const option = toOption(item, valueKey, labelKey);
    return option ? [option] : [];
  });
};

const toFieldOptions = (list?: FieldItem[] | unknown): FieldOption[] => {
  // Chuyển danh sách lĩnh vực từ API sang dạng FieldOption có kèm mã ngành cha.
  if (!Array.isArray(list)) return [];
  return list.flatMap(
    (item: { code?: string; name?: string; industryCode?: string }) => {
      const option = toOption(item);
      return option ? [{ ...option, industryCode: item.industryCode }] : [];
    },
  );
};

const toClubOptions = (list?: ClubDto[] | unknown): SelectOption[] => {
  // Chuyển danh sách câu lạc bộ từ API sang dạng SelectOption chuẩn.
  return toOptions(list, "code", "nameVi");
};

const toEnterpriseOptions = (
  list?: EnterpriseFormValues[] | unknown,
): SelectOption[] => {
  // Chuyển danh sách khách hàng doanh nghiệp từ API sang dạng SelectOption chuẩn.
  return toOptions(list, "loginCode", "nameVi");
};

const shouldFetchCategory = (
  key: CategoryCacheKey,
  hasCached: boolean,
  freshness: CategoryFreshnessMode,
  ttlMs?: number,
): boolean => {
  // Chưa có dữ liệu trong cache hoặc buộc làm mới thì luôn gọi API.
  if (!hasCached || freshness === "always") return true;
  if (freshness === "swr") return shouldSwrRevalidate(key, ttlMs);
  return !isCategoryCacheFresh(key, ttlMs);
};

export const useCategoryOptions = (config: CategoryOptionsConfig = {}) => {
  // Tải song song các danh mục được bật cờ, ưu tiên cache và lọc lĩnh vực theo ngành.
  const needIndustries = Boolean(config.industries);
  const needFields = Boolean(config.fields);
  const needMarkets = Boolean(config.markets);
  const needTargetCustomers = Boolean(config.targetCustomers);
  const needCertificates = Boolean(config.certificates);
  const needClubs = Boolean(config.clubs);
  const needEnterprises = Boolean(config.enterprises);
  const freshness: CategoryFreshnessMode = config.freshness ?? "cache-first";
  const ttlMs = config.ttlMs;

  const [industries, setIndustries] = useState<SelectOption[]>(() =>
    needIndustries ? toOptions(getCachedCategoryData("industries")) : [],
  );
  const [allFields, setAllFields] = useState<FieldOption[]>(() =>
    needFields ? toFieldOptions(getCachedCategoryData("fields")) : [],
  );
  const [markets, setMarkets] = useState<SelectOption[]>(() =>
    needMarkets ? toOptions(getCachedCategoryData("markets")) : [],
  );
  const [targetCustomers, setTargetCustomers] = useState<SelectOption[]>(() =>
    needTargetCustomers
      ? toOptions(getCachedCategoryData("targetCustomers"))
      : [],
  );
  const [certificates, setCertificates] = useState<SelectOption[]>(() =>
    needCertificates ? toOptions(getCachedCategoryData("certificates")) : [],
  );
  const [clubs, setClubs] = useState<SelectOption[]>(() =>
    needClubs ? toClubOptions(getCachedCategoryData("clubs")) : [],
  );
  const [enterprises, setEnterprises] = useState<SelectOption[]>(() =>
    needEnterprises
      ? toEnterpriseOptions(getCachedCategoryData("enterprises"))
      : [],
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Nạp ngay từ cache nếu có và chỉ gọi API khi hết hạn hoặc chế độ SWR/always.
    let cancelled = false;
    let hasBlockingFetch = false;

    const descriptors: Array<{
      key: CategoryCacheKey;
      enabled: boolean;
      fetcher: (signal: AbortSignal) => Promise<unknown[]>;
      apply: (data: unknown[]) => void;
    }> = [
        {
          key: "industries",
          enabled: needIndustries,
          fetcher: (signal) => getIndustries(undefined, signal),
          apply: (data) => setIndustries(toOptions(data)),
        },
        {
          key: "fields",
          enabled: needFields,
          fetcher: (signal) => getFields({ signal }),
          apply: (data) => setAllFields(toFieldOptions(data)),
        },
        {
          key: "markets",
          enabled: needMarkets,
          fetcher: (signal) => getMarkets(undefined, signal),
          apply: (data) => setMarkets(toOptions(data)),
        },
        {
          key: "targetCustomers",
          enabled: needTargetCustomers,
          fetcher: (signal) => getTargetCustomers(undefined, signal),
          apply: (data) => setTargetCustomers(toOptions(data)),
        },
        {
          key: "certificates",
          enabled: needCertificates,
          fetcher: (signal) => getCertificates(undefined, signal),
          apply: (data) => setCertificates(toOptions(data)),
        },
        {
          key: "clubs",
          enabled: needClubs,
          fetcher: (signal) => getClubs(signal),
          apply: (data) => setClubs(toClubOptions(data)),
        },
        {
          key: "enterprises",
          enabled: needEnterprises,
          fetcher: (signal) =>
            getListEnterprise({
              pageNumber: 1,
              pageSize: 1000,
              signal,
            }),
          apply: (data) => setEnterprises(toEnterpriseOptions(data)),
        },
      ];

    const tasks: Array<{
      key: CategoryCacheKey;
      run: () => Promise<unknown[]>;
      apply: (data: unknown[]) => void;
    }> = [];

    descriptors.forEach(({ key, enabled, fetcher, apply }) => {
      if (!enabled) return;
      const cached = getCachedCategoryData(key);
      if (cached !== null) {
        apply(cached);
      }
      if (shouldFetchCategory(key, cached !== null, freshness, ttlMs)) {
        if (cached === null) {
          hasBlockingFetch = true;
        }
        tasks.push({
          key,
          run: () => fetchCategoryWithCache(key, async (signal) => {
            const data = await fetcher(signal);
            if (data != null && !Array.isArray(data)) {
              throw new Error("Dữ liệu danh mục không hợp lệ.");
            }
            return data ?? [];
          }),
          apply,
        });
      }
    });

    if (tasks.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(hasBlockingFetch);
    Promise.allSettled(tasks.map((task) => task.run())).then(() => {
      if (cancelled) return;
      tasks.forEach((task) => {
        // Dùng cache hiện tại, kể cả khi lượt tải cũ lỗi sau một lần cập nhật mới.
        const current = getCachedCategoryData(task.key);
        if (current !== null) task.apply(current);
      });
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [
    needIndustries,
    needFields,
    needMarkets,
    needTargetCustomers,
    needCertificates,
    needClubs,
    needEnterprises,
    freshness,
    ttlMs,
  ]);

  const fields = useMemo(() => {
    // Lọc danh sách lĩnh vực theo mã ngành đang chọn nếu có.
    if (!needFields) return [];
    if (!config.industryCode) return allFields;
    const target = config.industryCode.toLowerCase();
    return allFields.filter(
      (item) =>
        !item.industryCode || item.industryCode.toLowerCase() === target,
    );
  }, [needFields, allFields, config.industryCode]);

  return {
    industries: needIndustries ? industries : emptyOptions,
    fields,
    markets: needMarkets ? markets : emptyOptions,
    targetCustomers: needTargetCustomers ? targetCustomers : emptyOptions,
    certificates: needCertificates ? certificates : emptyOptions,
    clubs: needClubs ? clubs : emptyOptions,
    enterprises: needEnterprises ? enterprises : emptyOptions,
    loading,
  };
};
