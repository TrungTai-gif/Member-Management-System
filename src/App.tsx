import React from "react";
import "./App.css";
import "./styles/reset.css";
import "./styles/global.css";
import "./styles/variables.css";
import "./styles/common.css";
import { router } from "./routers/main";
import { RouterProvider } from "react-router-dom";
import ToastContainer from "./components/ToastContainer/ToastContainer";
import { AuthProvider } from "./context/AuthContext";

function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <ToastContainer />
    </AuthProvider>
  );
}

export default App;
