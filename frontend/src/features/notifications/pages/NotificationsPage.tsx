
import { useEffect, useState } from "react";
import NotificationList from "../components/NotificationList";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  type Notification,
} from "../services/notificationService";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    try {
      setLoading(true);
      setError("");

      const [notificationData, count] = await Promise.all([
        getNotifications(),
        getUnreadCount(),
      ]);

      setNotifications(notificationData);
      setUnreadCount(count);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkAsRead(id: number) {
    try {
      await markAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.notificationId === id
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update notification."
      );
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Stay updated with your auction activities.
          </p>
        </div>

        <div className="rounded-lg bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
          {unreadCount} Unread
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-gray-500">
          Loading notifications...
        </p>
      ) : (
        <NotificationList
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
        />
      )}
    </div>
  );
}
