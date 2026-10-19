import React from "react";
import FileArchive from "../../features/FileArchive/FileArchive";
import "../../styles/common.css";
import "./Home.css";

const Home: React.FC = () => {
  return (
    <div className="home-page">
      <section className="content home-content">
        <h1 className="h1 home-title">Tài liệu lưu trữ</h1>
        <FileArchive />
      </section>
    </div>
  );
};

export default Home;
