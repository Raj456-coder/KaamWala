"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  CheckCheck,
  Clock,
  Calendar,
  Info,
  Star,
  DollarSign,
  Megaphone,
  UserPlus,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { getNotifications, markAsRead, markAllAsRead } from "@/services/notificationService";
import { NotificationDoc, NotificationType } from "@/types/firestore";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

interface NotificationCenterProps {
  userId?: string;
  onNavigate?: () => void;
  className?: string;
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case "booking_created":
    case "booking_accepted":
    case "booking_rejected":
    case "booking_cancelled":
    case "booking_completed":
      return <Calendar className="w-4 h-4 text-primary" />;
    case "review_received":
      return <Star className="w-4 h-4 text-warning" />;
    case "subscription_updated":
      return <DollarSign className="w-4 h-4 text-success" />;
    case "membership_updated":
      return <UserPlus className="w-4 h-4 text-secondary" />;
    case "contact_unlocked":
      return <Bell className="w-4 h-4 text-primary" />;
    case "advertisement_updated":
      return <Megaphone className="w-4 h-4 text-warning" />;
    case "system":
      return <Info className="w-4 h-4 text-text-muted" />;
    default:
      return <Bell className="w-4 h-4 text-text-muted" />;
  }
}

function getNotificationLink(notification: NotificationDoc): string | undefined {
  if (notification?.relatedId) {
    switch (notification.type) {
      case "booking_created":
      case "booking_accepted":
      case "booking_rejected":
      case "booking_cancelled":
      case "booking_completed":
        return `/bookings/${notification.relatedId}`;
      case "review_received":
        return `/workers/${notification.relatedId}`;
      case "subscription_updated":
        return `/subscriptions`;
      case "membership_updated":
        return `/membership`;
      case "contact_unlocked":
        return `/billing`;
      case "advertisement_updated":
        return `/advertise`;
      default:
        return undefined;
    }
  }
  return undefined;
}

function formatNotificationDate(dateVal: unknown): string {
  if (!dateVal) return "";
  try {
    let date: Date;
    if (typeof (dateVal as { toDate?: () => Date })?.toDate === "function") {
      date = (dateVal as { toDate: () => Date }).toDate();
    } else if (dateVal instanceof Date) {
      date = dateVal;
    } else {
      date = new Date(dateVal as string | number);
    }
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function NotificationCenter({
  userId,
  onNavigate,
  className,
}: NotificationCenterProps) {
  const { user, loading: authLoading } = useAuth();
  const effectiveUserId = userId || user?.uid;

  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    // User Authentication Check
    if (!effectiveUserId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await getNotifications(effectiveUserId);
      if (result.error) {
        setError(result.error);
        setNotifications([]);
      } else {
        setNotifications(Array.isArray(result.notifications) ? result.notifications : []);
      }
    } catch {
      setError("Failed to load notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [effectiveUserId]);

  useEffect(() => {
    // User Authentication Check
    if (!user && !userId) {
      setLoading(false);
      return;
    }
    fetchNotifications();
  }, [user, userId, fetchNotifications]);

  const unreadCount = (notifications || []).filter((n) => !n?.read).length;

  const handleMarkAllAsRead = async () => {
    if (!effectiveUserId) return;
    const { error } = await markAllAsRead(effectiveUserId);
    if (!error) {
      setNotifications((prev) =>
        (prev || []).map((n) => ({ ...n, read: true }))
      );
    }
  };

  const handleMarkAsRead = async (id: string) => {
    const { error } = await markAsRead(id);
    if (!error) {
      setNotifications((prev) =>
        (prev || []).map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleNotificationClick = async (notification: NotificationDoc) => {
    if (!notification?.read && notification?.id) {
      await handleMarkAsRead(notification.id);
    }
    onNavigate?.();
  };

  // Unauthenticated fallback state
  if (!user && !userId && !authLoading) {
    return (
      <div className={cn("p-5 text-center", className)}>
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center mx-auto mb-3 text-text-muted">
          <Bell className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-text mb-1">Sign in for alerts</p>
        <p className="text-xs text-text-muted mb-4">Log in to view your notifications and updates.</p>
        <Link href="/login" onClick={() => onNavigate?.()}>
          <Button variant="primary" size="sm" className="w-full justify-center">
            Log In
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className={cn("p-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-700/60">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-text">Notifications</h3>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllAsRead}
            className="text-[11px] h-7 px-2 text-primary hover:text-primary-600"
          >
            <CheckCheck className="w-3.5 h-3.5 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-xl p-3 text-xs mb-3 flex items-center justify-between">
          <span>{error}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchNotifications}
            className="h-6 text-[11px] px-2 text-danger hover:bg-danger/10"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="space-y-2 py-1">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-16 bg-slate-100 dark:bg-slate-750/70 rounded-xl animate-pulse p-3 flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
                <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : !notifications || notifications.length === 0 ? (
        /* Graceful Empty state */
        <div className="text-center py-8 px-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-750 flex items-center justify-center mx-auto mb-3 text-text-muted">
            <Bell className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-text mb-1">No new notifications</p>
          <p className="text-xs text-text-muted">
            You&apos;re all caught up! Updates on bookings and activity will show here.
          </p>
        </div>
      ) : (
        /* Safe mapping over notifications data */
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          <AnimatePresence>
            {(notifications?.map((notification) => {
              if (!notification) return null;
              const link = getNotificationLink(notification);
              const content = (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  onClick={() => handleNotificationClick(notification)}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors text-left",
                    notification.read
                      ? "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-750"
                      : "bg-primary-50/60 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800 hover:bg-primary-50 dark:hover:bg-primary-950/70"
                  )}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={cn(
                          "text-xs font-semibold truncate",
                          notification.read ? "text-text-secondary" : "text-text"
                        )}
                      >
                        {notification.title}
                      </p>
                      {!notification.read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5 line-clamp-2 leading-relaxed">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-1 mt-1.5 text-[10px] text-text-muted">
                      <Clock className="w-3 h-3" />
                      <span>{formatNotificationDate(notification.createdAt)}</span>
                    </div>
                  </div>
                </motion.div>
              );

              if (link) {
                return (
                  <Link key={notification.id} href={link} className="block">
                    {content}
                  </Link>
                );
              }

              return <div key={notification.id}>{content}</div>;
            }) || [])}
          </AnimatePresence>
        </div>
      )}

      {/* Footer link to dedicated /notifications page */}
      <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-700/60 text-center">
        <Link
          href="/notifications"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-700 transition-colors py-1"
        >
          View all notifications
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
