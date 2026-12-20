import React, { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState, LoadError, LoadingState } from "./AsyncState";
import { apiRequest } from "../services/api";
import "../styles/notifications.css";

const POLL_INTERVAL_MS = 60 * 1000;

const BellIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const relativeTime = (isoDate) => {
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.round((then - Date.now()) / 1000);
  const units = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(Math.round(seconds / size), unit);
    }
  }
  return "just now";
};

/**
 * Header bell backed by GET /notifications: unread badge, dropdown list,
 * mark-one / mark-all read. Polls every minute while mounted.
 */
const NotificationBell = ({ className = "supplier-icon-btn" }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const wrapRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiRequest("/notifications?limit=20");
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount) || 0);
      setLoadError("");
    } catch (err) {
      setLoadError(err?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications();
  };

  const retry = () => {
    setLoading(true);
    setLoadError("");
    loadNotifications();
  };

  const markRead = async (notification) => {
    if (notification.readAt) return;
    try {
      const data = await apiRequest(`/notifications/${notification._id}/read`, {
        method: "PATCH",
      });
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notification._id ? data.notification : item,
        ),
      );
      setUnreadCount(Number(data.unreadCount) || 0);
    } catch {
      // Leave it unread; the next poll will resync.
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => (item.readAt ? item : { ...item, readAt: now })),
      );
      setUnreadCount(0);
    } catch (err) {
      setLoadError(err?.message || "Could not mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const badge = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`${className} notif-bell`}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-haspopup="true"
        aria-expanded={open}
        onClick={toggleOpen}
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="notif-panel__header">
            <h2>Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-panel__mark-all"
                onClick={markAllRead}
                disabled={markingAll}
              >
                {markingAll ? "Marking…" : "Mark all read"}
              </button>
            )}
          </div>

          <div className="notif-panel__body">
            {loading ? (
              <LoadingState label="Loading notifications…" />
            ) : loadError && notifications.length === 0 ? (
              <LoadError message={loadError} onRetry={retry} />
            ) : notifications.length === 0 ? (
              <EmptyState>You&apos;re all caught up.</EmptyState>
            ) : (
              <ul className="notif-list">
                {notifications.map((item) => (
                  <li key={item._id}>
                    <button
                      type="button"
                      className={`notif-item${item.readAt ? "" : " notif-item--unread"}`}
                      onClick={() => markRead(item)}
                    >
                      <span className="notif-item__title">{item.title}</span>
                      {item.message && (
                        <span className="notif-item__message">
                          {item.message}
                        </span>
                      )}
                      <span className="notif-item__time">
                        {relativeTime(item.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
