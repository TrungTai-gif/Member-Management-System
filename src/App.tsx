import React from "react";
import "./App.css";
import "./styles/reset.css";
import "./styles/global.css";
import "./styles/variables.css";
import "./styles/common.css";
import { router } from "./routers/main";
import { RouterProvider } from "react-router-dom";

function App() {
  return <RouterProvider router={router} />;
}

export default App;
