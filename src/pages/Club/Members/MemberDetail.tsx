import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../../components/Button/Button";
import LoadingState from "../../../components/LoadingState/LoadingState";
import EnterpriseForm from "../../CustomersAndPartners/Enterprise/EnterpriseForm";
import IndividualForm from "../../CustomersAndPartners/Individual/IndividualForm";
import PartnerForm from "../../CustomersAndPartners/Partner/PartnerForm";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { getEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { getIndividualCustomer } from "../../../services/apiIndividualCustomer";
import { getPartnerByCode } from "../../../services/apiPartner";
import { isNotFoundError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import type { MemberKind } from "../../../types/typesClub";
import type { EnterpriseFormValues, IndividualFormState } from "../../../types/typesCustomer";
import type { Partner } from "../../../types/typesPartner";
import { clubMemberCodes } from "../../../utils/clubMembers";
import { toast } from "../../../utils/toast";
import { extractAdditionalContacts, mapPartnerToForm } from "../../../utils/mapper/mapperPartner";
import ClubNotice from "../ClubNotice";
import { useClubs } from "../../../hooks/useClubs";
import styles from "../Club.module.css";

type Profile =
  | { kind: "enterprise"; values: EnterpriseFormValues }
  | { kind: "individual"; values: IndividualFormState }
  | { kind: "partner"; values: Partner };

// Chỉ đọc hồ sơ sau khi xác nhận loginCode thuộc Club; không cung cấp thao tác sửa hồ sơ chung.
const MemberDetail = ({ kind }: { kind: MemberKind }) => {
  const { clubId = "", id = "" } = useParams();
  const listPath = `/clubs/${encodeURIComponent(clubId)}/members/${kind}`;
  const goBack = useSafeBack(listPath);
  const { hasAllPermissions } = usePermission();
  const { clubs, loading: clubLoading, error: clubError, notFound } = useClubs(hasAllPermissions(["2.1", "2.4"]), clubId);
  const club = clubs[0];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (clubLoading || !club) return;
    const controller = new AbortController();
    setProfile(null);
    setError("");
    setMissing(false);
    setLoading(true);
    // Dùng service và mapper hồ sơ hiện có, hủy kết quả cũ khi đổi Club hoặc thành viên.
    const load = async () => {
      try {
        if (!clubMemberCodes(club).includes(id)) {
          setMissing(true);
          return;
        }
        const clubMember = club.members?.find((member) => typeof member !== "string" && member.loginCode === id);
        const partnerType = typeof clubMember === "object"
          ? clubMember.memberType === "CustomerPartner" ? "company"
            : clubMember.memberType === "IndividualPartner" ? "individual" : undefined
          : undefined;
        const data: Profile = kind === "enterprise"
          ? { kind, values: await getEnterpriseCustomer(id, controller.signal) }
          : kind === "individual"
            ? { kind, values: await getIndividualCustomer(id, controller.signal) }
            : { kind, values: await getPartnerByCode(id, controller.signal, partnerType) };
        if (!controller.signal.aborted) setProfile(data);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(
            requestError,
            "Không thể tải thông tin thành viên câu lạc bộ. Vui lòng thử lại!",
          );
          setMissing(isNotFoundError(requestError));
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [club, clubLoading, id, kind]);

  const close = () => goBack(listPath);
  if (notFound || missing || (!clubLoading && !clubError && !club)) return <ClubNotice />;
  if (clubError || error) return <section className={`content ${styles["form-card"]}`}>
    <h1 className="h1">Chi tiết thành viên</h1>
    <p>Không thể tải thông tin thành viên.</p>
    <Button text="Đóng" primary={false} onClick={close} />
  </section>;
  if (clubLoading || loading || !profile || profile.values.loginCode !== id || profile.kind !== kind) {
    return (
      <section className={`content ${styles["form-card"]}`} aria-busy="true">
        <LoadingState text="Đang tải thông tin thành viên..." />
      </section>
    );
  }

  const formProps = { mode: "view" as const, title: "Chi tiết thành viên", onClose: close, canEdit: false };
  if (profile.kind === "enterprise") return <EnterpriseForm key={id} {...formProps} initialValues={profile.values} />;
  if (profile.kind === "individual") return <IndividualForm key={id} {...formProps} initialValues={profile.values} />;
  return <PartnerForm key={id} {...formProps}
    initialValues={mapPartnerToForm(profile.values)}
    initialContacts={extractAdditionalContacts(profile.values)} />;
};

export default MemberDetail;
