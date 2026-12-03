import { useCallback, useEffect, useRef, useState } from "react";
import { extractReasonFromBody, isAbortError, withSignal } from "../services/apiHelper";
import { toast } from "../utils/toast";

export interface BaseCategoryDto {
  code: string;
  name: string;
  description?: string | null;
}

export interface CategoryResourceOptions<
  TItem extends { id: string; code: string },
  TCreatePayload,
  TUpdatePayload = TCreatePayload,
> {
  resourceLabel: string;
  enabled?: boolean;
  list: (signal?: AbortSignal) => Promise<unknown[]>;
  mapItem: (raw: any, index: number) => TItem;
  create?: (payload: TCreatePayload) => Promise<unknown>;
  update?: (code: string, payload: TUpdatePayload) => Promise<unknown>;
  remove?: (code: string) => Promise<unknown>;
}

// Lấy lý do lỗi dùng chung, không đưa HTML hoặc object vào Toast.
const extractErrorMessage = (err: unknown, fallback: string): string => {
  if (
    err instanceof TypeError ||
    (err instanceof Error &&
      /failed to fetch|networkerror|load failed/i.test(err.message))
  ) {
    return fallback;
  }
  const body = err && typeof err === "object" && "body" in err ? err.body : undefined;
  return extractReasonFromBody(body) || extractReasonFromBody(err) || fallback;
};

export function useCategoryResource<
  TItem extends { id: string; code: string },
  TCreatePayload,
  TUpdatePayload = TCreatePayload,
>({
  resourceLabel,
  enabled = true,
  list,
  mapItem,
  create,
  update,
  remove,
}: CategoryResourceOptions<TItem, TCreatePayload, TUpdatePayload>) {
  const [items, setItems] = useState<TItem[]>([]);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const mounted = useRef(true);
  const loadController = useRef<AbortController | null>(null);
  // Chặn nhấn hai lần trước khi React kịp cập nhật submitting.
  const actionPending = useRef(false);

  // Hủy cả lượt tải thủ công và chặn cập nhật sau khi rời màn hình.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      loadController.current?.abort();
    };
  }, []);

  // Chỉ lượt tải mới nhất còn hoạt động được cập nhật danh sách.
  const reload = useCallback(
    async (signal?: AbortSignal) => {
      if (!mounted.current || signal?.aborted) return;
      loadController.current?.abort();
      const controller = new AbortController();
      loadController.current = controller;
      const abort = () => controller.abort();
      signal?.addEventListener("abort", abort, { once: true });
      setLoading(true);
      setError(null);

      try {
        const rawList = await withSignal(list(controller.signal), controller.signal);
        if (!mounted.current || controller.signal.aborted || loadController.current !== controller) return;
        if (rawList != null && !Array.isArray(rawList)) {
          throw new Error(`Dữ liệu danh sách ${resourceLabel} không hợp lệ.`);
        }

        const mapped = Array.isArray(rawList)
          ? rawList.map((item, idx) => mapItem(item, idx))
          : [];

        setItems(mapped);
        setHasLoaded(true);
      } catch (err) {
        if (!mounted.current || loadController.current !== controller || controller.signal.aborted || isAbortError(err)) return;

        const message = extractErrorMessage(
          err,
          `Không thể tải danh sách ${resourceLabel}. Vui lòng thử lại.`,
        );
        setItems([]);
        setError(message);
        toast.error(message);
      } finally {
        signal?.removeEventListener("abort", abort);
        if (loadController.current === controller) {
          loadController.current = null;
          if (mounted.current) setLoading(false);
        }
      }
    },
    [list, mapItem, resourceLabel],
  );

  // Quay lại tab phải được thử tải lại danh sách đã lỗi.
  useEffect(() => {
    if (!enabled && error) setHasLoaded(false);
  }, [enabled, error]);

  useEffect(() => {
    if (!enabled) {
      if (loadController.current) {
        loadController.current.abort();
        setHasLoaded(false);
      }
      setLoading(false);
      return;
    }
    if (hasLoaded) return;

    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [enabled, hasLoaded, reload]);

  // Thêm và tải lại danh sách; kết quả trả về phản ánh thao tác ghi.
  const createItem = useCallback(
    async (payload: TCreatePayload): Promise<boolean> => {
      if (!create || !mounted.current || actionPending.current) return false;
      actionPending.current = true;
      setSubmitting(true);
      setActionError(null);

      try {
        const saved = await create(payload);
        if (saved === false) throw new Error(`Thêm ${resourceLabel} thất bại.`);
        if (!mounted.current) return true;
        await reload();
        if (mounted.current) toast.success(`Đã thêm ${resourceLabel} thành công.`);
        return true;
      } catch (err) {
        if (!mounted.current || isAbortError(err)) return false;
        const message = extractErrorMessage(
          err,
          `Thêm ${resourceLabel} thất bại.`,
        );
        setActionError(message);
        toast.error(message);
        return false;
      } finally {
        actionPending.current = false;
        if (mounted.current) setSubmitting(false);
      }
    },
    [create, reload, resourceLabel],
  );

  // Cập nhật đúng mã và chỉ mở lại thao tác khi refresh kết thúc.
  const updateItem = useCallback(
    async (code: string, payload: TUpdatePayload): Promise<boolean> => {
      if (!update || !mounted.current || actionPending.current) return false;
      actionPending.current = true;
      setSubmitting(true);
      setActionError(null);

      try {
        const saved = await update(code, payload);
        if (saved === false) throw new Error(`Cập nhật ${resourceLabel} thất bại.`);
        if (!mounted.current) return true;
        await reload();
        if (mounted.current) toast.success(`Đã cập nhật ${resourceLabel} thành công.`);
        return true;
      } catch (err) {
        if (!mounted.current || isAbortError(err)) return false;
        const message = extractErrorMessage(
          err,
          `Cập nhật ${resourceLabel} thất bại.`,
        );
        setActionError(message);
        toast.error(message);
        return false;
      } finally {
        actionPending.current = false;
        if (mounted.current) setSubmitting(false);
      }
    },
    [update, reload, resourceLabel],
  );

  // Xóa theo mã, không báo thành công khi callback từ chối thao tác.
  const deleteItem = useCallback(
    async (code: string): Promise<boolean> => {
      if (!remove || !mounted.current || actionPending.current) return false;
      actionPending.current = true;
      setSubmitting(true);
      setActionError(null);

      try {
        const removed = await remove(code);
        if (removed === false) throw new Error(`Xóa ${resourceLabel} thất bại.`);
        if (!mounted.current) return true;
        await reload();
        if (mounted.current) toast.success(`Đã xóa ${resourceLabel} thành công.`);
        return true;
      } catch (err) {
        if (!mounted.current || isAbortError(err)) return false;
        const message = extractErrorMessage(
          err,
          `Xóa ${resourceLabel} thất bại.`,
        );
        setActionError(message);
        toast.error(message);
        return false;
      } finally {
        actionPending.current = false;
        if (mounted.current) setSubmitting(false);
      }
    },
    [remove, reload, resourceLabel],
  );

  const clearActionError = useCallback(() => setActionError(null), []);

  return {
    items,
    loading,
    error,
    actionError,
    clearActionError,
    submitting,
    reload,
    createItem,
    updateItem,
    deleteItem,
  };
}
