"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import { getNotifications, markAsRead, markAllAsRead } from "@/services/notificationService";
import { NotificationDoc, NotificationType } from "@/types/firestore";
import { cn } from "@/lib/utils";
import Link from "next/link";

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case "booking_created":
    case "booking_accepted":
    case "booking_rejected":
    case "booking_cancelled":
    case "booking_completed":
      return <Calendar className="w-5 h-5 text-primary" />;
    case "review_received":
      return <Star className="w-5 h-5 text-warning" />;
    case "subscription_updated":
      return <DollarSign className="w-5 h-5 text-success" />;
    case "membership_updated":
      return <UserPlus className="w-5 h-5 text-secondary" />;
    case "contact_unlocked":
      return <Bell className="w-5 h-5 text-primary" />;
    case "advertisement_updated":
      return <Megaphone className="w-5 h-5 text-warning" />;
    case "system":
      return <Info className="w-5 h-5 text-text-muted" />;
    default:
      return <Bell className="w-5 h-5 text-text-muted" />;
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
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  // User Authentication Check
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/notifications");
    }
  }, [user, authLoading, router]);

  const fetchNotifications = useCallback(async () => {
    // User Authentication Check
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getNotifications(user.uid);
      if (result.error) {
        setError(result.error);
        setNotifications([]);
      } else {
        setNotifications(Array.isArray(result.notifications) ? result.notifications : []);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load notifications.";
      setError(msg);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
  }, [user, fetchNotifications]);

  const unreadCount = (notifications || []).filter((n) => !n?.read).length;

  const handleMarkAllAsRead = async () => {
    if (!user) return;
    const { error } = await markAllAsRead(user.uid);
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

  const filteredNotifications = (notifications || []).filter((n) => {
    if (filter === "unread") return !n?.read;
    return true;
  });

  return (
    <main className="min-h-screen bg-surface">
      <Navbar />

      <div className="pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link & Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-primary transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black font-heading text-text">
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <Badge variant="primary">
                    {unreadCount} unread
                  </Badge>
                )}
              </div>
              <p className="text-sm text-text-secondary mt-1">
                Stay updated with your service bookings, messages, and platform activity.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchNotifications}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                isLoading={loading}
              >
                Refresh
              </Button>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  leftIcon={<CheckCheck className="w-4 h-4" />}
                >
                  Mark all read
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mb-6 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setFilter("all")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all",
              filter === "all"
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:text-text hover:bg-slate-100 dark:hover:bg-slate-800"
            )}
          >
            All ({(notifications || []).length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all",
              filter === "unread"
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:text-text hover:bg-slate-100 dark:hover:bg-slate-800"
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={fetchNotifications} className="text-danger hover:bg-danger/15">
              Retry
            </Button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/80 animate-pulse p-4 flex items-center gap-4"
              >
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-700 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : !filteredNotifications || filteredNotifications.length === 0 ? (
          /* Graceful Empty State */
          <div className="text-center py-16 px-4 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
              <Bell className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-text mb-1">
              No new notifications
            </h3>
            <p className="text-xs sm:text-sm text-text-muted max-w-sm mx-auto mb-6">
              {filter === "unread"
                ? "You have no unread notifications. All caught up!"
                : "You don't have any notifications yet. When you receive bookings, job alerts, or updates, they will appear here."}
            </p>
            <Link href="/services">
              <Button variant="primary" size="sm">
                Explore Services
              </Button>
            </Link>
          </div>
        ) : (
          /* Safe Data Rendering with Optional Chaining & Fallback Array */
          <div className="space-y-3">
            <AnimatePresence>
              {(filteredNotifications?.map((notification) => {
                if (!notification) return null;
                const link = getNotificationLink(notification);
                const card = (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    onClick={() => {
                      if (!notification.read && notification.id) {
                        handleMarkAsRead(notification.id);
                      }
                    }}
                    className={cn(
                      "p-4 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-start gap-3.5 sm:gap-4 shadow-sm",
                      notification.read
                        ? "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        : "bg-primary-50/50 dark:bg-primary-950/30 border-primary-200 dark:border-primary-800/80 hover:border-primary-300"
                    )}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-750 border border-slate-200 dark:border-slate-700 flex items-center justify-center flex-shrink-0 shadow-xs">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className={cn(
                            "text-sm font-semibold truncate",
                            notification.read ? "text-text-secondary" : "text-text"
                          )}
                        >
                          {notification.title}
                        </h4>
                        {!notification.read && (
                          <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-text-muted mt-1 leading-relaxed">
                        {notification.message}
                      </p>

                      <div className="flex items-center gap-3 mt-3 text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatNotificationDate(notification.createdAt)}
                        </span>
                        {notification.read && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-text-muted/80">
                            <CheckCircle2 className="w-3 h-3 text-success" />
                            Read
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );

                if (link) {
                  return (
                    <Link key={notification.id} href={link} className="block">
                      {card}
                    </Link>
                  );
                }

                return <div key={notification.id}>{card}</div>;
              }) || [])}
            </AnimatePresence>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
