import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// ==========================================
// BASE STYLES
// ==========================================

import "./index.css";

// ==========================================
// DESIGN SYSTEM
// ==========================================

import "./styles/variable.css";
import "./styles/global.css";
import "./styles/layout.css";
import "./styles/component.css";

// ==========================================
// ADMIN PAGE STYLES
// ==========================================

import "./styles/dashboard.css";
import "./styles/reports.css";
import "./styles/algorithm-lab.css";

// ==========================================
// RESPONSIVE STYLES
// ==========================================

import "./styles/responsive.css";

// ==========================================
// CUSTOMER PORTAL STYLES
// ==========================================

import "./styles/customer.css";

// ==========================================
// AUTHENTICATION PAGE STYLES
// ==========================================

import "./styles/auth.css";

// ==========================================
// APPLICATION ROOT
// ==========================================

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found.");
}

// ==========================================
// RENDER APPLICATION
// ==========================================

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
