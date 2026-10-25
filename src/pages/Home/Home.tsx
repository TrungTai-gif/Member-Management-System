import React from "react";
import FileArchive from "../../features/FileArchive/FileArchive";
import "../../styles/common.css";
import styles from "./Home.module.css";

const Home: React.FC = () => {
  return (
    <div className={styles["home-page"]}>
      <section className={`content ${styles["home-content"]}`}>
        <h1 className={`h1 ${styles["home-title"]}`}>Tài liệu lưu trữ</h1>
        <FileArchive />
      </section>
    </div>
  );
};

export default Home;
