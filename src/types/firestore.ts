export type UserRole = "customer" | "worker" | "admin";
export type AppRoleMode = "customer" | "worker";

export interface CustomerProfileSummary {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  updatedAt?: Date;
}

export interface WorkerProfileSummary {
  category?: string;
  isOnline?: boolean;
  experience?: number;
  city?: string;
  rating?: number;
  updatedAt?: Date;
}

export interface FirestoreUser {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  roles?: AppRoleMode[];
  activeMode?: AppRoleMode;
  hasCustomerProfile?: boolean;
  hasWorkerProfile?: boolean;
  customerProfile?: CustomerProfileSummary;
  workerProfile?: WorkerProfileSummary;
  photoURL?: string;
  city?: string;
  category?: string;
  isOnline?: boolean;
  freeBookingsUsed?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerAddress {
  id: string;
  label: "Home" | "Work" | "Other" | string;
  address: string;
  landmark?: string;
  city?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

export interface CustomerDoc {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  photoURL?: string;
  role: "customer";
  bookings: string[];
  savedWorkers: string[];
  reviewsGiven: string[];
  walletBalance?: number;
  freeBookingsUsed?: number;
  savedAddresses?: CustomerAddress[];
  createdAt: Date;
  updatedAt: Date;
}

export type WorkerVerificationStatus = "pending" | "under_review" | "verified" | "rejected" | "suspended";

export interface WorkerVerificationDoc {
  id: string;
  workerId: string;
  status: WorkerVerificationStatus;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  rejectionReason?: string;
  adminNotes?: string;
  documentReferences: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogDoc {
  id: string;
  adminId: string;
  action: string;
  targetType: "worker" | "advertiser" | "booking" | "user" | "system" | "subscription" | "membership" | "contact_unlock";
  targetId: string;
  reason?: string;
  createdAt: Date;
}

export interface WorkerDoc {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  photoURL?: string;
  role: "worker";
  category?: string;
  categorySlug?: string;
  hourlyRate?: number;

  personalInfo: {
    fullName: string;
    email: string;
    phone?: string;
    address?: string;
  };

  professionalInfo: {
    profession: string;
    experience: number;
    hourlyRate: number;
    minVisitCharge?: number;
    description: string;
    skills: string[];
    languages: string[];
    category: string;
  };

  documents: {
    aadhaar?: { url: string; uploadedAt: Date };
    pan?: { url: string; uploadedAt: Date };
    profilePhoto?: { url: string; uploadedAt: Date };
    experienceCert?: { url: string; uploadedAt: Date };
    policeVerification?: { url: string; uploadedAt: Date };
  };

  availability: {
    serviceRadius: number;
    availableDays: string[];
    workingHours: {
      start: string;
      end: string;
    };
    emergencyService: boolean;
    homeVisit: boolean;
  };

  serviceArea: {
    state: string;
    city: string;
    pincode: string;
    area?: string;
    latitude?: number;
    longitude?: number;
    lat?: number;
    lng?: number;
    geohash?: string;
    locationUpdatedAt?: Date;
  };
  geohash?: string;
  lat?: number;
  lng?: number;

  verificationStatus: WorkerVerificationStatus;
  verificationDocuments?: {
    identityProof?: { url: string; uploadedAt: Date };
    skillProof?: { url: string; uploadedAt: Date };
    experienceProof?: { url: string; uploadedAt: Date };
  };
  suspension?: {
    suspendedAt: Date;
    suspendedBy: string;
    reason: string;
  };
  rating: number;
  reviewCount: number;
  reviews: string[];
  isAvailable: boolean;
  isOnline?: boolean;
  isVerified: boolean;
  joinedDate: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDoc {
  id: string;
  customerId: string;
  workerId: string | null;
  customerName?: string;
  customerPhone?: string;
  workerName: string | null;
  workerPhone?: string | null;
  workerCategory?: string | null;
  workerImage?: string;
  workerRating?: number;
  category?: string;
  categoryLabel?: string;
  city?: string;
  service: string;
  description?: string;
  problemDescription?: string;
  date: string;
  time?: string;
  address?: string;
  landmark?: string;
  notes?: string;
  duration?: string;
  status:
  | "searching"
  | "pending"
  | "accepted"
  | "rejected"
  | "confirmed"
  | "in-progress"
  | "in_progress"
  | "completed"
  | "cancelled";
  estimatedPrice?: number;
  totalAmount: number;
  amount: number;
  earnings?: number;
  platformFee?: number;
  isFreeBooking?: boolean;
  startOtp?: string;
  verificationOtp?: string | null;
  otpVerified?: boolean;
  failedOtpAttempts?: number;
  otpGeneratedAt?: Date | string;
  otpVerifiedAt?: Date | string;
  verifiedAt?: Date | string;
  completedAt?: Date | string;
  rejectedBy?: string[];
  cancellationRefund?: number;
  refundStatus?: "credited_to_wallet" | "no_refund_after_10min" | "none";
  isBroadcast?: boolean;
  broadcastedWorkerIds?: string[];
  broadcastExpiresAt?: Date | string;
  broadcastTimeoutSeconds?: number;
  acceptedAt?: Date | string;
  coordinates?: {
    latitude: number;
    longitude: number;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkerScheduleDoc {
  id: string;
  workerId: string;
  date: string; // YYYY-MM-DD
  bookedSlots: string[]; // e.g. ["09:00", "09:30", "14:00"]
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewDoc {
  id: string;
  bookingId: string;
  customerId: string;
  workerId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  customerId: string;
  workerId: string;
  amount: number;
  currency: string;
  status: "success" | "failed" | "pending";
  method: string;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  createdAt: Date;
}

export interface CategoryDoc {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  workerCount: number;
  image: string;
  createdAt: Date;
}

export interface CityDoc {
  id: string;
  name: string;
  state: string;
  slug: string;
  active: boolean;
  createdAt: Date;
}

export type NotificationType =
  | "booking_created"
  | "booking_accepted"
  | "booking_started"
  | "booking_rejected"
  | "booking_cancelled"
  | "booking_completed"
  | "review_received"
  | "subscription_updated"
  | "membership_updated"
  | "contact_unlocked"
  | "advertisement_updated"
  | "payment_received"
  | "system";

export interface NotificationDoc {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId?: string;
  read: boolean;
  createdAt: Date;
}

export interface AdminStats {
  totalUsers: number;
  totalWorkers: number;
  verifiedWorkers: number;
  pendingVerifications: number;
  activeBookings: number;
  completedBookings: number;
  totalTransactions: number;
  activeAdvertisements: number;
}
