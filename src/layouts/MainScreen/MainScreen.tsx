import "./MainScreen.css";
import { Outlet } from "react-router-dom";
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
  return (
    <div className="main-screen">
      <img src={BG} alt="" className="background-shape" />
      <Sidebar />
      <div className="main-right">
        <div className="header-main">
          <Header />
        </div>
        <div className="main-body">
          <main className="main-content">
            <Outlet context={{ setActions }} />
          </main>
          <aside className="global-action-bar">
            {actions.map((action) => (
              <ActionButton
                key={action.type}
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
