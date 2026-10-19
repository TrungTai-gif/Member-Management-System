import React, { useEffect } from "react";
import "./Member.css";
import { useOutletContext } from "react-router-dom";
import { MainContext } from "../../../layouts/MainScreen/MainScreen";

const Member = () => {
  const { setActions } = useOutletContext<MainContext>();
  useEffect(() => {
    setActions([
      {
        type: "add",
        onClick: () => {},
      },
      {
        type: "upload",
        onFileSelect: (file) => {},
      },
      {
        type: "export",
        onClick: () => {},
      },
      {
        type: "delete",
        onClick: () => {},
      },
    ]);
    return () => setActions([]);
  }, [setActions]);

  return <div>Member</div>;
};

export default Member;
