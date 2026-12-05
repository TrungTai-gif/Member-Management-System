import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import ActionMenuItem from "./ActionMenuItem";
import styles from "./ActionMenu.module.css";

export type ActionMenuOption = {
  key: string;
  label: string;
  path?: string;
  state?: unknown;
  danger?: boolean;
};

type ActionMenuProps = {
  items: ActionMenuOption[];
  variant?: "primary" | "secondary";
  onSelect?: (key: string) => void;
  className?: string;
};
// Hiển thị và xử lý menu
const ActionMenu: React.FC<ActionMenuProps> = ({
  items,
  variant = "primary",
  onSelect,
  className = "",
}) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Mở hoặc đóng menu và xác định vị trí hiển thị.
  const handleToggle = (event: React.MouseEvent) => {
    event.stopPropagation();

    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();

      setPosition({
        top: rect.bottom + 4,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }

    setIsOpen((prev) => !prev);
  };
  //Quản lý đóng menu khi click ngoài, nhấn Escape hoặc cuộn
  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        !triggerRef.current?.contains(target) &&
        !dropdownRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    //đóng menu khi dùng escape
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    //đóng menu lại khi trang cuộn và thay đổi kích thước
    const closeMenu = () => setIsOpen(false);
    const handleScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }
      closeMenu();
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", closeMenu);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [isOpen]);
  // xử lý khi người dùng họn 1 hành động
  const handleSelect = (item: ActionMenuOption) => {
    setIsOpen(false);
    triggerRef.current?.focus();
    onSelect?.(item.key);

    if (item.path) {
      navigate(
        item.path,
        item.state !== undefined ? { state: item.state } : undefined,
      );
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles["action-menu-trigger"]} ${className}`}
        aria-label="Mở menu hành động"
        aria-expanded={isOpen}
        onClick={handleToggle}
      >
        ⋮
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className={styles["action-menu"]}
            style={{
              position: "fixed",
              top: position.top,
              right: position.right,
              zIndex: 1000,
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {items.map((item) => (
              <ActionMenuItem
                key={item.key}
                label={item.label}
                variant={variant}
                danger={item.danger}
                onClick={() => handleSelect(item)}
              />
            ))}
          </div>,
          document.body,
        )}
    </>
  );
};

export default ActionMenu;
