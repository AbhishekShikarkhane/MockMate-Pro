import { storage } from "@/lib/storage";
import { SEED_NOTIFICATIONS } from "@/lib/mock-data";
import { authService } from "./authService";
import { NotificationItem } from "@/types";

function getNotifsKey(userId?: string): string {
  const user = authService.getCurrentUser();
  const uid = userId || user?.id || "user_demo_01";
  return uid === "user_demo_01" ? "user_notifications_demo" : `user_notifs_${uid}`;
}

export const notificationService = {
  getNotifications(): NotificationItem[] {
    const user = authService.getCurrentUser();
    const isDemo = !user || user.id === "user_demo_01" || user.email === "arjun.sharma@college.edu";
    const key = getNotifsKey(user?.id);

    if (isDemo) {
      return storage.get<NotificationItem[]>(key, SEED_NOTIFICATIONS);
    }

    // New/registered users start with an EMPTY notifications list (NO DEMO NOTIFICATIONS)
    return storage.get<NotificationItem[]>(key, []);
  },

  markAsRead(id: string): NotificationItem[] {
    const user = authService.getCurrentUser();
    const key = getNotifsKey(user?.id);
    const list = this.getNotifications().map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    storage.set(key, list);
    return list;
  },

  markAllAsRead(): NotificationItem[] {
    const user = authService.getCurrentUser();
    const key = getNotifsKey(user?.id);
    const list = this.getNotifications().map((n) => ({ ...n, read: true }));
    storage.set(key, list);
    return list;
  },

  deleteNotification(id: string): NotificationItem[] {
    const user = authService.getCurrentUser();
    const key = getNotifsKey(user?.id);
    const list = this.getNotifications().filter((n) => n.id !== id);
    storage.set(key, list);
    return list;
  },

  clearAll(): void {
    const user = authService.getCurrentUser();
    const key = getNotifsKey(user?.id);
    storage.set(key, []);
  },

  addNotification(item: Omit<NotificationItem, "id" | "createdAt">): NotificationItem {
    const user = authService.getCurrentUser();
    const targetUserId = item.userId || user?.id || "user_demo_01";
    const key = getNotifsKey(targetUserId);

    // Read target user's notifications
    const isDemo = targetUserId === "user_demo_01";
    const list = storage.get<NotificationItem[]>(key, isDemo ? SEED_NOTIFICATIONS : []);

    const newNotif: NotificationItem = {
      ...item,
      userId: targetUserId,
      id: `notif_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    list.unshift(newNotif);
    storage.set(key, list);
    return newNotif;
  },
};
