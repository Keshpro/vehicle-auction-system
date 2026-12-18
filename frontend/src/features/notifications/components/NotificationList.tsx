
import type { Notification } from "../services/notificationService";

interface NotificationListProps {
  notifications: Notification[];
  onMarkAsRead: (id: number) => void;
}

export default function NotificationList({
  notifications,
  onMarkAsRead,
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <div className="rounded-lg border bg-white p-8 text-center">
        <p className="text-gray-500">
          No notifications available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification) => (
        <div
          key={notification.notificationId}
          className={`rounded-lg border p-4 shadow-sm ${
            notification.isRead
              ? "bg-white"
              : "border-blue-200 bg-blue-50"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">
                {notification.title}
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                {notification.message}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                {new Date(notification.createdAt).toLocaleString()}
              </p>
            </div>

            {!notification.isRead && (
              <button
                type="button"
                onClick={() =>
                  onMarkAsRead(notification.notificationId)
                }
                className="shrink-0 rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Mark as read
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
