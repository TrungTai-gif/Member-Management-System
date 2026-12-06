import { useEffect, useState } from "react";
import Status, { type StatusType } from "../Status/Status";
import styles from "./MobileFormHero.module.css";

export interface MobileFormHeroProps {
  name: string;
  code?: string;
  subtitle?: string;
  avatarUrl?: string;
  status?: {
    type: StatusType;
    text: string;
  };
  className?: string;
}

/**
 * Thẻ tóm tắt đầu trang trên Mobile khi xem chi tiết (Phương án A: Hero + Section Cards).
 * Chỉ hiển thị vòng tròn ảnh đại diện khi có avatarUrl hợp lệ; nếu không có thì ẩn để tránh hiện chữ viết tắt.
 */
const MobileFormHero = ({
  name,
  code,
  subtitle,
  avatarUrl,
  status,
  className = "",
}: MobileFormHeroProps) => {
  const displayName = name.trim() || "Thông tin chi tiết";
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showAvatar = Boolean(avatarUrl && !imgFailed);

  return (
    <div className={`${styles.heroCard} ${className}`}>
      <div className={styles.topRow}>
        {showAvatar && (
          <div className={styles.avatar} aria-hidden="true">
            <img
              src={avatarUrl}
              alt=""
              className={styles.avatarImg}
              onError={() => setImgFailed(true)}
            />
          </div>
        )}

        <div className={styles.identity}>
          <h2 className={styles.title}>{displayName}</h2>
          {subtitle && <p className={styles.sub}>{subtitle}</p>}
        </div>
      </div>

      {(code || status) && (
        <div className={styles.bottomRow}>
          {code && <span className={styles.codeChip}>Mã: {code}</span>}
          {status && <Status status={status.type} text={status.text} />}
        </div>
      )}
    </div>
  );
};

export default MobileFormHero;
