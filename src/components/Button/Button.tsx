import styles from "./Button.module.css";

type ButtonProps = {
  text: string;
  onClick?: () => void;
  primary?: boolean;
  className?: string;
  hover?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  loading?: boolean;
};

const Button = ({
  text,
  onClick,
  primary = true,
  className = "",
  hover = false,
  disabled = false,
  type = "button",
  loading = false,
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={`
        ${styles.button}
        ${primary ? styles["button-primary"] : styles["button-outline"]}
        ${hover ? styles["button-hover"] : ""}
        ${className}
      `}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={text}
    >
      {loading ? <span className={styles.spinner} /> : text}
    </button>
  );
};

export default Button;
