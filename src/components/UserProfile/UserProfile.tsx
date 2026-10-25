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

const UserProfile = ({
  user,
  onProfileClick,
  className,
}: UserProfileProps) => {
  return (
    <div
      className={`${styles["user-profile"]} ${className ?? ""}`}
      onClick={onProfileClick}
    >
      <img
        src={user.avatar}
        alt={user.name}
        className={styles["user-avatar"]}
      />

      <div className={styles["user-info"]}>
        <p className={styles["user-name"]}>
          {user.name}
        </p>

        <p className={styles["user-role"]}>
          {user.role}
        </p>
      </div>
    </div>
  );
};

export default UserProfile;