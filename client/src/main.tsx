import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";

import Dashboard from "./pages/Dashboard";
import CustomerDetail from "./pages/CustomerDetail";
import ATAEditor from "./pages/ATAEditor";
import ATAReview from "./pages/ATAReview";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers/:id" element={<CustomerDetail />} />
        <Route path="/ata/edit/:id" element={<ATAEditor />} />
        <Route path="/ata/review/:id" element={<ATAReview />} />
        <Route path="/ata/:token" element={<ATAEditor />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
