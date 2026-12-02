import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  query,
  where,
  updateDoc,
  increment,
  runTransaction,
  onSnapshot,
  Unsubscribe,
  limit,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { BookingDoc, ReviewDoc, WorkerDoc, WorkerScheduleDoc } from "@/types/firestore";
import { sanitizeForFirestore, toJsDate } from "@/lib/utils";
import { createNotification } from "./notificationService";
import { getCategoryBySlug } from "@/lib/data/categories";
import {
  Coordinates,
  haversineDistance,
  getGeohashBounds,
  calculateDistanceKm,
} from "@/lib/location";

export async function createBooking(
  booking: Omit<BookingDoc, "id" | "createdAt" | "updatedAt">
): Promise<{ id: string; error: string | null }> {
  if (!db) {
    return { id: "", error: "Firestore is not available." };
  }

  try {
    if (booking.workerId) {
      const workerRef = doc(db, "workers", booking.workerId);
      const workerSnap = await getDoc(workerRef);
      if (workerSnap.exists()) {
        const workerData = workerSnap.data() as Partial<WorkerDoc>;
        if (workerData.verificationStatus === "suspended") {
          return { id: "", error: "This worker is currently suspended and cannot accept new bookings." };
        }
      }
    }

    const bookingsRef = collection(db, "bookings");
    const now = new Date();
    const docRef = await addDoc(bookingsRef, sanitizeForFirestore({
      ...booking,
      createdAt: now,
      updatedAt: now,
    }));

    if (booking.workerId) {
      await createNotification(
        booking.workerId,
        "booking_created",
        "New booking request",
        `${booking.customerName || "A customer"} booked ${booking.service} on ${booking.date}.`,
        docRef.id
      );
    }

    return { id: docRef.id, error: null };
  } catch (error) {
    return { id: "", error: error instanceof Error ? error.message : "Failed to create booking." };
  }
}

export async function getBookingsByCustomer(
  customerId: string
): Promise<{ bookings: BookingDoc[]; error: string | null }> {
  if (!db) {
    return { bookings: [], error: "Firestore is not available." };
  }

  try {
    const q = query(collection(db, "bookings"), where("customerId", "==", customerId));
    const snapshot = await getDocs(q);
    const bookings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<BookingDoc, "id">),
    }));
    return { bookings, error: null };
  } catch (error) {
    return { bookings: [], error: error instanceof Error ? error.message : "Failed to fetch bookings." };
  }
}

export async function getBookingsByWorker(
  workerId: string
): Promise<{ bookings: BookingDoc[]; error: string | null }> {
  if (!db) {
    return { bookings: [], error: "Firestore is not available." };
  }

  try {
    const q = query(collection(db, "bookings"), where("workerId", "==", workerId));
    const snapshot = await getDocs(q);
    const bookings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<BookingDoc, "id">),
    }));
    return { bookings, error: null };
  } catch (error) {
    return { bookings: [], error: error instanceof Error ? error.message : "Failed to fetch bookings." };
  }
}

export async function getBookingById(
  id: string
): Promise<{ booking: BookingDoc | null; error: string | null }> {
  if (!db) {
    return { booking: null, error: "Firestore is not available." };
  }

  try {
    const bookingDoc = await getDoc(doc(db, "bookings", id));
    if (!bookingDoc.exists()) {
      return { booking: null, error: "Booking not found." };
    }
    return { booking: { id: bookingDoc.id, ...(bookingDoc.data() as Omit<BookingDoc, "id">) }, error: null };
  } catch (error) {
    return { booking: null, error: error instanceof Error ? error.message : "Failed to fetch booking." };
  }
}

export async function updateBookingStatus(
  id: string,
  status: BookingDoc["status"]
): Promise<{ error: string | null }> {
  if (!db) {
    return { error: "Firestore is not available." };
  }

  try {
    const bookingRef = doc(db, "bookings", id);
    const bookingSnap = await getDoc(bookingRef);
    if (!bookingSnap.exists()) {
      return { error: "Booking not found." };
    }
    const bookingData = bookingSnap.data() as Omit<BookingDoc, "id">;

    await updateDoc(bookingRef, sanitizeForFirestore({
      status,
      updatedAt: new Date(),
    }));

    const notificationPromises: Promise<{ id: string; error: string | null }>[] = [];

    switch (status) {
      case "accepted":
        notificationPromises.push(
          createNotification(
            bookingData.customerId,
            "booking_accepted",
            "Booking accepted",
            `Your booking for ${bookingData.service} has been accepted by the worker.`,
            id
          )
        );
        break;
      case "rejected":
        notificationPromises.push(
          createNotification(
            bookingData.customerId,
            "booking_rejected",
            "Booking declined",
            `Your booking request for ${bookingData.service} was declined.`,
            id
          )
        );
        break;
      case "cancelled":
        if (bookingData.workerId) {
          notificationPromises.push(
            createNotification(
              bookingData.workerId,
              "booking_cancelled",
              "Booking cancelled",
              `A booking for ${bookingData.service} has been cancelled by the customer.`,
              id
            )
          );
        }
        break;
      case "completed":
        notificationPromises.push(
          createNotification(
            bookingData.customerId,
            "booking_completed",
            "Service completed",
            `Your service ${bookingData.service} has been marked as completed.`,
            id
          )
        );
        break;
      default:
        break;
    }

    await Promise.all(notificationPromises);
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to update booking status." };
  }
}

export async function addReviewToBooking(
  bookingId: string,
  rating: number,
  comment: string
): Promise<{ error: string | null }> {
  if (!db) {
    return { error: "Firestore is not available." };
  }

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const bookingDoc = await getDoc(bookingRef);

    if (!bookingDoc.exists()) {
      return { error: "Booking not found." };
    }

    const bookingData = bookingDoc.data() as Omit<BookingDoc, "id">;
    if (bookingData.status !== "completed") {
      return { error: "Cannot review a booking that is not completed." };
    }

    const reviewsRef = collection(bookingRef, "reviews");
    await addDoc(reviewsRef, sanitizeForFirestore({
      rating,
      comment,
      createdAt: new Date(),
    }));

    if (bookingData.workerId) {
      await createNotification(
        bookingData.workerId,
        "review_received",
        "New review received",
        `You received a new review for ${bookingData.service}.`,
        bookingId
      );

      const reviewsSnapshot = await getDocs(reviewsRef);
      const reviews = reviewsSnapshot.docs.map((d) => d.data() as ReviewDoc);
      const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = reviews.length > 0 ? totalRating / reviews.length : 0;

      const workerRef = doc(db, "workers", bookingData.workerId);
      await updateDoc(workerRef, sanitizeForFirestore({
        rating: avgRating,
        reviewCount: reviews.length,
        updatedAt: new Date(),
      }));
    }

    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to add review." };
  }
}

export async function getReviewsByBooking(
  bookingId: string
): Promise<{ reviews: ReviewDoc[]; error: string | null }> {
  if (!db) {
    return { reviews: [], error: "Firestore is not available." };
  }

  try {
    const reviewsRef = collection(doc(db, "bookings", bookingId), "reviews");
    const snapshot = await getDocs(reviewsRef);
    const reviews = snapshot.docs.map((doc) => {
      const data = doc.data() as Omit<ReviewDoc, "id">;
      return {
        id: doc.id,
        ...data,
        createdAt: toJsDate(data.createdAt) || new Date(),
      };
    });
    return { reviews, error: null };
  } catch (error) {
    return { reviews: [], error: error instanceof Error ? error.message : "Failed to fetch reviews." };
  }
}

/**
 * Generates a random 4-digit numeric OTP for service verification
 */
export function generateBookingOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Cross-checks with Firestore `worker_schedules` and active bookings to retrieve booked 30-min slots
 */
export async function getWorkerBookedSlots(
  workerId: string,
  date: string
): Promise<{ bookedSlots: string[]; error: string | null }> {
  if (!db) return { bookedSlots: [], error: "Firestore is not available." };

  try {
    const slotsSet = new Set<string>();

    // 1. Check `worker_schedules` document
    try {
      const scheduleDocId = `${workerId}_${date}`;
      const scheduleSnap = await getDoc(doc(db, "worker_schedules", scheduleDocId));
      if (scheduleSnap.exists()) {
        const scheduleData = scheduleSnap.data() as Partial<WorkerScheduleDoc>;
        if (Array.isArray(scheduleData.bookedSlots)) {
          scheduleData.bookedSlots.forEach((s) => slotsSet.add(s));
        }
      }
    } catch {
      // Ignore if schedule collection is not initialized yet
    }

    // 2. Cross-check active bookings for this worker on this date
    try {
      const q = query(
        collection(db, "bookings"),
        where("workerId", "==", workerId),
        where("date", "==", date)
      );
      const bookingSnap = await getDocs(q);
      bookingSnap.docs.forEach((d) => {
        const b = d.data() as BookingDoc;
        if (
          b.status !== "cancelled" &&
          b.status !== "rejected" &&
          b.time
        ) {
          slotsSet.add(b.time);
        }
      });
    } catch {
      // Ignore
    }

    return { bookedSlots: Array.from(slotsSet), error: null };
  } catch (error) {
    return {
      bookedSlots: [],
      error: error instanceof Error ? error.message : "Failed to fetch worker schedules.",
    };
  }
}

/**
 * Records a booked slot in Firestore `worker_schedules`
 */
export async function bookWorkerScheduleSlot(
  workerId: string,
  date: string,
  slot: string
): Promise<{ error: string | null }> {
  if (!db) return { error: "Firestore is not available." };

  try {
    const scheduleDocId = `${workerId}_${date}`;
    const scheduleRef = doc(db, "worker_schedules", scheduleDocId);
    let snap;
    try {
      snap = await getDoc(scheduleRef);
    } catch (readErr) {
      console.warn("Worker schedule read warning (non-fatal):", readErr);
      return { error: null };
    }

    const now = new Date();
    try {
      if (snap && snap.exists()) {
        const data = snap.data() as WorkerScheduleDoc;
        const currentSlots = Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
        if (!currentSlots.includes(slot)) {
          await updateDoc(scheduleRef, {
            bookedSlots: [...currentSlots, slot],
            updatedAt: now,
          });
        }
      } else {
        await setDoc(
          scheduleRef,
          sanitizeForFirestore({
            id: scheduleDocId,
            workerId,
            date,
            bookedSlots: [slot],
            createdAt: now,
            updatedAt: now,
          })
        );
      }
    } catch (writeErr) {
      console.warn("Worker schedule write warning (non-fatal):", writeErr);
    }
    return { error: null };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to update schedule.",
    };
  }
}

export interface MatchedWorkerInRadius {
  id: string;
  worker: WorkerDoc;
  distanceKm: number;
}

/**
 * Task 2: Radius Broadcast Query
 * Queries online workers within a given radius (default: 5km) matching the requested service category.
 * Calculates geohash boundaries for the customer coordinates using geofire-common, queries Firestore,
 * and eliminates bounding-box false positives using exact distance calculation.
 */
export async function queryWorkersInRadius(
  center: Coordinates,
  serviceCategory?: string,
  radiusInKm: number = 5
): Promise<{ workers: MatchedWorkerInRadius[]; error: string | null }> {
  if (!db) return { workers: [], error: "Firestore is not available." };

  try {
    const firestore = db;
    const bounds = getGeohashBounds(center, radiusInKm);
    const matchedMap = new Map<string, MatchedWorkerInRadius>();

    // 1. Query Firestore for each geohash bounding interval
    const queries = bounds.map(([startHash, endHash]) => {
      const q = query(
        collection(firestore, "workers"),
        where("geohash", ">=", startHash),
        where("geohash", "<=", endHash)
      );
      return getDocs(q);
    });

    const snapshots = await Promise.all(queries);

    for (const snap of snapshots) {
      for (const docSnap of snap.docs) {
        const worker = docSnap.data() as WorkerDoc;
        const workerId = docSnap.id;

        if (matchedMap.has(workerId)) continue;

        // Verify worker is online & not suspended
        if (worker.isAvailable === false || worker.verificationStatus === "suspended") {
          continue;
        }

        // Match service category or profession or skills
        if (serviceCategory) {
          const cat = serviceCategory.toLowerCase();
          const pInfo = worker.professionalInfo;
          const matches =
            pInfo?.category?.toLowerCase().includes(cat) ||
            pInfo?.profession?.toLowerCase().includes(cat) ||
            pInfo?.skills?.some((s) => s.toLowerCase().includes(cat));

          if (!matches) continue;
        }

        const lat = worker.lat ?? worker.serviceArea?.latitude ?? worker.serviceArea?.lat;
        const lng = worker.lng ?? worker.serviceArea?.longitude ?? worker.serviceArea?.lng;

        if (lat !== undefined && lng !== undefined) {
          const dist = calculateDistanceKm(center, { latitude: lat, longitude: lng });
          // Filter exact circle radius to eliminate square bounding box corner false positives
          if (dist <= radiusInKm) {
            matchedMap.set(workerId, {
              id: workerId,
              worker,
              distanceKm: Math.round(dist * 10) / 10,
            });
          }
        }
      }
    }

    // Fallback: If 0 workers found via geohash query bounds (e.g. legacy/un-geohashed workers in dev),
    // query active workers and calculate distances to ensure demo and edge cases never fail
    if (matchedMap.size === 0) {
      try {
        const allWorkersSnap = await getDocs(
          query(collection(db, "workers"), limit(100))
        );
        for (const docSnap of allWorkersSnap.docs) {
          const worker = docSnap.data() as WorkerDoc;
          const workerId = docSnap.id;
          if (worker.isAvailable === false || worker.verificationStatus === "suspended") continue;

          if (serviceCategory) {
            const cat = serviceCategory.toLowerCase();
            const pInfo = worker.professionalInfo;
            const matches =
              pInfo?.category?.toLowerCase().includes(cat) ||
              pInfo?.profession?.toLowerCase().includes(cat) ||
              pInfo?.skills?.some((s) => s.toLowerCase().includes(cat));
            if (!matches) continue;
          }

          const lat = worker.lat ?? worker.serviceArea?.latitude ?? worker.serviceArea?.lat;
          const lng = worker.lng ?? worker.serviceArea?.longitude ?? worker.serviceArea?.lng;
          if (lat !== undefined && lng !== undefined) {
            const dist = calculateDistanceKm(center, { latitude: lat, longitude: lng });
            if (dist <= radiusInKm) {
              matchedMap.set(workerId, {
                id: workerId,
                worker,
                distanceKm: Math.round(dist * 10) / 10,
              });
            }
          }
        }
      } catch (fallbackErr) {
        console.warn("Fallback query failed:", fallbackErr);
      }
    }

    const sorted = Array.from(matchedMap.values()).sort((a, b) => a.distanceKm - b.distanceKm);
    return { workers: sorted, error: null };
  } catch (error) {
    console.error("queryWorkersInRadius error:", error);
    return {
      workers: [],
      error: error instanceof Error ? error.message : "Failed to query workers in radius.",
    };
  }
}

/**
 * Task 5: Real-time Updates
 * Sets up a real-time Firestore listener on online workers.
 * As workers update their live location or availability, their coordinates and distances
 * update dynamically in real time on the customer's live map.
 */
export function subscribeToNearbyWorkers(
  center: Coordinates,
  serviceCategory: string | undefined,
  radiusInKm: number = 5,
  onWorkersUpdate: (workers: MatchedWorkerInRadius[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!db) {
    onWorkersUpdate([]);
    return () => { };
  }

  const workersCol = collection(db, "workers");
  const q = query(workersCol, limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const matchedMap = new Map<string, MatchedWorkerInRadius>();

      snapshot.docs.forEach((docSnap) => {
        const worker = docSnap.data() as WorkerDoc;
        const workerId = docSnap.id;

        // Skip if offline or suspended
        if (worker.isAvailable === false || worker.verificationStatus === "suspended") {
          return;
        }

        // Match service category or profession or skills
        if (serviceCategory && serviceCategory !== "all") {
          const cat = serviceCategory.toLowerCase();
          const pInfo = worker.professionalInfo;
          const matches =
            pInfo?.category?.toLowerCase().includes(cat) ||
            pInfo?.profession?.toLowerCase().includes(cat) ||
            pInfo?.skills?.some((s) => s.toLowerCase().includes(cat)) ||
            worker.category?.toLowerCase().includes(cat);

          if (!matches) return;
        }

        const lat = worker.lat ?? worker.serviceArea?.latitude ?? worker.serviceArea?.lat;
        const lng = worker.lng ?? worker.serviceArea?.longitude ?? worker.serviceArea?.lng;

        if (lat !== undefined && lng !== undefined) {
          const dist = calculateDistanceKm(center, { latitude: lat, longitude: lng });
          if (dist <= radiusInKm) {
            matchedMap.set(workerId, {
              id: workerId,
              worker: {
                ...worker,
                lat,
                lng,
              },
              distanceKm: Math.round(dist * 10) / 10,
            });
          }
        }
      });

      const sorted = Array.from(matchedMap.values()).sort((a, b) => a.distanceKm - b.distanceKm);
      onWorkersUpdate(sorted);
    },
    (err) => {
      console.warn("subscribeToNearbyWorkers listener warning (offline or reconnecting):", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Creates an On-Demand Aggregator booking with platform fee (or ₹0 for freemium bookings), 4-digit OTP,
 * and 5km geo-broadcast to available nearby workers.
 */
export async function createOnDemandBooking(booking: {
  customerId: string;
  customerName?: string;
  workerId?: string;
  workerName?: string;
  workerImage?: string;
  service: string;
  description?: string;
  date: string;
  time?: string;
  address?: string;
  landmark?: string;
  duration?: string;
  coordinates?: { latitude: number; longitude: number };
  isBroadcast?: boolean;
  isFreeBooking?: boolean;
}): Promise<{ id: string; otp: string; broadcastCount: number; error: string | null }> {
  if (!db) return { id: "", otp: "", broadcastCount: 0, error: "Firestore is not available." };

  if (!booking.customerId) {
    return {
      id: "",
      otp: "",
      broadcastCount: 0,
      error: "Authenticated customer UID is required to create a booking. Please log in.",
    };
  }

  try {
    const otp = generateBookingOtp();
    const now = new Date();
    const isFree = Boolean(booking.isFreeBooking);
    const platformFee = isFree ? 0 : 10; // ₹0 for freemium bookings, standard ₹10 platform fee

    // 1. Task 2: Location-based Geohash Query: Find workers within 5km matching this service
    let broadcastedWorkerIds: string[] = [];
    if (booking.coordinates?.latitude && booking.coordinates?.longitude) {
      try {
        const customerCoords: Coordinates = {
          latitude: booking.coordinates.latitude,
          longitude: booking.coordinates.longitude,
        };
        const radiusResult = await queryWorkersInRadius(customerCoords, booking.service, 5);
        if (!radiusResult.error && radiusResult.workers.length > 0) {
          broadcastedWorkerIds = radiusResult.workers.map((w) => w.id);
        }
      } catch (geoErr) {
        console.warn("GeoQuery broadcast lookup failed, proceeding with direct booking:", geoErr);
      }
    }

    const assignedWorkerId = booking.workerId || (broadcastedWorkerIds[0] || "broadcast");
    const assignedWorkerName = booking.workerName || "On-Demand Broadcast";
    const assignedWorkerImage = booking.workerImage || "";

    const bookingsRef = collection(db, "bookings");
    let docRef;
    try {
      docRef = await addDoc(
        bookingsRef,
        sanitizeForFirestore({
          customerId: booking.customerId,
          customerName: booking.customerName || "Customer",
          workerId: assignedWorkerId,
          workerName: assignedWorkerName,
          workerImage: assignedWorkerImage,
          service: booking.service,
          description: booking.description || "",
          date: booking.date,
          time: booking.time || "Immediate",
          address: booking.address || "",
          landmark: booking.landmark || "",
          duration: booking.duration || "1hr",
          status: "pending",
          platformFee,
          amount: platformFee, // ₹10 charged on checkout or ₹0 for free booking
          totalAmount: platformFee,
          isFreeBooking: isFree,
          paymentStatus: isFree ? "free_booking" : "paid",
          earnings: 0, // Full labor charges are paid directly by customer in cash/UPI
          startOtp: otp,
          otpGeneratedAt: now,
          isBroadcast: booking.isBroadcast ?? true,
          broadcastedWorkerIds,
          broadcastExpiresAt: new Date(now.getTime() + 45 * 1000), // 45s countdown timer
          broadcastTimeoutSeconds: 45,
          coordinates: booking.coordinates,
          createdAt: now,
          updatedAt: now,
        })
      );
    } catch (firestoreErr: unknown) {
      const errMsg = firestoreErr instanceof Error ? firestoreErr.message : String(firestoreErr);
      console.error("Firestore booking addDoc error:", firestoreErr);
      if (errMsg.includes("permission") || errMsg.includes("Missing or insufficient permissions")) {
        return {
          id: "",
          otp: "",
          broadcastCount: 0,
          error: "Permission denied by Firebase Firestore. Please ensure you are logged in and have permissions to create bookings.",
        };
      }
      return {
        id: "",
        otp: "",
        broadcastCount: 0,
        error: `Database error: ${errMsg}`,
      };
    }

    // 2. Lock time slot in schedule if a specific worker was chosen
    if (booking.workerId && booking.workerId !== "broadcast" && booking.date && booking.time) {
      try {
        await bookWorkerScheduleSlot(booking.workerId, booking.date, booking.time);
      } catch (schedErr) {
        console.warn("Schedule slot update failed (non-blocking):", schedErr);
      }
    }

    // 3. Dispatch simulated SMS to feature-phone workers via dummy webhook
    try {
      fetch("/api/broadcast/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: docRef.id,
          service: booking.service,
          time: booking.time || "Immediate",
          address: booking.address || booking.landmark || "Customer Location",
          workerCount: broadcastedWorkerIds.length,
        }),
      }).catch(() => {
        // Silent fail for SMS webhook
      });
    } catch {
      // Ignore
    }

    // 4. Notify assigned worker or broadcast to all matched workers in the 5km radius
    if (booking.workerId && booking.workerId !== "broadcast") {
      try {
        await createNotification(
          booking.workerId,
          "booking_created",
          "New On-Demand Booking",
          `${booking.customerName || "A customer"} booked ${booking.service} for ${booking.time}.${isFree ? " Free booking promo applied." : " Platform fee paid."}`,
          docRef.id
        );
      } catch (notifErr) {
        console.warn("Notification creation failed (non-blocking):", notifErr);
      }
    } else if (broadcastedWorkerIds.length > 0) {
      // Real-time broadcast notification to all 5km matched workers
      for (const workerId of broadcastedWorkerIds) {
        createNotification(
          workerId,
          "booking_created",
          "⚡ New Job Alert (5km)",
          `Incoming ${booking.service} request nearby! Tap to accept before the 45s timer runs out.`,
          docRef.id
        ).catch(() => { });
      }
    }

    return {
      id: docRef.id,
      otp,
      broadcastCount: broadcastedWorkerIds.length,
      error: null,
    };
  } catch (error) {
    return {
      id: "",
      otp: "",
      broadcastCount: 0,
      error: error instanceof Error ? error.message : "Failed to create on-demand booking.",
    };
  }
}

/**
 * Worker verifies the Customer's 4-digit OTP to transition booking status to "in-progress"
 */
export async function verifyBookingOtp(
  bookingId: string,
  enteredOtp: string,
  workerId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!db) return { success: false, error: "Firestore is not available." };

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingRef);

    if (!snap.exists()) {
      return { success: false, error: "Booking not found." };
    }

    const booking = snap.data() as BookingDoc;

    if (!booking.startOtp) {
      return { success: false, error: "No start OTP was generated for this booking." };
    }

    if (booking.startOtp.trim() !== enteredOtp.trim()) {
      return { success: false, error: "Invalid 4-digit OTP. Please ask the customer for the correct code shown on their screen." };
    }

    const now = new Date();
    await updateDoc(bookingRef, {
      status: "in-progress",
      otpVerifiedAt: now,
      updatedAt: now,
    });

    await createNotification(
      booking.customerId,
      "booking_started",
      "Service In Progress",
      `Your worker has verified the OTP. Service for ${booking.service} is now in progress!`,
      bookingId
    );

    return { success: true, error: null };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to verify OTP.",
    };
  }
}

/**
 * 10-Minute Cancellation Countdown & Wallet Refund:
 * - If canceled within 10 minutes: +₹5 to customer's walletBalance in Firestore.
 * - If after 10 minutes: cancels with no refund.
 */
export async function cancelBookingWithRefund(
  bookingId: string,
  customerId: string
): Promise<{ success: boolean; refundAmount: number; message: string; error: string | null }> {
  if (!db) return { success: false, refundAmount: 0, message: "", error: "Firestore is not available." };

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingRef);

    if (!snap.exists()) {
      return { success: false, refundAmount: 0, message: "", error: "Booking not found." };
    }

    const booking = snap.data() as BookingDoc;
    if (booking.status === "cancelled") {
      return { success: false, refundAmount: 0, message: "Booking is already cancelled.", error: null };
    }

    const now = new Date();
    const createdTime = booking.createdAt instanceof Date ? booking.createdAt.getTime() : new Date(booking.createdAt).getTime();
    const elapsedMinutes = (now.getTime() - createdTime) / (1000 * 60);

    const isEligibleForRefund = elapsedMinutes <= 10;
    const refundAmount = isEligibleForRefund ? 5 : 0;
    const refundStatus = isEligibleForRefund ? "credited_to_wallet" : "no_refund_after_10min";

    // Update booking status
    await updateDoc(bookingRef, {
      status: "cancelled",
      cancellationRefund: refundAmount,
      refundStatus,
      updatedAt: now,
    });

    // If eligible, update customer's wallet balance in Firestore
    if (isEligibleForRefund) {
      try {
        const userRef = doc(db, "users", customerId);
        await updateDoc(userRef, {
          walletBalance: increment(5),
          updatedAt: now,
        });
      } catch {
        // Fallback check on customers collection
        try {
          const custRef = doc(db, "customers", customerId);
          await updateDoc(custRef, {
            walletBalance: increment(5),
            updatedAt: now,
          });
        } catch {
          // Ignore
        }
      }
    }

    // Notify worker
    if (booking.workerId && booking.workerId !== "broadcast") {
      await createNotification(
        booking.workerId,
        "booking_cancelled",
        "Booking Cancelled",
        `Booking for ${booking.service} was cancelled by the customer.`,
        bookingId
      );
    }

    const message = isEligibleForRefund
      ? "Booking cancelled within 10 minutes. ₹5 refund has been credited to your Kaamigo Wallet!"
      : "Booking cancelled. Since cancellation occurred after 10 minutes, no platform fee refund is applicable.";

    return {
      success: true,
      refundAmount,
      message,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      refundAmount: 0,
      message: "",
      error: error instanceof Error ? error.message : "Failed to cancel booking.",
    };
  }
}

/**
 * Queries active on-demand broadcasts matching worker category or within 5km radius
 */
export async function getBroadcastBookingsForWorker(
  workerId: string,
  workerCategory?: string,
  workerCoords?: Coordinates
): Promise<{ bookings: BookingDoc[]; error: string | null }> {
  if (!db) return { bookings: [], error: "Firestore is not available." };

  try {
    const q = query(
      collection(db, "bookings"),
      where("status", "==", "pending")
    );
    const snap = await getDocs(q);
    const now = Date.now();

    const activeBroadcasts = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BookingDoc, "id">) }))
      .filter((b) => {
        // Exclude expired broadcasts
        if (b.broadcastExpiresAt) {
          const expTime =
            b.broadcastExpiresAt instanceof Date
              ? b.broadcastExpiresAt.getTime()
              : typeof (b.broadcastExpiresAt as any).toMillis === "function"
                ? (b.broadcastExpiresAt as any).toMillis()
                : (b.broadcastExpiresAt as any).seconds
                  ? (b.broadcastExpiresAt as any).seconds * 1000
                  : new Date(b.broadcastExpiresAt).getTime();

          if (now > expTime) return false;
        }

        // 1. Direct inclusion in broadcastedWorkerIds
        if (Array.isArray(b.broadcastedWorkerIds) && b.broadcastedWorkerIds.includes(workerId)) {
          return true;
        }

        // 2. Category match + 5km radius check
        const categoryMatch =
          !workerCategory ||
          b.service.toLowerCase().includes(workerCategory.toLowerCase()) ||
          workerCategory.toLowerCase().includes(b.service.toLowerCase());

        if (!categoryMatch) return false;

        if (workerCoords && b.coordinates?.latitude && b.coordinates?.longitude) {
          const distance = calculateDistanceKm(workerCoords, {
            latitude: b.coordinates.latitude,
            longitude: b.coordinates.longitude,
          });
          return distance <= 5;
        }

        return b.isBroadcast === true;
      });

    return { bookings: activeBroadcasts, error: null };
  } catch (error) {
    return {
      bookings: [],
      error: error instanceof Error ? error.message : "Failed to fetch broadcasts.",
    };
  }
}

/**
 * Task 3: Real-Time UI Alerts
 * Sets up a real-time Firestore listener for workers.
 * Pushes active pending broadcast bookings within 5km directly to matched workers' screens.
 * When any worker accepts the booking, the status immediately changes to "accepted", which
 * automatically triggers onSnapshot and instantly hides the request from all other workers' screens!
 */
export function subscribeToWorkerBroadcastAlerts(
  workerId: string,
  workerCategory: string | undefined,
  workerCoords: Coordinates | undefined,
  onAlertsUpdate: (activeAlerts: BookingDoc[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!db) {
    onAlertsUpdate([]);
    return () => { };
  }

  const q = query(
    collection(db, "bookings"),
    where("status", "==", "pending")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const activeAlerts: BookingDoc[] = [];

      snapshot.docs.forEach((d) => {
        const data = d.data() as BookingDoc;
        const booking: BookingDoc = {
          ...data,
          id: d.id,
        };

        // Filter out non-broadcast bookings unless worker was directly broadcasted
        if (
          !booking.isBroadcast &&
          booking.workerId !== "broadcast" &&
          !booking.broadcastedWorkerIds?.includes(workerId)
        ) {
          return;
        }

        // If assigned to another worker specifically, skip
        if (booking.workerId && booking.workerId !== "broadcast" && booking.workerId !== workerId) {
          return;
        }

        // Check countdown timer expiration
        if (booking.broadcastExpiresAt) {
          const expTime =
            booking.broadcastExpiresAt instanceof Date
              ? booking.broadcastExpiresAt.getTime()
              : typeof (booking.broadcastExpiresAt as any).toMillis === "function"
                ? (booking.broadcastExpiresAt as any).toMillis()
                : (booking.broadcastExpiresAt as any).seconds
                  ? (booking.broadcastExpiresAt as any).seconds * 1000
                  : new Date(booking.broadcastExpiresAt).getTime();

          if (now > expTime) {
            return; // Broadcast has expired
          }
        } else {
          // Default timeout: 60 seconds from creation if no explicit expiration
          const createTime =
            booking.createdAt instanceof Date
              ? booking.createdAt.getTime()
              : typeof (booking.createdAt as any).toMillis === "function"
                ? (booking.createdAt as any).toMillis()
                : (booking.createdAt as any).seconds
                  ? (booking.createdAt as any).seconds * 1000
                  : new Date(booking.createdAt).getTime();

          if (now - createTime > 60 * 1000) {
            return;
          }
        }

        // Check if targeted to this worker directly
        const isTargeted =
          Array.isArray(booking.broadcastedWorkerIds) &&
          booking.broadcastedWorkerIds.includes(workerId);

        let matches = isTargeted;

        // Otherwise check category and 5km radius
        if (!matches) {
          const cat = (workerCategory || "").toLowerCase();
          const categoryMatch =
            !cat ||
            booking.service.toLowerCase().includes(cat) ||
            cat.includes(booking.service.toLowerCase());

          if (categoryMatch) {
            if (workerCoords && booking.coordinates?.latitude && booking.coordinates?.longitude) {
              const distance = calculateDistanceKm(workerCoords, {
                latitude: booking.coordinates.latitude,
                longitude: booking.coordinates.longitude,
              });
              if (distance <= 5) {
                matches = true;
              }
            } else if (!booking.coordinates) {
              matches = true;
            }
          }
        }

        if (matches) {
          activeAlerts.push(booking);
        }
      });

      // Sort newest alerts first
      activeAlerts.sort((a, b) => {
        const timeA = (a.createdAt as any)?.seconds
          ? (a.createdAt as any).seconds * 1000
          : new Date(a.createdAt).getTime();
        const timeB = (b.createdAt as any)?.seconds
          ? (b.createdAt as any).seconds * 1000
          : new Date(b.createdAt).getTime();
        return timeB - timeA;
      });

      onAlertsUpdate(activeAlerts);
    },
    (err) => {
      console.warn("subscribeToWorkerBroadcastAlerts listener warning (offline or reconnecting):", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Task 4: Concurrency & Race Condition Control
 * Uses a Firestore Transaction for the "Accept" action.
 * Atomically verifies that the booking is still strictly PENDING.
 * If multiple workers click accept simultaneously, only the first transaction commits;
 * all other workers receive ALREADY_ACCEPTED and the alert is immediately hidden from their screens.
 */
export async function acceptBroadcastBooking(
  bookingId: string,
  workerId: string,
  workerName: string,
  workerImage?: string
): Promise<{ success: boolean; error: string | null; booking?: BookingDoc }> {
  if (!db) return { success: false, error: "Firestore is not available." };

  try {
    const bookingRef = doc(db, "bookings", bookingId);

    const updatedBooking = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(bookingRef);

      if (!snap.exists()) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      const booking = snap.data() as BookingDoc;

      // 1. Concurrency Check: Must be strictly "pending"
      if (booking.status !== "pending") {
        throw new Error("ALREADY_ACCEPTED");
      }

      // 2. Broadcast expiration check
      if (booking.broadcastExpiresAt) {
        const expTime =
          booking.broadcastExpiresAt instanceof Date
            ? booking.broadcastExpiresAt.getTime()
            : typeof (booking.broadcastExpiresAt as any).toMillis === "function"
              ? (booking.broadcastExpiresAt as any).toMillis()
              : (booking.broadcastExpiresAt as any).seconds
                ? (booking.broadcastExpiresAt as any).seconds * 1000
                : new Date(booking.broadcastExpiresAt).getTime();

        if (Date.now() > expTime) {
          throw new Error("BROADCAST_EXPIRED");
        }
      }

      const now = new Date();
      // Atomically update status to "accepted", assigning the first winning worker
      transaction.update(bookingRef, {
        workerId,
        workerName,
        workerImage: workerImage || "",
        status: "accepted",
        acceptedAt: now,
        updatedAt: now,
      });

      return {
        ...booking,
        id: snap.id,
        workerId,
        workerName,
        workerImage: workerImage || "",
        status: "accepted" as const,
        acceptedAt: now,
        updatedAt: now,
      };
    });

    // Notify customer that their worker is assigned
    await createNotification(
      updatedBooking.customerId,
      "booking_accepted",
      "Worker Assigned!",
      `${workerName} has accepted your on-demand request for ${updatedBooking.service}!`,
      bookingId
    );

    return { success: true, error: null, booking: updatedBooking };
  } catch (error: any) {
    if (error?.message === "ALREADY_ACCEPTED") {
      return {
        success: false,
        error: "Too late! Another worker nearby just accepted this booking.",
      };
    }
    if (error?.message === "BROADCAST_EXPIRED") {
      return {
        success: false,
        error: "This booking request has expired.",
      };
    }
    if (error?.message === "BOOKING_NOT_FOUND") {
      return {
        success: false,
        error: "Booking request not found.",
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to accept booking.",
    };
  }
}

export { getUserFreeBookingsUsed, incrementUserFreeBookings } from "./authService";

// ============================================================================
// REAL-TIME BROADCAST DISPATCH & DOORSTEP OTP VERIFICATION (RAPIDO/UBER MODEL)
// ============================================================================

/**
 * Normalizes any category name or vernacular term to a consistent lowercase slug
 * (e.g. "Electrician" -> "electrician", "AC & Cooler Technician" -> "ac-repair").
 */
export function normalizeCategorySlug(raw?: string | null): string {
  const s = (raw || "").toLowerCase().trim();
  if (!s) return "";

  const matched = getCategoryBySlug(s);
  if (matched) return matched.slug;

  if (s.includes("electrician") || s.includes("bijli")) return "electrician";
  if (s.includes("plumber") || s.includes("nal") || s.includes("pipe")) return "plumber";
  if (s.includes("carpenter") || s.includes("badhai")) return "carpenter";
  if (s.includes("ac") || s.includes("cooler") || s.includes("air conditioner")) return "ac-repair";
  if (s.includes("ro") || s.includes("purifier")) return "ro-repair";
  if (s.includes("appliance") || s.includes("fridge") || s.includes("washing")) return "appliance-repair";
  if (s.includes("maid") || s.includes("kaamwali") || s.includes("bai")) return "house-maid";
  if (s.includes("cook") || s.includes("rasoiya")) return "cook";
  if (s.includes("clean") || s.includes("safai")) return "cleaning";
  if (s.includes("paint") || s.includes("putty")) return "painter";
  if (s.includes("mason") || s.includes("rajmistri")) return "mason";
  if (s.includes("weld") || s.includes("fabricator")) return "welder";
  if (s.includes("shift") || s.includes("loader")) return "shifting";
  if (s.includes("garden") || s.includes("mali")) return "gardener";
  if (s.includes("driver")) return "driver";
  if (s.includes("cctv") || s.includes("wifi") || s.includes("wi-fi")) return "cctv-technician";

  return s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function getTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
  if (typeof val === "number") return val;
  if (typeof val === "object" && val !== null) {
    if ("toMillis" in val && typeof (val as { toMillis: () => number }).toMillis === "function") {
      return (val as { toMillis: () => number }).toMillis();
    }
    if ("seconds" in val && typeof (val as { seconds: number }).seconds === "number") {
      return (val as { seconds: number }).seconds * 1000;
    }
  }
  const parsed = new Date(val as string).getTime();
  return isNaN(parsed) ? 0 : parsed;
}

export interface CreateBroadcastBookingInput {
  customerId: string;
  customerName: string;
  customerPhone: string;
  category: string;
  categoryLabel?: string;
  address: string;
  city?: string;
  landmark?: string;
  description?: string;
  problemDescription?: string;
  estimatedPrice?: number;
  coordinates?: { latitude: number; longitude: number } | null;
}

/**
 * Step 2.1: Creates a real-time searching broadcast booking in Firestore `bookings`.
 * Returns the generated bookingId for immediate redirect to `/bookings/[bookingId]`.
 */
export async function createBroadcastBooking(
  input: CreateBroadcastBookingInput
): Promise<{ bookingId: string; error: string | null }> {
  if (!db) {
    return { bookingId: "", error: "Firestore is not available." };
  }
  if (!input.customerId) {
    return { bookingId: "", error: "Please log in to create a booking request." };
  }

  try {
    const normalizedSlug = normalizeCategorySlug(input.category);
    const catInfo = getCategoryBySlug(normalizedSlug);
    const serviceDisplayName = input.categoryLabel?.trim() || catInfo?.name || input.category.trim() || "Home Service";
    const problemText = (input.problemDescription ?? input.description ?? "").trim();
    const price = input.estimatedPrice ?? catInfo?.startingPrice ?? 250;

    const docRef = await addDoc(
      collection(db, "bookings"),
      sanitizeForFirestore({
        customerId: input.customerId,
        customerName: input.customerName.trim() || "Customer",
        customerPhone: input.customerPhone.trim(),
        category: normalizedSlug,
        categoryLabel: serviceDisplayName,
        service: serviceDisplayName,
        address: input.address.trim(),
        city: (input.city || "Mathura").trim(),
        landmark: (input.landmark || "").trim(),
        problemDescription: problemText,
        description: problemText,
        estimatedPrice: price,
        amount: price,
        totalAmount: price,
        earnings: price,
        status: "searching",
        rejectedBy: [],
        workerId: null,
        workerName: null,
        workerPhone: null,
        workerCategory: null,
        workerImage: "",
        verificationOtp: null,
        otpVerified: false,
        failedOtpAttempts: 0,
        isBroadcast: true,
        date: new Date().toISOString().split("T")[0],
        time: "Immediate",
        coordinates: input.coordinates || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    return { bookingId: docRef.id, error: null };
  } catch (error) {
    console.error("[createBroadcastBooking] Error:", error);
    return {
      bookingId: "",
      error: error instanceof Error ? error.message : "Failed to broadcast booking.",
    };
  }
}

/**
 * Step 2.2: Single-field real-time `onSnapshot` listener for incoming `searching` bookings.
 * Filters safely on the client by case-insensitive category matching and `rejectedBy` exclusion
 * to guarantee ZERO Firestore composite index errors during live demos.
 */
export function subscribeToNearbyRequests(
  workerUid: string,
  workerCategory: string,
  callback: (jobs: BookingDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !workerUid) {
    callback([]);
    return () => { };
  }

  const normalizedWorkerCat = normalizeCategorySlug(workerCategory);
  if (!normalizedWorkerCat) {
    callback([]);
    return () => { };
  }

  // Strictly single-field `where` clause so Firestore never requires a composite index
  const q = query(collection(db, "bookings"), where("status", "==", "searching"));

  return onSnapshot(
    q,
    (snapshot) => {
      const jobs: BookingDoc[] = [];

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data() as Omit<BookingDoc, "id">;
        const booking: BookingDoc = {
          id: docSnap.id,
          ...data,
        };

        // Prevent self-booking loop when a dual-role account tests or switches modes
        if (booking.customerId && booking.customerId === workerUid) {
          return;
        }

        // Exclude if this worker already declined it
        if (Array.isArray(booking.rejectedBy) && booking.rejectedBy.includes(workerUid)) {
          return;
        }

        // Case-insensitive & normalized category match
        const rawBookingCat = (booking.category || booking.categoryLabel || booking.service || "").toLowerCase().trim();
        const normalizedBookingCat = normalizeCategorySlug(rawBookingCat);
        const rawWorkerCat = workerCategory.toLowerCase().trim();

        const isCategoryMatch =
          normalizedBookingCat === normalizedWorkerCat ||
          rawBookingCat === rawWorkerCat ||
          (rawBookingCat.length > 0 && rawWorkerCat.length > 0 && (
            rawBookingCat.includes(rawWorkerCat) || rawWorkerCat.includes(rawBookingCat)
          ));

        if (isCategoryMatch) {
          jobs.push(booking);
        }
      });

      // Sort newest requests first on client
      jobs.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
      callback(jobs);
    },
    (err) => {
      console.warn("[subscribeToNearbyRequests] Listener warning:", err);
      if (onError) onError(err);
    }
  );
}

// Backwards-compatible alias
export const subscribeToIncomingJobs = subscribeToNearbyRequests;

/**
 * Real-time `onSnapshot` listener for all bookings assigned to a specific worker (`accepted`, `in_progress`, `completed`).
 * Single-field query (`where("workerId", "==", workerUid)`) — zero composite index needed.
 */
export function subscribeToWorkerBookings(
  workerUid: string,
  callback: (bookings: BookingDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !workerUid) {
    callback([]);
    return () => { };
  }

  const q = query(collection(db, "bookings"), where("workerId", "==", workerUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const bookings = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<BookingDoc, "id">),
      }));

      bookings.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
      callback(bookings);
    },
    (err) => {
      console.warn("[subscribeToWorkerBookings] Listener warning:", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Real-time `onSnapshot` listener for a single booking document (`/bookings/[id]`).
 */
export function subscribeToBookingById(
  bookingId: string,
  callback: (booking: BookingDoc | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !bookingId) {
    callback(null);
    return () => { };
  }

  const bookingRef = doc(db, "bookings", bookingId);
  return onSnapshot(
    bookingRef,
    (docSnap) => {
      if (!docSnap.exists()) {
        callback(null);
        return;
      }
      callback({
        id: docSnap.id,
        ...(docSnap.data() as Omit<BookingDoc, "id">),
      });
    },
    (err) => {
      console.warn("[subscribeToBookingById] Listener warning:", err);
      if (onError) onError(err);
    }
  );
}

export interface WorkerAcceptProfile {
  uid: string;
  name: string;
  phone?: string;
  category?: string;
  photoURL?: string;
  rating?: number;
}

/**
 * Step 2.3: Atomic acceptance via Firestore `runTransaction`.
 * Ensures ONLY ONE worker can win a `searching` booking, generating the 4-digit doorstep OTP.
 */
export async function acceptBookingAtomic(
  bookingId: string,
  workerProfile: WorkerAcceptProfile
): Promise<{ success: boolean; otp?: string; booking?: BookingDoc; error: string | null }> {
  if (!db) {
    return { success: false, error: "Firestore is not available." };
  }

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const updatedBooking = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(bookingRef);
      if (!snap.exists()) {
        throw new Error("Booking request not found.");
      }

      const data = snap.data() as BookingDoc;
      if (data.customerId && data.customerId === workerProfile.uid) {
        throw new Error("You cannot accept your own booking request.");
      }
      if (data.status !== "searching") {
        throw new Error("Already accepted by another worker");
      }

      const resolvedWorkerCat = workerProfile.category || data.categoryLabel || data.category || "Worker";

      transaction.update(bookingRef, {
        status: "accepted",
        workerId: workerProfile.uid,
        workerName: workerProfile.name,
        workerPhone: workerProfile.phone || "",
        workerCategory: resolvedWorkerCat,
        workerImage: workerProfile.photoURL || "",
        workerRating: workerProfile.rating || 4.9,
        verificationOtp: otp,
        otpVerified: false,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        ...data,
        id: snap.id,
        status: "accepted" as const,
        workerId: workerProfile.uid,
        workerName: workerProfile.name,
        workerPhone: workerProfile.phone || "",
        workerCategory: resolvedWorkerCat,
        workerImage: workerProfile.photoURL || "",
        workerRating: workerProfile.rating || 4.9,
        verificationOtp: otp,
        otpVerified: false,
      };
    });

    if (updatedBooking.customerId) {
      createNotification(
        updatedBooking.customerId,
        "booking_accepted",
        "Worker Assigned!",
        `${workerProfile.name} accepted your ${updatedBooking.categoryLabel || updatedBooking.service} request. Ask for their 4-digit OTP at your doorstep before entry.`,
        bookingId
      ).catch(() => { });
    }

    return { success: true, otp, booking: updatedBooking, error: null };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to accept booking.";
    return { success: false, error: msg };
  }
}

/**
 * Step 2.4: Marks a booking as declined by this worker via `arrayUnion` on `rejectedBy`
 * so this worker stops seeing the popup while nearby peers can still accept it.
 */
export async function declineBooking(
  bookingId: string,
  workerUid: string
): Promise<{ success: boolean; error: string | null }> {
  if (!db) {
    return { success: false, error: "Firestore is not available." };
  }

  try {
    await updateDoc(doc(db, "bookings", bookingId), {
      rejectedBy: arrayUnion(workerUid),
      updatedAt: serverTimestamp(),
    });
    return { success: true, error: null };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to decline booking.",
    };
  }
}

/**
 * Step 2.5: Anti-Fake Doorstep OTP Identity Verification.
 * Customer enters the 4-digit OTP shared by the worker at their doorstep.
 */
export async function verifyDoorstepOtp(
  bookingId: string,
  enteredOtp: string
): Promise<{ valid: boolean; error?: string }> {
  if (!db) {
    return { valid: false, error: "Database is unavailable. Please try again." };
  }

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingRef);

    if (!snap.exists()) {
      return { valid: false, error: "Booking not found." };
    }

    const booking = snap.data() as BookingDoc;
    const expectedOtp = (booking.verificationOtp || "").trim();

    if (!expectedOtp || enteredOtp.trim() !== expectedOtp) {
      await updateDoc(bookingRef, {
        failedOtpAttempts: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => { });

      return {
        valid: false,
        error: "Wrong OTP! Worker verify nahi hua. Fake worker ho sakta hai — kripya entry na dein.",
      };
    }

    await updateDoc(bookingRef, {
      otpVerified: true,
      status: "in_progress",
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (booking.workerId) {
      createNotification(
        booking.workerId,
        "booking_started",
        "OTP Verified by Customer",
        `Customer verified your doorstep OTP for ${booking.categoryLabel || booking.service}. Work is now in progress!`,
        bookingId
      ).catch(() => { });
    }

    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : "OTP verification failed.",
    };
  }
}

/**
 * Backwards-compatible wrapper for verifyDoorstepOtp
 */
export async function verifyWorkerOtp(
  bookingId: string,
  enteredOtp: string
): Promise<{ success: boolean; message?: string }> {
  const res = await verifyDoorstepOtp(bookingId, enteredOtp);
  return {
    success: res.valid,
    message: res.valid
      ? "Worker Verified! Genuine Kaamigo Partner — Safe to Allow Entry."
      : res.error,
  };
}

/**
 * Task 2.6: Marks an active in-progress job as completed.
 */
export async function completeBooking(
  bookingId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!db) {
    return { success: false, error: "Firestore is not available." };
  }

  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingRef);

    await updateDoc(bookingRef, {
      status: "completed",
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (snap.exists()) {
      const booking = snap.data() as BookingDoc;
      if (booking.customerId) {
        createNotification(
          booking.customerId,
          "booking_completed",
          "Service Completed",
          `Your ${booking.service} job has been marked completed. Thank you for using Kaamigo!`,
          bookingId
        ).catch(() => { });
      }
    }

    return { success: true, error: null };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to complete booking.",
    };
  }
}


