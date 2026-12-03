import React from "react";
import ReactDOM from "react-dom/client";
import "./firebase";
import { initBrowserTelemetry } from "./telemetry/otel";
import { initTensorFlowEngine } from "./ml/tensorflowEngine";
import { initTooltipEnhancements } from "./tooltipSupport";
import App from "./App";
import "./styles.css";

initBrowserTelemetry();
initTensorFlowEngine();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

initTooltipEnhancements();
