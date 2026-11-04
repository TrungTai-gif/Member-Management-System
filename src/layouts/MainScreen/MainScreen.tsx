import styles from "./MainScreen.module.css";
import { Outlet, useLoaderData } from "react-router-dom";
import Sidebar from "../../components/Sidebar/Sidebar";
import BG from "../../assets/icons/BG.svg";
import ActionButton, {
  ActionType,
} from "../../components/ActionButton/ActionButton";
import { useCallback, useState } from "react";
import Header from "../../components/Header/Header";

export type PageAction = {
  type: ActionType;
  text?: string;
  onClick?: () => void;
  onFileSelect?: (file: File) => void;
};

export type MainContext = {
  setActions: (actions: PageAction[]) => void;
};

const MainScreen = () => {
  const [actions, setActionsState] = useState<PageAction[]>([]);
  const setActions = useCallback((nextActions: PageAction[]) => {
    setActionsState(nextActions);
  }, []);
  const user = useLoaderData();

  return (
    <div className={styles["main-screen"]}>
      <img src={BG} alt="" className={styles["background-shape"]} />
      <Sidebar className={styles.sidebar} />
      <div className={styles["main-right"]}>
        <div className={styles["header-main"]}>
          <Header user={user} />
        </div>
        <div className={styles["main-body"]}>
          <main className={styles["main-content"]}>
            <Outlet context={{ setActions }} />
          </main>
          <aside className={styles["global-action-bar"]}>
            {actions.map((action, index) => (
              <ActionButton
                key={`${action.type}-${index}`}
                type={action.type}
                text={action.text}
                onClick={action.onClick}
                onFileSelect={action.onFileSelect}
              />
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default MainScreen;
