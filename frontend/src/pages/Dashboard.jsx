import { useState } from "react";
import UploadSection from "../components/UploadSection";
import FileCard from "../components/FileCard";
import NotificationBell from "../components/NotificationBell";
import "./Dashboard.css";

function Dashboard() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="dashboard-header__brand">
          <div className="brand-logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
          <span className="brand-name">DocVault</span>
        </div>

        <nav className="dashboard-header__nav">
          <span className="nav-item nav-item--active">Dashboard</span>
          <span className="nav-item">Documents</span>
        </nav>

        <div className="dashboard-header__actions">
          <NotificationBell />
          <div className="avatar">AD</div>
        </div>
      </header>

      {/* Page Content */}
      <main className="dashboard-main">
        {/* Page Title */}
        <div className="page-title">
          <div>
            <h1 className="page-title__h">Document Management</h1>
            <p className="page-title__sub">Upload, manage, and download your PDF documents</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="stats-row">
          <StatCard icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          } label="Total Documents" value="—" color="blue" />
          <StatCard icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
              <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
            </svg>
          } label="Upload PDFs" value="Drag & Drop" color="green" />
          <StatCard icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          } label="Downloads" value="Available" color="purple" />
        </div>

        {/* Two-column layout */}
        <div className="dashboard-grid">
          {/* Upload Card */}
          <div className="dashboard-card">
            <div className="dashboard-card__header">
              <h2 className="dashboard-card__title">Upload Documents</h2>
              <p className="dashboard-card__sub">Select or drag PDF files to upload</p>
            </div>
            <div className="dashboard-card__body">
              <UploadSection onUploadComplete={() => setRefreshKey((k) => k + 1)} />
            </div>
          </div>

          {/* Quick Tips */}
          <div className="tips-card">
            <h3 className="tips-card__title">Upload Guidelines</h3>
            <ul className="tips-list">
              <li>
                <span className="tips-icon tips-icon--blue">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Only PDF files are accepted
              </li>
              <li>
                <span className="tips-icon tips-icon--blue">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Drag &amp; drop or click to browse
              </li>
              <li>
                <span className="tips-icon tips-icon--blue">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Upload multiple files at once
              </li>
              <li>
                <span className="tips-icon tips-icon--green">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Bulk uploads (&gt;3 files) run in background
              </li>
              <li>
                <span className="tips-icon tips-icon--green">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Real-time notifications on completion
              </li>
              <li>
                <span className="tips-icon tips-icon--green">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                </span>
                Download files anytime from the table
              </li>
            </ul>
          </div>
        </div>

        {/* Documents Table */}
        <FileCard refreshTrigger={refreshKey} />
      </main>

      <footer className="dashboard-footer">
        <span>© 2025 DocVault — Document Management System</span>
      </footer>
    </div>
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

export default Dashboard;
