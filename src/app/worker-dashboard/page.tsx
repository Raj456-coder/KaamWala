"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  DollarSign,
  User,
  Bell,
  TrendingUp,
  Star,
  RefreshCw,
  Zap,
  ShieldCheck,
  Radio,
  KeyRound,
  AlertTriangle,
  ExternalLink,
  Navigation,
} from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { WorkerCardSkeleton } from "@/components/ui/LoadingSkeleton";
import BookingStatusBadge from "@/components/booking/BookingStatusBadge";
import { useAuth } from "@/hooks/useAuth";
import {
  getBookingsByWorker,
  updateBookingStatus,
  getBroadcastBookingsForWorker,
  subscribeToWorkerBroadcastAlerts,
  acceptBroadcastBooking,
  verifyBookingOtp,
} from "@/services/bookingService";
import {
  getWorkerById,
  updateWorkerAvailability,
  updateWorkerLocation,
} from "@/services/firestoreService";
import NewJobAlertModal from "@/components/booking/NewJobAlertModal";
import { getSubscriptionByUserId, hasActiveWorkerSubscription, getTrialDaysRemaining } from "@/services/monetizationService";
import { SubscriptionWithId } from "@/types/monetization";
import { createNotification } from "@/services/notificationService";
import { BookingDoc, WorkerDoc, NotificationType } from "@/types/firestore";
import { cn, formatCurrency } from "@/lib/utils";
import Link from "next/link";

function BookingCard({
  booking,
  actions,
  showEarnings = false,
}: {
  booking: BookingDoc;
  actions?: React.ReactNode;
  showEarnings?: boolean;
}) {
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h4 className="font-semibold text-text truncate">{booking.service}</h4>
            <BookingStatusBadge status={booking.status} />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
            {booking.customerName && (
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {booking.customerName}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(booking.date)}
            </span>
            {booking.time && (
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {booking.time}
              </span>
            )}
            {booking.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {booking.address}
              </span>
            )}
            {showEarnings && booking.earnings !== undefined && (
              <span className="flex items-center gap-1.5 text-success font-medium">
                <DollarSign className="w-3.5 h-3.5" />
                {formatCurrency(booking.earnings)}
              </span>
            )}
          </div>

          {booking.description && (
            <p className="text-sm text-text-muted mt-2 line-clamp-2">{booking.description}</p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>
        )}
      </div>
    </motion.div>
  );
}

export default function WorkerDashboard() {
  const router = useRouter();
  const { user, loading: authLoading, role } = useAuth();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [worker, setWorker] = useState<WorkerDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionWithId | null>(null);
  const [broadcasts, setBroadcasts] = useState<BookingDoc[]>([]);
  const [activeAlertBooking, setActiveAlertBooking] = useState<BookingDoc | null>(null);
  const [declinedBroadcastIds, setDeclinedBroadcastIds] = useState<Set<string>>(new Set());
  const [updatingGps, setUpdatingGps] = useState(false);
  const [gpsSuccessMessage, setGpsSuccessMessage] = useState<string | null>(null);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});
  const [otpSuccesses, setOtpSuccesses] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && role === "customer") {
      router.push("/customer-dashboard");
    }
  }, [user, role, router]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [bookingsResult, workerResult, subscriptionResult] = await Promise.all([
        getBookingsByWorker(user.uid),
        getWorkerById(user.uid),
        getSubscriptionByUserId(user.uid),
      ]);

      let currentWorker: WorkerDoc | null = null;
      if (workerResult.error) {
        setWorker(null);
      } else if (workerResult.worker) {
        currentWorker = workerResult.worker;
        setWorker(workerResult.worker);
      }

      if (bookingsResult.error) {
        setError(bookingsResult.error);
      } else {
        setBookings(bookingsResult.bookings);
      }

      if (subscriptionResult.subscription) {
        setSubscription(subscriptionResult.subscription);
      }

      // Query 5km broadcast bookings matching worker's profession / category
      const category = currentWorker?.professionalInfo?.category || currentWorker?.professionalInfo?.profession;
      const coords =
        currentWorker?.serviceArea?.latitude && currentWorker?.serviceArea?.longitude
          ? {
              latitude: currentWorker.serviceArea.latitude,
              longitude: currentWorker.serviceArea.longitude,
            }
          : undefined;

      const broadcastRes = await getBroadcastBookingsForWorker(user.uid, category, coords);
      if (!broadcastRes.error) {
        setBroadcasts(broadcastRes.bookings.filter((b) => b.workerId !== user.uid));
      }
    } catch {
      setError("Failed to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && role !== "customer") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
    }
  }, [user, role, fetchData]);

  // Task 3: Real-Time UI Alerts Listener
  useEffect(() => {
    if (!user || role === "customer" || !worker) return;

    const category = worker.professionalInfo?.category || worker.professionalInfo?.profession;
    const coords =
      worker.lat && worker.lng
        ? { latitude: worker.lat, longitude: worker.lng }
        : worker.serviceArea?.latitude && worker.serviceArea?.longitude
        ? { latitude: worker.serviceArea.latitude, longitude: worker.serviceArea.longitude }
        : undefined;

    const unsubscribe = subscribeToWorkerBroadcastAlerts(
      user.uid,
      category,
      coords,
      (activeAlerts) => {
        // Exclude bookings already declined or accepted in this session
        const availableAlerts = activeAlerts.filter(
          (b) => !declinedBroadcastIds.has(b.id) && b.workerId !== user.uid
        );

        setBroadcasts(availableAlerts);

        // Pop up the top active alert modal if not already viewing one
        if (availableAlerts.length > 0) {
          setActiveAlertBooking((curr) => {
            if (curr && availableAlerts.some((b) => b.id === curr.id)) {
              return curr;
            }
            return availableAlerts[0];
          });
        } else {
          setActiveAlertBooking(null);
        }
      }
    );

    return () => unsubscribe();
  }, [user, role, worker, declinedBroadcastIds]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const acceptedBookings = bookings.filter((b) => b.status === "accepted");
  const completedBookings = bookings.filter((b) => b.status === "completed");
  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");
  const inProgressBookings = bookings.filter((b) => b.status === "in-progress");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const totalEarnings = completedBookings.reduce(
    (sum, b) => sum + (b.earnings || b.totalAmount || 0),
    0
  );

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthlyEarnings = completedBookings
    .filter((b) => {
      const bookingDate = b.updatedAt || b.createdAt;
      return (
        bookingDate.getMonth() === currentMonth &&
        bookingDate.getFullYear() === currentYear
      );
    })
    .reduce((sum, b) => sum + (b.earnings || b.totalAmount || 0), 0);

  const pendingPayments = acceptedBookings.reduce(
    (sum, b) => sum + (b.earnings || b.totalAmount || 0),
    0
  ) + inProgressBookings.reduce(
    (sum, b) => sum + (b.earnings || b.totalAmount || 0),
    0
  ) + confirmedBookings.reduce(
    (sum, b) => sum + (b.earnings || b.totalAmount || 0),
    0
  );

  const bookingStats = {
    total: bookings.length,
    pending: pendingBookings.length,
    accepted: acceptedBookings.length,
    completed: completedBookings.length,
    cancelled: cancelledBookings.length,
  };

  const profileFields = worker
    ? [
        !!worker.personalInfo?.fullName,
        !!worker.personalInfo?.phone,
        !!worker.personalInfo?.address,
        !!worker.professionalInfo?.profession,
        !!worker.professionalInfo?.description,
        worker.professionalInfo?.skills && worker.professionalInfo.skills.length > 0,
        worker.professionalInfo?.languages && worker.professionalInfo.languages.length > 0,
        !!worker.serviceArea?.city,
        !!worker.serviceArea?.state,
        !!worker.serviceArea?.pincode,
        !!worker.documents?.profilePhoto,
        !!worker.documents?.aadhaar,
      ]
    : [];

  const filledFields = profileFields.filter(Boolean).length;
  const profileCompletion = profileFields.length > 0 ? Math.round((filledFields / profileFields.length) * 100) : 0;

  const handleStatusUpdate = async (
    bookingId: string,
    status: BookingDoc["status"],
    customerId: string
  ) => {
    setActionLoading(bookingId);
    setError(null);
    try {
      const { error } = await updateBookingStatus(bookingId, status);
      if (error) {
        setError(error);
        setActionLoading(null);
        return;
      }

      const titles: Record<string, string> = {
        accepted: "Booking accepted",
        rejected: "Booking declined",
        completed: "Job completed",
      };
      const messages: Record<string, string> = {
        accepted: "Your booking has been accepted by the worker.",
        rejected: "Your booking request has been declined.",
        completed: "Your job has been marked as completed.",
      };
      const notificationTypes: Record<string, string> = {
        accepted: "booking_accepted",
        rejected: "booking_rejected",
        completed: "booking_completed",
      };

      await createNotification(
        customerId,
        (notificationTypes[status] as NotificationType) || "system",
        titles[status] || "Booking Updated",
        messages[status] || "Your booking status has been updated.",
        bookingId
      );

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
    } catch {
      setError("Failed to update booking.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleAcceptBroadcast = async (broadcastBooking: BookingDoc): Promise<{ success: boolean; error: string | null }> => {
    if (!user || actionLoading) return { success: false, error: "Please wait" };
    setActionLoading(broadcastBooking.id);
    const workerName = worker?.personalInfo?.fullName || user.displayName || "Worker";
    const workerPhoto = worker?.documents?.profilePhoto;
    const workerImage =
      typeof workerPhoto === "string"
        ? workerPhoto
        : typeof workerPhoto === "object" && workerPhoto !== null && "url" in workerPhoto
        ? (workerPhoto as { url: string }).url
        : user.photoURL || "";

    const res = await acceptBroadcastBooking(broadcastBooking.id, user.uid, workerName, workerImage);
    setActionLoading(null);

    if (res.error) {
      setError(res.error);
      return { success: false, error: res.error };
    } else {
      setActiveAlertBooking(null);
      setBroadcasts((prev) => prev.filter((b) => b.id !== broadcastBooking.id));
      fetchData();
      return { success: true, error: null };
    }
  };

  const handleDeclineBroadcast = (bookingId: string) => {
    setDeclinedBroadcastIds((prev) => new Set(prev).add(bookingId));
    setBroadcasts((prev) => prev.filter((b) => b.id !== bookingId));
    if (activeAlertBooking?.id === bookingId) {
      setActiveAlertBooking(null);
    }
  };

  const handleUpdateLiveGps = () => {
    if (!user || !navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setUpdatingGps(true);
    setGpsSuccessMessage(null);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const { error: locErr, geohash } = await updateWorkerLocation(user.uid, {
            latitude: lat,
            longitude: lng,
          });

          if (locErr) {
            setError(locErr);
          } else {
            setGpsSuccessMessage(
              `Live GPS & 5km geofence updated (Geohash: ${geohash?.slice(0, 7)}...)`
            );
            setWorker((prev) =>
              prev
                ? {
                    ...prev,
                    lat,
                    lng,
                    geohash,
                    serviceArea: {
                      ...prev.serviceArea,
                      latitude: lat,
                      longitude: lng,
                      lat,
                      lng,
                      geohash,
                    },
                  }
                : prev
            );
            setTimeout(() => setGpsSuccessMessage(null), 6000);
          }
        } catch {
          setError("Failed to save live location.");
        } finally {
          setUpdatingGps(false);
        }
      },
      (err) => {
        setError(`GPS error: ${err.message}. Please allow location access in your browser.`);
        setUpdatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleVerifyInlineOtp = async (bookingId: string) => {
    if (!user || actionLoading) return;
    const entered = (otpInputs[bookingId] || "").trim();
    if (entered.length !== 4) {
      setOtpErrors((prev) => ({
        ...prev,
        [bookingId]: "Please enter the 4-digit OTP provided by the customer.",
      }));
      return;
    }

    setActionLoading(bookingId);
    setOtpErrors((prev) => ({ ...prev, [bookingId]: "" }));
    setOtpSuccesses((prev) => ({ ...prev, [bookingId]: "" }));

    const res = await verifyBookingOtp(bookingId, entered, user.uid);
    if (res.error) {
      setOtpErrors((prev) => ({ ...prev, [bookingId]: res.error || "Failed to verify OTP." }));
    } else {
      setOtpSuccesses((prev) => ({ ...prev, [bookingId]: "OTP Verified! Service is in progress." }));
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "in-progress" } : b))
      );
    }
    setActionLoading(null);
  };

  const handleToggleAvailability = async () => {
    if (!worker) return;
    const newStatus = !worker.isAvailable;
    setError(null);
    try {
      const { error } = await updateWorkerAvailability(worker.uid, newStatus);
      if (error) {
        setError(error);
        return;
      }
      setWorker((prev) => (prev ? { ...prev, isAvailable: newStatus } : prev));
    } catch {
      setError("Failed to update availability.");
    }
  };

  if (authLoading || loading) {
    return (
      <main className="min-h-screen bg-surface">
        <Navbar />
        <div className="pt-24 pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse mb-2" />
                <div className="h-4 w-64 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
              ))}
            </div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <WorkerCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  if (!user || role === "customer") return null;

  return (
    <main className="min-h-screen bg-surface">
      <Navbar />
      <div className="pt-24 pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold font-heading text-text">Worker Dashboard</h1>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Radar Active (5km)
                </span>
              </div>
              <p className="text-text-secondary mt-1">Manage your jobs, earnings, and live geofence</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleUpdateLiveGps}
                isLoading={updatingGps}
                leftIcon={<Navigation className="w-4 h-4 text-emerald-600" />}
                className="border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
              >
                Sync Live GPS
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                isLoading={refreshing}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Refresh
              </Button>
            </div>
          </div>

          {/* GPS Success Feedback Toast */}
          {gpsSuccessMessage && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl p-3 text-xs flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                {gpsSuccessMessage}
              </span>
              <Button variant="ghost" size="sm" onClick={() => setGpsSuccessMessage(null)}>
                Dismiss
              </Button>
            </motion.div>
          )}

          {/* Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Total Bookings</p>
              <p className="text-3xl font-bold text-text mt-1">{bookings.length}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Pending</p>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-3xl font-bold text-warning">{pendingBookings.length}</p>
                {pendingBookings.length > 0 && (
                  <Badge variant="warning" size="sm">Action needed</Badge>
                )}
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Completed</p>
              <p className="text-3xl font-bold text-success mt-1">{completedBookings.length}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Total Earnings</p>
              <p className="text-3xl font-bold text-success mt-1">
                {formatCurrency(totalEarnings)}
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Monthly Earnings</p>
              <p className="text-3xl font-bold text-primary mt-1">
                {formatCurrency(monthlyEarnings)}
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <p className="text-sm text-text-muted font-medium">Pending Payments</p>
              <p className="text-3xl font-bold text-warning mt-1">
                {formatCurrency(pendingPayments)}
              </p>
            </motion.div>
          </div>

          {/* Booking Statistics */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <h3 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Booking Statistics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-text">{bookingStats.total}</p>
                <p className="text-xs text-text-muted">Total</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-warning">{bookingStats.pending}</p>
                <p className="text-xs text-text-muted">Pending</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-secondary">{bookingStats.accepted}</p>
                <p className="text-xs text-text-muted">Accepted</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-success">{bookingStats.completed}</p>
                <p className="text-xs text-text-muted">Completed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-danger">{bookingStats.cancelled}</p>
                <p className="text-xs text-text-muted">Cancelled</p>
              </div>
            </div>
          </motion.div>

          {/* Availability Toggle + Profile Completion */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <h3 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Availability
              </h3>
              {worker ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-text-secondary">
                      You are currently{" "}
                      <span
                        className={cn(
                          "font-semibold",
                          worker.isAvailable ? "text-success" : "text-text-muted"
                        )}
                      >
                        {worker.isAvailable ? "Available for work" : "Unavailable"}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        {worker.serviceArea?.area || worker.serviceArea?.city || "Mathura"}
                      </span>
                      {worker.geohash && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          Geohash: {worker.geohash.slice(0, 7)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <Button
                      variant={worker.isAvailable ? "outline" : "primary"}
                      onClick={handleToggleAvailability}
                    >
                      {worker.isAvailable ? "Go Offline" : "Go Online"}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-text-muted">Complete your profile to set availability.</p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <h3 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Profile Completion
              </h3>
              {profileCompletion < 100 ? (
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${profileCompletion}%` }}
                      />
                    </div>
                    <p className="text-sm text-text-muted mt-2">{profileCompletion}% complete</p>
                  </div>
                  <Link href="/become-worker">
                    <Button variant="outline" size="sm">Complete Profile</Button>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-success">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium">Profile Complete!</span>
                </div>
              )}
            </motion.div>
          </div>

          {/* Subscription Plan */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-text flex items-center gap-2">
                <Zap className="w-5 h-5 text-warning" />
                Subscription
              </h3>
              <Link href="/subscriptions">
                <Button variant="outline" size="sm">Manage Plan</Button>
              </Link>
            </div>
            {subscription ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  {hasActiveWorkerSubscription(subscription) ? (
                    <>
                      <p className="text-2xl font-bold text-text capitalize">
                        {subscription.planId === "free" ? "Free Listing" : subscription.planId}
                      </p>
                      {subscription.status === "trial" && subscription.freeTrialEndDate && (
                        <p className="text-sm text-text-secondary">
                          Free Listing — {getTrialDaysRemaining(subscription)} days remaining
                        </p>
                      )}
                      {subscription.status === "active" && subscription.endDate && (
                        <p className="text-sm text-text-secondary">
                          Active until {new Date(subscription.endDate).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-2xl font-bold text-danger">Subscription Required</p>
                      <p className="text-sm text-text-secondary">Your free listing period has ended.</p>
                    </>
                  )}
                </div>
                <div>
                  {hasActiveWorkerSubscription(subscription) ? (
                    <Badge variant={subscription.status === "trial" ? "warning" : "success"}>
                      {subscription.status === "trial" ? "Free Trial" : "Active"}
                    </Badge>
                  ) : (
                    <Link href="/subscriptions">
                      <Button variant="primary" size="sm">Choose a Plan</Button>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <p className="text-text-secondary mb-3">No subscription found.</p>
                <Link href="/subscriptions">
                  <Button variant="primary" size="sm">Get Started</Button>
                </Link>
              </div>
            )}
          </motion.div>

          {/* Verification Status */}
          {worker && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <h3 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                Verification Status
              </h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={
                      worker.verificationStatus === "verified" ? "success" :
                      worker.verificationStatus === "pending" ? "warning" :
                      worker.verificationStatus === "suspended" ? "danger" :
                      worker.verificationStatus === "rejected" ? "danger" : "neutral"
                    }>
                      {worker.verificationStatus.replace("_", " ")}
                    </Badge>
                    {worker.isVerified && (
                      <span className="text-sm text-success font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary">
                    {worker.verificationStatus === "pending" && "Your profile is pending verification. We'll review your documents soon."}
                    {worker.verificationStatus === "under_review" && "Your profile is currently under review."}
                    {worker.verificationStatus === "verified" && "Your profile has been verified. You can now receive bookings."}
                    {worker.verificationStatus === "rejected" && "Your verification was rejected. Please update your documents and try again."}
                    {worker.verificationStatus === "suspended" && "Your account has been suspended. Contact support for more information."}
                  </p>
                </div>
                {(worker.verificationStatus === "rejected" || worker.verificationStatus === "pending") && (
                  <Link href="/become-worker">
                    <Button variant="outline" size="sm">Update Documents</Button>
                  </Link>
                )}
              </div>
            </motion.div>
          )}

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-danger/10 border border-danger/20 text-danger rounded-2xl p-4 text-sm flex items-center justify-between"
            >
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                Dismiss
              </Button>
            </motion.div>
          )}

          {/* Incoming 5km Broadcast Requests (On-Demand Uber/Rapido style) */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text flex items-center gap-2">
                <Radio className="w-5 h-5 text-primary animate-pulse" />
                Nearby 5km Broadcast Requests (आस-पास के काम)
                {broadcasts.length > 0 && (
                  <Badge variant="primary">{broadcasts.length} Available</Badge>
                )}
              </h2>
            </div>

            {broadcasts.length === 0 ? (
              <div className="bg-gradient-to-r from-primary/5 via-surface to-primary/5 rounded-2xl p-6 border border-primary/20 shadow-sm text-center">
                <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Radio className="w-6 h-6 animate-pulse" />
                </div>
                <p className="font-semibold text-text text-sm">Listening for on-demand jobs within 5km radius</p>
                <p className="text-xs text-text-muted mt-1 max-w-md mx-auto">
                  When a customer requests on-demand services nearby, it will appear here instantly. Keep your availability Online.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {broadcasts.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl p-5 border-2 border-primary/30 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                        <Badge variant="success">Immediate On-Demand</Badge>
                        <span className="text-xs text-text-muted">Within 5km</span>
                      </div>
                      <h4 className="font-bold text-base text-text">{b.service}</h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted mt-2">
                        {b.customerName && <span>Customer: {b.customerName}</span>}
                        {b.address && <span>📍 {b.address}</span>}
                        {b.time && <span>⏰ {b.time}</span>}
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          💵 Customer pays direct cash/UPI post-job
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAcceptBroadcast(b)}
                        isLoading={actionLoading === b.id}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        Accept (स्वीकारें)
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeclineBroadcast(b.id)}
                        disabled={actionLoading === b.id}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Incoming Direct Bookings */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text flex items-center gap-2">
                Incoming Bookings
                {pendingBookings.length > 0 && (
                  <Badge variant="warning">{pendingBookings.length}</Badge>
                )}
              </h2>
            </div>
            {pendingBookings.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm text-center">
                <p className="text-text-muted">No pending bookings right now.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    actions={
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(booking.id, "accepted", booking.customerId)
                          }
                          isLoading={actionLoading === booking.id}
                          leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            handleStatusUpdate(booking.id, "rejected", booking.customerId)
                          }
                          isLoading={actionLoading === booking.id}
                          leftIcon={<XCircle className="w-4 h-4" />}
                        >
                          Reject
                        </Button>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </motion.section>

          {/* Active & Accepted Jobs with OTP Verification */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text">Active & Accepted Jobs</h2>
            </div>
            {acceptedBookings.length === 0 && inProgressBookings.length === 0 && confirmedBookings.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm text-center">
                <p className="text-text-muted mb-4">No active or accepted jobs right now.</p>
                <p className="text-sm text-text-secondary">Enable your availability to receive more bookings.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...acceptedBookings, ...confirmedBookings, ...inProgressBookings].map((booking) => (
                  <div
                    key={booking.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-text">{booking.service}</h4>
                          <BookingStatusBadge status={booking.status} />
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                          {booking.customerName && <span>Customer: {booking.customerName}</span>}
                          {booking.address && <span>📍 {booking.address}</span>}
                          {booking.time && <span>⏰ {booking.time}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {booking.status === "in-progress" ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              handleStatusUpdate(booking.id, "completed", booking.customerId)
                            }
                            isLoading={actionLoading === booking.id}
                            leftIcon={<CheckCircle2 className="w-4 h-4" />}
                          >
                            Mark Complete
                          </Button>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <KeyRound className="w-4 h-4 text-primary flex-shrink-0" />
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={4}
                                placeholder="Customer OTP"
                                value={otpInputs[booking.id] || ""}
                                onChange={(e) =>
                                  setOtpInputs((prev) => ({
                                    ...prev,
                                    [booking.id]: e.target.value.replace(/\D/g, "").slice(0, 4),
                                  }))
                                }
                                className="w-32 text-center font-mono font-bold text-xs py-1.5 px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-text"
                              />
                            </div>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleVerifyInlineOtp(booking.id)}
                              isLoading={actionLoading === booking.id}
                              disabled={
                                actionLoading === booking.id ||
                                (otpInputs[booking.id] || "").length !== 4
                              }
                            >
                              Verify & Start
                            </Button>
                          </div>
                        )}

                        <Link href={`/bookings/${booking.id}`}>
                          <Button size="sm" variant="outline" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                            Details
                          </Button>
                        </Link>
                      </div>
                    </div>

                    {otpErrors[booking.id] && (
                      <p className="text-xs text-danger flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {otpErrors[booking.id]}
                      </p>
                    )}

                    {otpSuccesses[booking.id] && (
                      <p className="text-xs text-success flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {otpSuccesses[booking.id]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Completed Jobs */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text">Completed Jobs</h2>
            </div>
            {completedBookings.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm text-center">
                <p className="text-text-muted mb-4">No completed jobs yet.</p>
                <p className="text-sm text-text-secondary mb-4">Complete your first booking to start earning and see your stats here.</p>
                <Link href="/search">
                  <Button variant="outline" size="sm">
                    Find Jobs
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {completedBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    showEarnings
                    actions={
                      <Link href={`/workers/${booking.workerId}#reviews`}>
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Star className="w-4 h-4" />}
                        >
                          View Reviews
                        </Button>
                      </Link>
                    }
                  />
                ))}
              </div>
            )}
          </motion.section>
        </div>
      </div>

      {/* Task 3 & 4: Real-Time Incoming Job Alert Modal (Uber/Rapido Driver model) */}
      <NewJobAlertModal
        booking={activeAlertBooking}
        workerCoords={
          worker?.lat && worker?.lng
            ? { latitude: worker.lat, longitude: worker.lng }
            : worker?.serviceArea?.latitude && worker?.serviceArea?.longitude
            ? { latitude: worker.serviceArea.latitude, longitude: worker.serviceArea.longitude }
            : undefined
        }
        onAccept={handleAcceptBroadcast}
        onDecline={handleDeclineBroadcast}
        onExpire={(id) => {
          setDeclinedBroadcastIds((prev) => new Set(prev).add(id));
          setActiveAlertBooking(null);
        }}
      />

      <Footer />
    </main>
  );
}
