import { useCallback, useEffect, useState } from "react";
import { getClubs, getClubByCode } from "../services/apiClub";
import type { ClubRecord } from "../types/typesClub";
import { mapApiToFormClub } from "../utils/mapper/mapperClub";
import { toast } from "../utils/toast";
import { isNotFoundError } from "../services/apiHelper";
import { getErrorMessage } from "../utils/errorMessage";

// Dùng cùng nguồn API cho danh sách, chi tiết và kiểm tra mã khi thêm Club.
export const useClubs = (enabled = true, code?: string) => {
  const [clubs, setClubs] = useState<ClubRecord[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Tải lại sau thao tác ghi, giữ cơ chế hủy GET cũ của hook.
  const reload = useCallback(() => setReloadKey((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setClubs([]);
    setError("");
    setNotFound(false);
    setLoading(enabled);
    if (!enabled) return;
    // Bỏ kết quả cũ và hủy GET khi rời trang.
    const load = async () => {
      try {
        const records = code
          ? [await getClubByCode(code, controller.signal)]
          : await getClubs(controller.signal);
        if (!controller.signal.aborted) setClubs(records.map(mapApiToFormClub));
      } catch (requestError) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(
            requestError,
            "Không thể tải câu lạc bộ.",
          );
          setError(message);
          setNotFound(isNotFoundError(requestError));
          toast.error(message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [enabled, code, reloadKey]);

  return { clubs, loading, error, notFound, reload };
};
