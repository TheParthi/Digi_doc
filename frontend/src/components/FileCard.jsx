import { useCallback, useEffect, useState } from "react";
import api, { API_ORIGIN } from "../services/api";
import "./FileCard.css";

const PAGE_SIZE = 5;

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

function FileCard({ refreshTrigger }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/documents");
      setDocuments(res.data);
      setPage(1);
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
        setPage(1);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load documents.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger]);

  const handleDownload = (id, fileName) => {
    const link = document.createElement("a");
    link.href = `${API_ORIGIN}/api/documents/${id}/download`;
    link.download = fileName;
    link.click();
  };

  const statusLabel = (s) =>
    ({ pending: "Pending", uploading: "Uploading", complete: "Complete", failed: "Failed" }[s] || s);

  const totalPages = Math.max(1, Math.ceil(documents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleDocuments = documents.slice(startIndex, startIndex + PAGE_SIZE);
  const firstVisible = documents.length === 0 ? 0 : startIndex + 1;
  const lastVisible = Math.min(startIndex + PAGE_SIZE, documents.length);

  return (
    <div className="doc-table-card">
      <div className="doc-table-card__header">
        <div>
          <h2 className="doc-table-card__title">Documents</h2>
          <p className="doc-table-card__sub">{documents.length} file{documents.length !== 1 ? "s" : ""} stored</p>
        </div>
        <button className="btn-outline-sm" onClick={fetchDocuments}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
          Refresh
        </button>
      </div>

      {error && <div className="doc-table-error">{error}</div>}

      <div className="doc-table-wrap">
        <table className="doc-table">
          <thead>
            <tr>
              <th>File Name</th>
              <th>File Size</th>
              <th>Upload Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="doc-table__empty">Loading documents...</td></tr>
            ) : documents.length === 0 ? (
              <tr><td colSpan={5} className="doc-table__empty">No documents uploaded yet.</td></tr>
            ) : (
              visibleDocuments.map((doc) => (
                <tr key={doc.id}>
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
                    <button
                      className="btn-download"
                      onClick={() => handleDownload(doc.id, doc.file_name)}
                      title="Download file"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Download
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && documents.length > PAGE_SIZE && (
        <div className="doc-pagination">
          <span className="doc-pagination__summary">
            Showing {firstVisible}-{lastVisible} of {documents.length}
          </span>
          <div className="doc-pagination__controls">
            <button
              className="doc-page-btn"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </button>
            <span className="doc-pagination__page">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="doc-page-btn"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default FileCard;
