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
import { PageSizeProvider } from "./context/PageSizeContext";
import { ThemeProvider } from "./context/ThemeContext";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PageSizeProvider>
          <RouterProvider router={router} />
          <ToastContainer />
        </PageSizeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
