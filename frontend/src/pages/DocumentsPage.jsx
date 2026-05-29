import { useState, useEffect, useRef, useCallback } from "react";
import { NavLink } from "react-router-dom";
import api, { API_ORIGIN } from "../services/api";
import NotificationBell from "../components/NotificationBell";
import Toast from "../components/Toast";
import socket from "../services/socket";
import "./DocumentsPage.css";

const formatSize = (bytes) => {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const statusLabel = (s) =>
  ({ pending: "Pending", uploading: "Uploading", complete: "Complete", failed: "Failed" }[s] || s);

function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [toasts, setToasts] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [replacingId, setReplacingId] = useState(null);
  const replaceInputRef = useRef();
  const replaceTargetId = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = (message, type = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type, created_at: new Date().toISOString() }]);
  };

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/documents");
      setDocuments(res.data);
      setError("");
    } catch {
      setError("Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.get("/documents")
      .then((res) => {
        if (cancelled) return;
        setDocuments(res.data);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load documents.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    const handler = (notif) => {
      setToasts((prev) => [...prev, { ...notif, id: notif.id ?? Date.now() }]);
    };
    socket.on("notification", handler);
    return () => {
      cancelled = true;
      socket.off("notification", handler);
    };
  }, []);

  const handleDownload = (id, fileName) => {
    const link = document.createElement("a");
    link.href = `${API_ORIGIN}/api/documents/${id}/download`;
    link.download = fileName;
    link.click();
  };

  const handleDelete = async (id, fileName) => {
    if (!window.confirm(`Delete "${fileName}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      addToast(`"${fileName}" deleted successfully.`, "success");
    } catch {
      addToast("Failed to delete document.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const triggerReplace = (id) => {
    replaceTargetId.current = id;
    replaceInputRef.current.value = "";
    replaceInputRef.current.click();
  };

  const handleReplaceFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const id = replaceTargetId.current;
    setReplacingId(id);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.put(`/documents/${id}/replace`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? res.data.document : d))
      );
      addToast(`Document replaced with "${file.name}".`, "success");
    } catch (err) {
      addToast(err.response?.data?.error || "Replace failed.", "error");
    } finally {
      setReplacingId(null);
      replaceTargetId.current = null;
    }
  };

  const filtered = documents.filter((d) =>
    d.file_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="docs-page">
      {/* Shared Header */}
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
            {documents.length > 0 && (
              <span className="nav-count">{documents.length}</span>
            )}
          </NavLink>
        </nav>

        <div className="dashboard-header__actions">
          <NotificationBell />
          <div className="avatar">AD</div>
        </div>
      </header>

      <main className="docs-main">
        {/* Page Title */}
        <div className="page-title">
          <div>
            <h1 className="page-title__h">All Documents</h1>
            <p className="page-title__sub">{documents.length} document{documents.length !== 1 ? "s" : ""} stored</p>
          </div>
          <button className="btn-outline-sm" onClick={fetchDocuments}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Search */}
        <div className="docs-search-wrap">
          <svg className="docs-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            className="docs-search"
            type="text"
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="docs-search-clear" onClick={() => setSearch("")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Error */}
        {error && <div className="docs-error">{error}</div>}

        {/* Table */}
        <div className="doc-table-card">
          <div className="doc-table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>File Size</th>
                  <th>Upload Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="doc-table__empty">
                    <span className="table-spinner" /> Loading documents...
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={5} className="doc-table__empty">
                    {search ? `No documents matching "${search}"` : "No documents uploaded yet."}
                  </td></tr>
                ) : (
                  filtered.map((doc) => (
                    <tr key={doc.id} className={deletingId === doc.id ? "row--deleting" : ""}>
                      <td>
                        <div className="doc-name-cell">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                          <span title={doc.file_name}>{doc.file_name}</span>
                        </div>
                      </td>
                      <td>{formatSize(doc.file_size)}</td>
                      <td>{formatDate(doc.upload_date)}</td>
                      <td>
                        <span className={`status-pill status-pill--${doc.status}`}>
                          {statusLabel(doc.status)}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          {/* Download */}
                          <button
                            className="action-btn action-btn--download"
                            onClick={() => handleDownload(doc.id, doc.file_name)}
                            title="Download"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            Download
                          </button>

                          {/* Replace */}
                          <button
                            className="action-btn action-btn--replace"
                            onClick={() => triggerReplace(doc.id)}
                            disabled={replacingId === doc.id}
                            title="Replace with new PDF"
                          >
                            {replacingId === doc.id ? (
                              <span className="btn-spinner" />
                            ) : (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="23 4 23 10 17 10" />
                                <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
                              </svg>
                            )}
                            Replace
                          </button>

                          {/* Delete */}
                          <button
                            className="action-btn action-btn--delete"
                            onClick={() => handleDelete(doc.id, doc.file_name)}
                            disabled={deletingId === doc.id}
                            title="Delete document"
                          >
                            {deletingId === doc.id ? (
                              <span className="btn-spinner" />
                            ) : (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                                <path d="M10 11v6M14 11v6" />
                                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                              </svg>
                            )}
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <footer className="dashboard-footer">
        <span>(c) 2025 DocVault - Document Management System</span>
      </footer>

      {/* Hidden replace file input */}
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: "none" }}
        onChange={handleReplaceFileChange}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default DocumentsPage;
