import { generatePath, Link, useLocation, useMatches } from "react-router-dom";
import ChevronRight from "../../assets/icons/fi_chevron-right.svg";
import styles from "./Breadcrumb.module.css";

interface BreadcrumbProps {
  className?: string;
}

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbHandle {
  breadcrumbs?: BreadcrumbItem[];
}

const Breadcrumb = ({ className }: BreadcrumbProps) => {
  const location = useLocation();
  const matches = useMatches();
  const params = matches[matches.length - 1]?.params ?? {};

  // Điền tham số route vào liên kết; thiếu ID thì chỉ hiển thị nhãn.
  const resolvePath = (to?: string): string | undefined => {
    if (!to || !/(^|\/):[\w-]+/.test(to)) return to;
    try {
      return generatePath(to, params);
    } catch {
      return undefined;
    }
  };

  // Lấy cấu hình Breadcrumb từ route đang khớp
  const currentHandle = [...matches].reverse().find((match) => {
    const handle = match.handle as BreadcrumbHandle | undefined;
    return handle?.breadcrumbs;
  });

  const customBreadcrumbs = (
    currentHandle?.handle as BreadcrumbHandle | undefined
  )?.breadcrumbs;

  // Lấy danh sách path nếu route không có cấu hình Breadcrumb riêng
  const paths = location.pathname.split("/").filter((path) => path);

  // Ánh xạ đường dẫn sang tên hiển thị Tiếng Việt
  const breadcrumbNameMap: Record<string, string> = {
    customers: "Khách hàng và đối tác",
    business: "Khách hàng doanh nghiệp",
    create: "Thêm mới",
    profile: "Thông tin cơ bản",
    partners: "Đối tác",
  };

  // Dùng chung giao diện cho cả Breadcrumb tùy chỉnh và Breadcrumb mặc định
  const items: BreadcrumbItem[] = customBreadcrumbs
    ? customBreadcrumbs.map((item) => ({ ...item, to: resolvePath(item.to) }))
    : paths.map((path, index) => ({
        label: breadcrumbNameMap[path] || path,
        to:
          index < paths.length - 1
            ? "/" + paths.slice(0, index + 1).join("/")
            : undefined,
      }));

  return (
    <div className={`${styles.breadcrumb}${className ? ` ${className}` : ""}`}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <div
            key={`${item.label}-${index}`}
            className={styles["breadcrumb-item"]}
          >
            {/* Các cấp từ cấp thứ 2 trở đi hiển thị icon ngăn cách */}
            {index > 0 && (
              <img
                src={ChevronRight}
                alt="chevron-right"
                className={styles["breadcrumb-icon"]}
              />
            )}

            {/* Cấp cuối hiển thị màu nhấn và in đậm */}
            {isLast || !item.to ? (
              <span className={styles["breadcrumb-current"]}>{item.label}</span>
            ) : (
              <Link to={item.to} className={styles["breadcrumb-link"]}>
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Breadcrumb;
