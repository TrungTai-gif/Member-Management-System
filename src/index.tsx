import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import { OpenAPI } from "./services/generated";

// Cấu hình OpenAPI client tự động gửi HttpOnly Cookie và dùng proxy hiện tại
OpenAPI.BASE = "";
OpenAPI.WITH_CREDENTIALS = true;
OpenAPI.CREDENTIALS = "include";
OpenAPI.ENCODE_PATH = encodeURIComponent;

async function enableMocking() {
  // Khởi chạy MSW khi đang ở môi trường dev và cờ REACT_APP_ENABLE_MSW chưa tắt.
  if (process.env.NODE_ENV !== "development") {
    return;
  }
  if (process.env.REACT_APP_ENABLE_MSW === "false") {
    return;
  }
  const { worker } = await import("./mocks/browser");
  await worker.start({
    onUnhandledRequest: "bypass",
  });
}

enableMocking().then(() => {
  const root = ReactDOM.createRoot(
    document.getElementById("root") as HTMLElement
  );
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  reportWebVitals();
});
