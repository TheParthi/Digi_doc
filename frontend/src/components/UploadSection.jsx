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
  const [bulkBanner, setBulkBanner] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef();

  const addFiles = (rawFiles) => {
    setError("");
    const pdfs = Array.from(rawFiles).filter((f) => {
      const valid =
        f.type === "application/pdf" ||
        f.name.toLowerCase().endsWith(".pdf");
      return valid;
    });

    const invalid = Array.from(rawFiles).length - pdfs.length;
    if (invalid > 0) setError(`${invalid} non-PDF file(s) were ignored. Only PDF files are accepted.`);
    if (pdfs.length === 0) return;

    const items = pdfs.map((file) => ({
      file,
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      status: STATUS.PENDING,
      progress: 0,
    }));
    setFileItems((prev) => [...prev, ...items]);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const updateItem = (id, patch) =>
    setFileItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const uploadAll = async () => {
    const pending = fileItems.filter((i) => i.status === STATUS.PENDING);
    if (pending.length === 0) {
      setError("No pending files to upload.");
      return;
    }
    setError("");

    if (pending.length > 3) setBulkBanner(true);

    const formData = new FormData();
    pending.forEach((item) => formData.append("files", item.file));

    // Mark all as uploading
    pending.forEach((item) => updateItem(item.id, { status: STATUS.UPLOADING, progress: 0 }));

    try {
      await api.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (event) => {
          const pct = event.total ? Math.round((event.loaded * 100) / event.total) : 0;
          pending.forEach((item) =>
            updateItem(item.id, {
              progress: pct,
              status: pct < 100 ? STATUS.UPLOADING : STATUS.COMPLETE,
            })
          );
        },
      });

      pending.forEach((item) => updateItem(item.id, { status: STATUS.COMPLETE, progress: 100 }));
      setBulkBanner(false);
      if (onUploadComplete) onUploadComplete();
    } catch (err) {
      const msg = err.response?.data?.error || "Upload failed. Please try again.";
      setError(msg);
      pending.forEach((item) => updateItem(item.id, { status: STATUS.FAILED, progress: 0 }));
      setBulkBanner(false);
    }
  };

  const removeItem = (id) => setFileItems((prev) => prev.filter((i) => i.id !== id));
  const clearAll = () => { setFileItems([]); setError(""); setBulkBanner(false); };

  const statusLabel = (s) =>
    ({ pending: "Pending", uploading: "Uploading", complete: "Complete", failed: "Failed" }[s]);

  return (
    <div className="upload-section">
      {/* Drop Zone */}
      <div
        className={`drop-zone ${dragging ? "drop-zone--active" : ""}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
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

      {/* Bulk Banner */}
      {bulkBanner && (
        <div className="bulk-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          Upload in progress — processing {fileItems.filter(i => i.status === STATUS.UPLOADING).length} files in background.
        </div>
      )}

      {/* File List */}
      {fileItems.length > 0 && (
        <div className="file-list">
          <div className="file-list__header">
            <span className="file-list__count">{fileItems.length} file{fileItems.length !== 1 ? "s" : ""} selected</span>
            <button className="btn-ghost btn-sm" onClick={clearAll}>Clear all</button>
          </div>

          {fileItems.map((item) => (
            <div key={item.id} className="file-item">
              <div className="file-item__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <div className="file-item__info">
                <div className="file-item__row">
                  <span className="file-item__name">{item.file.name}</span>
                  <span className={`status-badge status-badge--${item.status}`}>{statusLabel(item.status)}</span>
                  <button className="file-item__remove" onClick={() => removeItem(item.id)} aria-label="Remove file">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
                <div className="file-item__meta">
                  <span>{formatSize(item.file.size)}</span>
                  <span>PDF</span>
                  {item.status === STATUS.UPLOADING && <span>{item.progress}%</span>}
                </div>
                <Progressbar progress={item.progress} status={item.status} />
              </div>
            </div>
          ))}

          <div className="file-list__actions">
            <button
              className="btn-primary"
              onClick={uploadAll}
              disabled={fileItems.every((i) => i.status !== STATUS.PENDING)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
                <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
              </svg>
              Upload {fileItems.filter((i) => i.status === STATUS.PENDING).length} File{fileItems.filter((i) => i.status === STATUS.PENDING).length !== 1 ? "s" : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UploadSection;
