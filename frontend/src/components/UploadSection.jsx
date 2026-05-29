import { useState, useRef, useCallback } from "react";
import api from "../services/api";
import Progressbar from "./Progressbar";
import "./UploadSection.css";

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const STATUS = { PENDING: "pending", UPLOADING: "uploading", COMPLETE: "complete", FAILED: "failed" };

function UploadSection({ onUploadComplete }) {
  const [fileItems, setFileItems] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);       // true when >3 files uploading
  const [bulkCount, setBulkCount] = useState(0);         // captured count before upload starts
  const [collapsed, setCollapsed] = useState(false);     // collapsible state during bulk
  const [error, setError] = useState("");
  const inputRef = useRef();

  const addFiles = (rawFiles) => {
    setError("");
    const all = Array.from(rawFiles);
    const pdfs = all.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    const invalid = all.length - pdfs.length;
    if (invalid > 0) setError(`${invalid} non-PDF file(s) ignored. Only PDF files are accepted.`);
    if (pdfs.length === 0) return;

    setFileItems((prev) => [
      ...prev,
      ...pdfs.map((file) => ({
        file,
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        status: STATUS.PENDING,
        progress: 0,
      })),
    ]);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const updateItem = (id, patch) =>
    setFileItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const uploadAll = async () => {
    const pending = fileItems.filter((i) => i.status === STATUS.PENDING);
    if (pending.length === 0) { setError("No pending files to upload."); return; }
    setError("");

    const isBulk = pending.length > 3;

    if (isBulk) {
      setBulkCount(pending.length);   // capture exact count NOW before any state changes
      setBulkMode(true);
      setCollapsed(false);            // start expanded, user can collapse
      pending.forEach((item) => updateItem(item.id, { status: STATUS.UPLOADING, progress: 0 }));

      const formData = new FormData();
      pending.forEach((item) => formData.append("files", item.file));

      try {
        await api.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (event) => {
            const pct = event.total ? Math.round((event.loaded * 100) / event.total) : 0;
            pending.forEach((item) => {
              updateItem(item.id, {
                progress: pct,
                status: pct < 100 ? STATUS.UPLOADING : STATUS.COMPLETE,
              });
            });
          },
        });
        pending.forEach((item) => updateItem(item.id, { status: STATUS.COMPLETE, progress: 100 }));
      } catch (err) {
        pending.forEach((item) => updateItem(item.id, { status: STATUS.FAILED, progress: 0 }));
        setError(err.response?.data?.error || "Bulk upload failed. Please try again.");
      } finally {
        setBulkMode(false);
        if (onUploadComplete) onUploadComplete();
      }
      return;
    }

    // Upload each file individually with its own progress callback.
    const results = await Promise.allSettled(
      pending.map((item) => {
        updateItem(item.id, { status: STATUS.UPLOADING, progress: 0 });

        const formData = new FormData();
        formData.append("files", item.file);

        return api
          .post("/upload", formData, {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (event) => {
              const pct = event.total ? Math.round((event.loaded * 100) / event.total) : 0;
              updateItem(item.id, {
                progress: pct,
                status: pct < 100 ? STATUS.UPLOADING : STATUS.COMPLETE,
              });
            },
          })
          .then((res) => { updateItem(item.id, { status: STATUS.COMPLETE, progress: 100 }); return res; })
          .catch((err) => { updateItem(item.id, { status: STATUS.FAILED, progress: 0 }); throw err; });
      })
    );

    setBulkMode(false);

    const failedCount = results.filter((r) => r.status === "rejected").length;
    if (failedCount > 0) {
      setError(`${failedCount} file(s) failed to upload. Others completed successfully.`);
    }

    if (onUploadComplete) onUploadComplete();
  };

  const removeItem = (id) => setFileItems((prev) => prev.filter((i) => i.id !== id));
  const clearAll = () => { setFileItems([]); setError(""); setBulkMode(false); setBulkCount(0); };

  const statusLabel = (s) =>
    ({ pending: "Pending", uploading: "Uploading", complete: "Complete", failed: "Failed" }[s]);

  const pendingCount = fileItems.filter((i) => i.status === STATUS.PENDING).length;
  const uploadingCount = fileItems.filter((i) => i.status === STATUS.UPLOADING).length;
  const completeCount = fileItems.filter((i) => i.status === STATUS.COMPLETE).length;

  return (
    <div className="upload-section">
      {/* Drop Zone */}
      <div
        className={`drop-zone ${dragging ? "drop-zone--active" : ""}`}
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onClick={() => inputRef.current.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current.click()}
        aria-label="Upload PDF files"
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => addFiles(e.target.files)}
        />
        <div className="drop-zone__icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <p className="drop-zone__title">Drag &amp; drop PDF files here</p>
        <p className="drop-zone__sub">or <span className="drop-zone__link">browse files</span> from your computer</p>
        <p className="drop-zone__hint">Supported format: PDF only</p>
      </div>

      {/* Error */}
      {error && <div className="upload-error">{error}</div>}

      {/* Bulk Banner (only when >3 files uploading) */}
      {bulkMode && (
        <div className="bulk-banner">
          <div className="bulk-banner__left">
            <span className="bulk-banner__spinner" />
            <div>
              <p className="bulk-banner__title">
                Upload in progress — processing {bulkCount} files in background.
              </p>
              <p className="bulk-banner__sub">
                {completeCount} of {bulkCount} complete
                {uploadingCount > 0 ? ` - ${uploadingCount} uploading` : ""}
              </p>
            </div>
          </div>
          <button
            className="bulk-banner__toggle"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand file list" : "Collapse file list"}
          >
            <svg
              width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
              style={{ transform: collapsed ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
            >
              <polyline points="18 15 12 9 6 15" />
            </svg>
            {collapsed ? "Show" : "Hide"}
          </button>
        </div>
      )}

      {/* File List */}
      {fileItems.length > 0 && (
        <div className="file-list">
          <div className="file-list__header">
            <span className="file-list__count">
              {fileItems.length} file{fileItems.length !== 1 ? "s" : ""}
              {bulkMode && <span className="file-list__bulk-tag">Bulk</span>}
            </span>
            <button className="btn-ghost btn-sm" onClick={clearAll}>Clear all</button>
          </div>

          {/* Collapsible body */}
          {!collapsed && (
            <div className="file-list__body">
              {fileItems.map((item) => (
                <div key={item.id} className={`file-item ${bulkMode ? "file-item--compact" : ""}`}>
                  <div className="file-item__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>
                  <div className="file-item__info">
                    <div className="file-item__row">
                      <span className="file-item__name">{item.file.name}</span>
                      <span className={`status-badge status-badge--${item.status}`}>
                        {statusLabel(item.status)}
                      </span>
                      {!bulkMode && (
                        <button
                          className="file-item__remove"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove file"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <div className="file-item__meta">
                      <span>{formatSize(item.file.size)}</span>
                      <span>PDF</span>
                      {(item.status === STATUS.UPLOADING || item.status === STATUS.COMPLETE) && (
                        <span className="file-item__pct">{item.progress}%</span>
                      )}
                    </div>
                    <Progressbar progress={item.progress} status={item.status} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Collapsed summary */}
          {collapsed && (
            <div className="file-list__collapsed-summary">
              <span>{completeCount} complete</span>
              {uploadingCount > 0 && <span>{uploadingCount} uploading...</span>}
              {fileItems.filter((i) => i.status === STATUS.FAILED).length > 0 && (
                <span className="summary--failed">
                  {fileItems.filter((i) => i.status === STATUS.FAILED).length} failed
                </span>
              )}
            </div>
          )}

          <div className="file-list__actions">
            <button
              className="btn-primary"
              onClick={uploadAll}
              disabled={pendingCount === 0 || bulkMode}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
                <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
              </svg>
              {bulkMode
                ? `Processing ${uploadingCount} file${uploadingCount !== 1 ? "s" : ""}...`
                : `Upload ${pendingCount} File${pendingCount !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UploadSection;
