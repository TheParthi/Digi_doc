import { useEffect, useRef } from "react";
import "./NotificationPanel.css";

const formatTime = (dateStr) => {
  if (!dateStr) return { relative: "", absolute: "" };
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d) / 1000);
  const relative =
    diff < 60    ? "Just now"
    : diff < 3600  ? `${Math.floor(diff / 60)}m ago`
    : diff < 86400 ? `${Math.floor(diff / 3600)}h ago`
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const absolute = d.toLocaleString("en-US", {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
  return { relative, absolute };
};

const typeIcon = (type) => {
  if (type === "success") return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
  if (type === "error") return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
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
          notifications.map((n) => {
            const { relative, absolute } = formatTime(n.created_at);
            return (
              <div
                key={n.id}
                className={`notif-item ${!n.is_read ? "notif-item--unread" : ""}`}
                onClick={() => !n.is_read && onMarkRead(n.id)}
                title={n.is_read ? "" : "Click to mark as read"}
              >
                <div className={`notif-item__icon notif-item__icon--${n.type}`}>
                  {typeIcon(n.type)}
                </div>
                <div className="notif-item__content">
                  <p className="notif-item__msg">{n.message}</p>
                  <span className="notif-item__time" title={absolute}>
                    {relative} · {absolute}
                  </span>
                </div>
                {!n.is_read && <div className="notif-item__dot" />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default NotificationPanel;
