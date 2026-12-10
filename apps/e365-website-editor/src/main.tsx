import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@e365website/blocks/styles/blocks.css";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
