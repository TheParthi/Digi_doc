import { useEffect, useRef } from "react";
import api from "../services/api";
import "./NotificationPanel.css";

const formatTime = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

function NotificationPanel({ notifications, onMarkRead, onMarkAllRead, onClose }) {
  const panelRef = useRef();

  useEffect(() => {
    const handler = (e) => {
      const wrap = panelRef.current?.closest(".notif-bell-wrap");
      if (wrap && !wrap.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const unread = notifications.filter((n) => !n.is_read).length;

  const typeIcon = (type) => {
    if (type === "success") return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    );
  };

  return (
    <div className="notif-panel" ref={panelRef}>
      <div className="notif-panel__header">
        <div>
          <span className="notif-panel__title">Notifications</span>
          {unread > 0 && <span className="notif-panel__badge">{unread} new</span>}
        </div>
        {unread > 0 && (
          <button className="notif-panel__mark-all" onClick={onMarkAllRead}>
            Mark all as read
          </button>
        )}
      </div>

      <div className="notif-panel__body">
        {notifications.length === 0 ? (
          <div className="notif-panel__empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 01-3.46 0" />
            </svg>
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`notif-item ${!n.is_read ? "notif-item--unread" : ""}`}
              onClick={() => !n.is_read && onMarkRead(n.id)}
            >
              <div className={`notif-item__icon notif-item__icon--${n.type}`}>
                {typeIcon(n.type)}
              </div>
              <div className="notif-item__content">
                <p className="notif-item__msg">{n.message}</p>
                <span className="notif-item__time">{formatTime(n.created_at)}</span>
              </div>
              {!n.is_read && <div className="notif-item__dot" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default NotificationPanel;
