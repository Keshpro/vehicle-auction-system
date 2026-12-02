
const API_URL = "http://localhost:5000/api/notifications";

export interface Notification {
  notificationId: number;
  userId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

// Get all notifications
export async function getNotifications(
  unreadOnly = false
): Promise<Notification[]> {
  const response = await fetch(
    `${API_URL}?unreadOnly=${unreadOnly}`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to load notifications.");
  }

  return response.json();
}

// Get unread notification count
export async function getUnreadCount(): Promise<number> {
  const response = await fetch(`${API_URL}/unread-count`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to load unread count.");
  }

  const result: UnreadCountResponse = await response.json();

  return result.unreadCount;
}

// Mark notification as read
export async function markAsRead(
  notificationId: number
): Promise<void> {
  const response = await fetch(
    `${API_URL}/${notificationId}/read`,
    {
      method: "PUT",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to mark notification as read.");
  }
}
