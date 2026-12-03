import styles from "./UserProfile.module.css";

interface UserProfileProps {
  user: {
    name: string;
    role: string;
    avatar: string;
  };
  onProfileClick?: () => void;
  className?: string;
}

const UserProfile = ({ user, onProfileClick, className }: UserProfileProps) => {
  return (
    <button
      type="button"
      className={`${styles["user-profile"]} ${className ?? ""}`}
      onClick={onProfileClick}
      aria-label={`Mở hồ sơ ${user.name}`}
    >
      <img
        src={user.avatar}
        alt={user.name}
        className={styles["user-avatar"]}
      />

      <span className={styles["user-info"]}>
        <span className={styles["user-name"]}>{user.name}</span>

        <span className={styles["user-role"]}>{user.role}</span>
      </span>
    </button>
  );
};

export default UserProfile;
