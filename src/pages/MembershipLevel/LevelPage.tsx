import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import { useSafeBack } from "../../hooks/useSafeBack";
import { isAbortError, isNotFoundError } from "../../services/apiHelper";
import {
  createMemberTier,
  getMemberTierById,
  updateMemberTier,
  type MemberTier,
} from "../../services/apiMemberTier";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import LevelForm from "./LevelForm";
import styles from "./LevelForm.module.css";

const listPath = "/settings/membership-levels";

type LevelRequestState = {
  id?: string;
  status: "loading" | "ready" | "notFound" | "error";
  tier?: MemberTier;
  errorMessage?: string;
};

/** Trang thêm mới, chi tiết & chỉnh sửa hạng thành viên theo ID. */
const LevelPage = ({ mode }: { mode: "view" | "edit" | "create" }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const goBack = useSafeBack(listPath);
  const isCreate = mode === "create";
  const [requestState, setRequestState] = useState<LevelRequestState>({
    status: isCreate ? "ready" : "loading",
  });
  const [saving, setSaving] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (isCreate) {
      setRequestState({
        status: "ready",
        tier: {
          code: "",
          name: "",
          description: "",
          annualFee: undefined,
          isActive: true,
        },
      });
      return;
    }

    let active = true;
    const controller = new AbortController();
    const numericId = Number(id);

    if (!id || !Number.isInteger(numericId) || numericId <= 0) {
      setRequestState({ id, status: "notFound" });
      return () => {
        active = false;
        controller.abort();
      };
    }

    setRequestState({ id, status: "loading" });

    getMemberTierById(numericId, controller.signal)
      .then((data) => {
        if (!active || controller.signal.aborted) return;
        if (!data) {
          setRequestState({ id, status: "notFound" });
          return;
        }
        setRequestState({ id, status: "ready", tier: data });
      })
      .catch((err) => {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        if (isNotFoundError(err)) {
          setRequestState({ id, status: "notFound" });
          return;
        }
        setRequestState({
          id,
          status: "error",
          errorMessage:
            err instanceof Error
              ? err.message
              : "Không thể tải thông tin hạng thành viên.",
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, isCreate, retryCount]);

  const handleSave = async (values: MemberTier) => {
    if (saving) return;

    if (isCreate) {
      setSaving(true);
      try {
        await createMemberTier(values);
        toast.success("Đã thêm hạng thành viên.");
        goBack(listPath);
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            "Thêm hạng thành viên thất bại. Vui lòng thử lại!",
          ),
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    const numericId = Number(id);
    if (!id || !Number.isInteger(numericId)) return;

    setSaving(true);
    try {
      const updated = await updateMemberTier(numericId, values);
      setRequestState({ id, status: "ready", tier: updated });
      toast.success("Đã cập nhật hạng thành viên.");
      goBack(`${listPath}/${id}`);
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          "Cập nhật hạng thành viên thất bại. Vui lòng thử lại!",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const isLoading =
    !isCreate && (requestState.id !== id || requestState.status === "loading");
  const isError =
    !isCreate && requestState.id === id && requestState.status === "error";
  const tier = requestState.tier;

  if (isLoading || isError || !tier) {
    return (
      <section className={`content ${styles.card}`} aria-busy={isLoading}>
        {isLoading ? (
          <LoadingState variant="section" text="Đang tải hạng thành viên..." />
        ) : (
          <>
            <h1 className="h1">
              {isError
                ? "Không thể tải hạng thành viên"
                : "Không tìm thấy hạng thành viên"}
            </h1>
            <p role={isError ? "alert" : "status"}>
              {isError
                ? requestState.errorMessage ||
                  "Không thể tải thông tin hạng thành viên. Vui lòng thử lại."
                : "Hạng thành viên này không tồn tại."}
            </p>
            <div className={styles.footer}>
              {isError ? (
                <Button
                  text="Thử lại"
                  onClick={() => setRetryCount((value) => value + 1)}
                />
              ) : (
                <Button
                  text="Đóng"
                  primary={false}
                  onClick={() => goBack(listPath)}
                />
              )}
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <LevelForm
      key={isCreate ? "create" : `${tier.id}-${mode}`}
      mode={mode}
      initialValues={tier}
      saving={saving}
      onSave={handleSave}
      onClose={() =>
        goBack(mode === "edit" ? `${listPath}/${tier.id}` : listPath)
      }
      onEdit={isCreate ? undefined : () => navigate(`${listPath}/${tier.id}/edit`)}
    />
  );
};

export default LevelPage;

