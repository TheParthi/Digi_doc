import { useState, useEffect, useCallback } from "react";
import { NavLink } from "react-router-dom";
import UploadSection from "../components/UploadSection";
import FileCard from "../components/FileCard";
import NotificationBell from "../components/NotificationBell";
import Toast from "../components/Toast";
import socket from "../services/socket";
import api from "../services/api";
import "./Dashboard.css";

function Dashboard() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [totalDocs, setTotalDocs] = useState("-");

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.get("/documents")
      .then((res) => {
        if (!cancelled) setTotalDocs(res.data.length);
      })
      .catch(() => {
        // non-critical
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    const handler = (notif) => {
      setToasts((prev) => [...prev, { ...notif, id: notif.id ?? Date.now() }]);
    };
    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  }, []);

  const handleUploadComplete = () => setRefreshKey((k) => k + 1);

  return (
    <div className="dashboard">
      <Header totalDocs={totalDocs} />

      <main className="dashboard-main">
        <div className="page-title">
          <div>
            <h1 className="page-title__h">Document Management</h1>
            <p className="page-title__sub">Upload, manage, and download your PDF documents</p>
          </div>
        </div>

        <div className="stats-row">
          <StatCard
            icon={<DocIcon />}
            label="Total Documents"
            value={totalDocs}
            color="blue"
          />
          <StatCard
            icon={<UploadIcon />}
            label="Upload PDFs"
            value="Drag & Drop"
            color="green"
          />
          <StatCard
            icon={<DownloadIcon />}
            label="Downloads"
            value="Available"
            color="purple"
          />
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="dashboard-card__header">
              <h2 className="dashboard-card__title">Upload Documents</h2>
              <p className="dashboard-card__sub">Select or drag PDF files to upload</p>
            </div>
            <div className="dashboard-card__body">
              <UploadSection onUploadComplete={handleUploadComplete} />
            </div>
          </div>

          <div className="tips-card">
            <h3 className="tips-card__title">Upload Guidelines</h3>
            <ul className="tips-list">
              {[
                { text: "Only PDF files are accepted", color: "blue" },
                { text: "Drag & drop or click to browse", color: "blue" },
                { text: "Upload multiple files at once", color: "blue" },
                { text: "Bulk uploads (>3 files) run in background", color: "green" },
                { text: "Real-time toast + bell notification on completion", color: "green" },
                { text: "Download, delete or replace files from the table", color: "green" },
              ].map(({ text, color }) => (
                <li key={text}>
                  <span className={`tips-icon tips-icon--${color}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <FileCard refreshTrigger={refreshKey} onRefresh={handleUploadComplete} />
      </main>

      <footer className="dashboard-footer">
        <span>(c) 2025 DocVault - Document Management System</span>
      </footer>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function Header({ totalDocs }) {
  return (
    <header className="dashboard-header">
      <div className="dashboard-header__brand">
        <div className="brand-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        </div>
        <span className="brand-name">DocVault</span>
      </div>

      <nav className="dashboard-header__nav">
        <NavLink to="/" end className={({ isActive }) => `nav-item${isActive ? " nav-item--active" : ""}`}>
          Dashboard
        </NavLink>
        <NavLink to="/documents" className={({ isActive }) => `nav-item${isActive ? " nav-item--active" : ""}`}>
          Documents
          {typeof totalDocs === "number" && totalDocs > 0 && (
            <span className="nav-count">{totalDocs}</span>
          )}
        </NavLink>
      </nav>

      <div className="dashboard-header__actions">
        <NotificationBell />
        <div className="avatar">AD</div>
      </div>
    </header>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`stat-card stat-card--${color}`}>
      <div className="stat-card__icon">{icon}</div>
      <div>
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{value}</p>
      </div>
    </div>
  );
}

const DocIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);
const UploadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
    <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
  </svg>
);
const DownloadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export default Dashboard;
