import styles from "./MainScreen.module.css";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../../components/Sidebar/Sidebar";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";
import ActionButton, {
  ActionType,
} from "../../components/ActionButton/ActionButton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "../../components/Header/Header";
import { useAuth } from "../../context/AuthContext";
import { useSidebarSwipe } from "../../hooks/useSidebarSwipe";
import { useMobileKeyboardPill } from "../../hooks/useMobileKeyboardPill";

export type PageAction = {
  type: ActionType;
  text?: string;
  onClick?: () => void;
  onFileSelect?: (file: File) => void;
  disabled?: boolean;
  loading?: boolean;
};

export type MainContext = {
  setActions: (actions: PageAction[]) => void;
};

const MainScreen = () => {
  const [actions, setActionsState] = useState<PageAction[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  const openSidebar = useCallback(() => setIsSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  useSidebarSwipe({
    isOpen: isSidebarOpen,
    onOpen: openSidebar,
    onClose: closeSidebar,
    sidebarRef,
    backdropRef,
  });

  const setActions = useCallback((nextActions: PageAction[]) => {
    setActionsState(nextActions);
  }, []);
  const outletContext = useMemo<MainContext>(
    () => ({ setActions }),
    [setActions],
  );
  const { user } = useAuth();

  // Tự động đóng sidebar khi chuyển trang
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useMobileKeyboardPill(location.pathname);

  return (
    <div
      className={`${styles["main-screen"]}${
        location.pathname.replace(/\/+$/, "") === "/profile"
          ? ` ${styles["profile-screen"]}`
          : location.pathname === "/"
            ? ` ${styles["home-screen"]}`
            : ""
      }`}
    >
      <DecorativeBackground variant="main" />

      {/* Backdrop overlay khi mở Sidebar trên Mobile/Tablet */}
      <div
        ref={backdropRef}
        className={`${styles["sidebar-backdrop"]} ${
          isSidebarOpen ? styles["backdrop-open"] : ""
        }`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <Sidebar
        ref={sidebarRef}
        className={styles.sidebar}
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
      />

      <div className={styles["main-right"]}>
        <div className={styles["header-main"]}>
          <Header
            user={user}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          />
        </div>
        <div className={styles["main-body"]}>
          <main className={styles["main-content"]}>
            <Outlet context={outletContext} />
          </main>
          {actions.length > 0 && (
            <aside className={styles["global-action-bar"]}>
              {actions.map((action, index) => (
                <ActionButton
                  key={`${action.type}-${index}`}
                  type={action.type}
                  text={action.text}
                  onClick={action.onClick}
                  onFileSelect={action.onFileSelect}
                  disabled={action.disabled}
                  loading={action.loading}
                />
              ))}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default MainScreen;
