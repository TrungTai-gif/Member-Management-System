import React from "react";
import Search from "../../../components/Search/Search";
import styles from "./ListToolBar.module.css";

type ListToolbarProps = {
  children: React.ReactNode;
  keyword: string;
  onKeywordChange: (value: string) => void;
};

const ListToolbar = ({
  children,
  keyword,
  onKeywordChange,
}: ListToolbarProps) => {
  return (
    <div className={styles.toolbar}>
      <div className={styles.filters}>{children}</div>
      <Search
        className={styles.search}
        value={keyword}
        onChange={onKeywordChange}
      />
    </div>
  );
};

export default ListToolbar;
