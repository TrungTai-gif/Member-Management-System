import styles from "./DecorativeBackground.module.css";

export type DecorativeBackgroundVariant = "auth" | "main";

interface DecorativeBackgroundProps {
  variant: DecorativeBackgroundVariant;
}

const RECTANGLE_5545_PATH =
  "M7.91294 285.431C-13.6967 234.006 10.4732 174.8 61.8981 153.19L407.614 7.9134C459.039 -13.6963 518.245 10.4737 539.855 61.8985L706.439 458.32C728.048 509.745 703.878 568.951 652.454 590.561L306.737 735.837C255.312 757.447 196.106 733.277 174.497 681.852L7.91294 285.431Z";

const ShapeSvg = ({ className }: { className: string }) => (
  <svg
    className={className}
    viewBox="0 0 715 744"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <path d={RECTANGLE_5545_PATH} fill="currentColor" />
  </svg>
);

const DecorativeBackground = ({ variant }: DecorativeBackgroundProps) => {
  return (
    <div
      className={`${styles.backdrop} ${styles[variant]}`}
      aria-hidden="true"
    >
      <ShapeSvg className={`${styles.shape} ${styles.topRight}`} />
      <ShapeSvg className={`${styles.shape} ${styles.bottomLeft}`} />
      <ShapeSvg className={`${styles.shape} ${styles.bottomRight}`} />
    </div>
  );
};

export default DecorativeBackground;

