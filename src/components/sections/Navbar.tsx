"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  LogIn,
  LogOut,
  UserPlus,
  Moon,
  Sun,
  Bell,
  Heart,
  LayoutDashboard,
  User,
  ChevronDown,
  Info,
  Phone,
  HelpCircle,
  Megaphone,
  Sparkles,
  CreditCard,
  Radio,
  History,
  Power,
  ArrowLeftRight,
  Briefcase,
  Users,
  Smartphone,
  Settings,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { useWorkerAlerts } from "@/context/WorkerAlertContext";
import { logoutUser } from "@/services/authService";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import LogoutButton from "@/components/ui/LogoutButton";
import { cn } from "@/lib/utils";
import { getUnreadCount } from "@/services/notificationService";
import NotificationCenter from "@/components/notifications/NotificationCenter";

// Customer primary navigation links
const primaryNavLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/categories", label: "Categories" },
  { href: "/search", label: "Find Workers" },
];

// Secondary links grouped in the "More" dropdown on desktop (Customer mode)
const secondaryNavLinks = [
  { href: "/download", label: "Get Kaamigo App", icon: Smartphone },
  { href: "/about", label: "About Us", icon: Info },
  { href: "/contact", label: "Contact", icon: Phone },
  { href: "/faq", label: "FAQ", icon: HelpCircle },
  { href: "/advertise", label: "Advertise", icon: Megaphone },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const {
    user,
    userProfile,
    role,
    roles,
    activeMode,
    hasWorkerProfile,
    isWorker: isWorkerAuth,
    switchMode,
  } = useAuth();
  const { nearbyRequests, isOnline, toggleOnline } = useWorkerAlerts();

  const notificationRef = useRef<HTMLDivElement>(null);
  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);

  const isWorker = Boolean(
    user && role !== "admin" && (activeMode === "worker" || isWorkerAuth)
  );
  const canSwitchToWorkerDirectly = roles.includes("worker") || hasWorkerProfile;

  const handleModeSwitch = async (target: "customer" | "worker") => {
    if (switchingMode) return;
    setSwitchingMode(true);
    try {
      await switchMode(target);
      setIsAccountOpen(false);
      setIsMobileMenuOpen(false);
    } finally {
      setSwitchingMode(false);
    }
  };

  const handleDropdownLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutUser();
    setIsAccountOpen(false);
    setLoggingOut(false);
    window.location.href = "/login";
  };

  // Concise 3-link Partner Center Navigation so laptop viewports never overflow
  const partnerNavLinks = [
    { href: "/worker-dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/worker-dashboard?tab=nearby",
      label: "Requests",
      icon: Radio,
      badgeCount: nearbyRequests.length,
      pulse: true,
    },
    {
      href: "/worker-dashboard?tab=history",
      label: "Earnings",
      icon: History,
    },
  ];

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/worker-dashboard?")) {
      return false;
    }
    return pathname.startsWith(href);
  };

  const isMoreActive = () => {
    const morePaths = [
      "/download",
      "/about",
      "/contact",
      "/faq",
      "/advertise",
      "/favorites",
      "/subscriptions",
      "/membership",
      "/billing",
    ];
    return morePaths.some((path) => isLinkActive(path));
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchUnread = async () => {
      const { count } = await getUnreadCount(user.uid);
      if (!cancelled) {
        setUnreadCount(count);
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setIsNotificationOpen(false);
      }
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(target)) {
        setIsMoreOpen(false);
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(target)) {
        setIsAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMoreOpen(false);
        setIsNotificationOpen(false);
        setIsAccountOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    setIsMoreOpen(false);
    setIsNotificationOpen(false);
    setIsAccountOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const fullName =
    userProfile?.name ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    user?.phoneNumber ||
    "User";

  const firstName = fullName.trim().split(/\s+/)[0] || fullName;

  const dashboardHref = isWorker
    ? "/worker-dashboard"
    : role === "admin"
      ? "/admin"
      : "/dashboard";

  const profileHref = isWorker ? "/worker-dashboard?tab=profile" : "/profile";

  const roleBadgeLabel = isWorker
    ? "Worker Partner"
    : role === "admin"
      ? "Admin"
      : "Customer";

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 transition-all duration-200",
        isScrolled
          ? "bg-white/95 dark:bg-slate-900/95 shadow-xs border-b border-slate-200 dark:border-slate-800 backdrop-blur-md"
          : "bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/60"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* 1. Left Zone: Brand Logo */}
        <div className="flex items-center shrink-0">
          <Link
            href={isWorker ? "/worker-dashboard" : "/"}
            className="flex items-center gap-2 font-bold tracking-tight"
          >
            <div className="w-9 h-9 flex-shrink-0 flex items-center justify-center bg-transparent">
              <Image
                src="/logo.png?v=2"
                alt="Kaamigo Logo"
                width={36}
                height={36}
                className="object-contain w-full h-full bg-transparent"
                priority
                unoptimized={true}
              />
            </div>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                Kaami<span className="text-orange-500">go</span>
              </span>
              {isWorker && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-orange-500 text-white whitespace-nowrap">
                  PARTNER
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* 2. Center Zone: Concise Navigation Links */}
        {isWorker ? (
          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label="Worker Partner Navigation"
          >
            {partnerNavLinks.map((link) => {
              const Icon = link.icon;
              const active =
                link.href === "/worker-dashboard" && pathname === "/worker-dashboard";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "whitespace-nowrap text-sm font-medium px-3 py-2 rounded-lg transition-all flex items-center gap-1.5",
                    active
                      ? "text-orange-600 font-semibold bg-orange-50 border border-orange-200/70"
                      : "text-slate-600 hover:text-[#0F172A] hover:bg-slate-100"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{link.label}</span>
                  {typeof link.badgeCount === "number" && link.badgeCount > 0 && (
                    <span
                      className={cn(
                        "ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold text-white leading-none",
                        link.pulse ? "bg-orange-500 animate-pulse" : "bg-emerald-600"
                      )}
                    >
                      {link.badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
            {primaryNavLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "whitespace-nowrap text-sm font-medium px-3 py-2 rounded-lg transition-all flex items-center",
                    active
                      ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50 border border-orange-200/60 dark:border-orange-800/40"
                      : "text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {/* More Dropdown Menu (Customer Mode) */}
            <div className="relative inline-flex items-center" ref={moreDropdownRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen(!isMoreOpen)}
                className={cn(
                  "whitespace-nowrap text-sm font-medium px-3 py-2 rounded-lg transition-all flex items-center gap-1.5",
                  isMoreActive() || isMoreOpen
                    ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50 border border-orange-200/60 dark:border-orange-800/40"
                    : "text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
                aria-expanded={isMoreOpen}
                aria-haspopup="true"
              >
                <span>More</span>
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200",
                    isMoreOpen && "rotate-180"
                  )}
                />
              </button>

              <AnimatePresence>
                {isMoreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 p-1.5 z-50 py-1.5"
                  >
                    <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Explore &amp; Info
                    </div>
                    {secondaryNavLinks.map((link) => {
                      const active = isLinkActive(link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setIsMoreOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                            active
                              ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50"
                              : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          )}
                        >
                          <link.icon
                            className={cn(
                              "w-4 h-4 flex-shrink-0",
                              active ? "text-orange-500" : "text-slate-400"
                            )}
                          />
                          {link.label}
                        </Link>
                      );
                    })}

                    {user && (
                      <>
                        <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                        <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          My Account
                        </div>
                        <Link
                          href="/favorites"
                          onClick={() => setIsMoreOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                            isLinkActive("/favorites")
                              ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50"
                              : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          )}
                        >
                          <Heart className="w-4 h-4 flex-shrink-0 text-slate-400" />
                          Saved Workers
                        </Link>
                        <Link
                          href="/membership"
                          onClick={() => setIsMoreOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                            isLinkActive("/membership")
                              ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50"
                              : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          )}
                        >
                          <Sparkles className="w-4 h-4 flex-shrink-0 text-slate-400" />
                          Membership
                        </Link>
                        <Link
                          href="/billing"
                          onClick={() => setIsMoreOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                            isLinkActive("/billing")
                              ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50"
                              : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          )}
                        >
                          <CreditCard className="w-4 h-4 flex-shrink-0 text-slate-400" />
                          Billing History
                        </Link>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        )}

        {/* 3. Right Zone: Duty Pill, Bell, Mode Switcher & Account Dropdown */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {isWorker && user && (
            <button
              type="button"
              onClick={toggleOnline}
              title="Click to toggle Online / Offline duty"
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-full border transition-all cursor-pointer whitespace-nowrap",
                isOnline
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                  : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200"
              )}
            >
              <span className="relative flex h-2 w-2">
                {isOnline && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                )}
                <span
                  className={cn(
                    "relative inline-flex rounded-full h-2 w-2",
                    isOnline ? "bg-emerald-500" : "bg-slate-400"
                  )}
                />
              </span>
              <span>{isOnline ? "ONLINE" : "OFFLINE"}</span>
            </button>
          )}

          {!isWorker && (
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 flex items-center justify-center"
              aria-label="Toggle theme"
            >
              {mounted ? (
                theme === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-500" />
                ) : (
                  <Moon className="w-4 h-4 text-orange-500" />
                )
              ) : (
                <div className="w-4 h-4" />
              )}
            </button>
          )}

          {user && (
            <div className="relative flex items-center" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 flex items-center justify-center"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {isNotificationOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden"
                  >
                    <NotificationCenter
                      userId={user.uid}
                      onNavigate={() => setIsNotificationOpen(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {user ? (
            <>
              {/* 1-Click Mode Switcher Button */}
              {role !== "admin" && (
                <button
                  type="button"
                  disabled={switchingMode}
                  onClick={() => handleModeSwitch(isWorker ? "customer" : "worker")}
                  id="nav-mode-switch-btn"
                  className={cn(
                    "whitespace-nowrap text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1.5",
                    isWorker
                      ? "border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50"
                      : "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                  )}
                >
                  {isWorker ? (
                    <>
                      <Users className="w-3.5 h-3.5 text-orange-500" />
                      <span>Switch to Customer</span>
                    </>
                  ) : canSwitchToWorkerDirectly ? (
                    <>
                      <ArrowLeftRight className="w-3.5 h-3.5 text-orange-600" />
                      <span>Worker Mode</span>
                    </>
                  ) : (
                    <>
                      <Briefcase className="w-3.5 h-3.5 text-orange-600" />
                      <span>Become a Worker</span>
                    </>
                  )}
                </button>
              )}

              {/* Account Dropdown Menu */}
              <div className="relative" ref={accountDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsAccountOpen(!isAccountOpen)}
                  id="nav-user-profile-btn"
                  className="flex items-center gap-2 p-1 pr-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-orange-300 transition-colors cursor-pointer"
                  aria-expanded={isAccountOpen}
                  aria-haspopup="true"
                  title={fullName}
                >
                  {user?.photoURL ? (
                    <Image
                      src={user.photoURL}
                      alt={fullName}
                      width={28}
                      height={28}
                      className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                      unoptimized
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center font-bold text-xs uppercase flex-shrink-0">
                      {firstName.slice(0, 2)}
                    </div>
                  )}
                  <span className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-slate-200 max-w-[96px] truncate">
                    {firstName}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 text-slate-500 transition-transform duration-150 flex-shrink-0",
                      isAccountOpen && "rotate-180"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {isAccountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                          {fullName}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                              isWorker
                                ? "bg-orange-50 text-orange-700 border border-orange-200"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                            )}
                          >
                            {roleBadgeLabel}
                          </span>
                        </div>
                      </div>

                      <div className="py-1 px-1.5 space-y-0.5">
                        <Link
                          href={dashboardHref}
                          onClick={() => setIsAccountOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-orange-500 flex-shrink-0" />
                          <span>Dashboard</span>
                        </Link>
                        <Link
                          href={profileHref}
                          onClick={() => setIsAccountOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Settings className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          <span>My Profile &amp; Settings</span>
                        </Link>
                        {role !== "admin" && (
                          <button
                            type="button"
                            disabled={switchingMode}
                            onClick={() => handleModeSwitch(isWorker ? "customer" : "worker")}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-orange-700 hover:bg-orange-50 transition-colors text-left cursor-pointer"
                          >
                            <ArrowLeftRight className="w-4 h-4 text-orange-500 flex-shrink-0" />
                            <span>
                              {isWorker
                                ? "Switch to Customer Mode"
                                : canSwitchToWorkerDirectly
                                  ? "Switch to Worker Mode"
                                  : "Become a Worker"}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <div className="px-1.5">
                        <button
                          type="button"
                          disabled={loggingOut}
                          onClick={handleDropdownLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors text-left cursor-pointer disabled:opacity-50"
                        >
                          <LogOut className="w-4 h-4 flex-shrink-0" />
                          <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<LogIn className="w-4 h-4" />}
                  className="border-slate-200 dark:border-slate-700 hover:border-orange-300 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<UserPlus className="w-4 h-4" />}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold whitespace-nowrap"
                >
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Right Bar (< lg) */}
        <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
          {isWorker && user && (
            <button
              type="button"
              onClick={toggleOnline}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border whitespace-nowrap",
                isOnline
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                  : "bg-slate-100 text-slate-600 border-slate-300"
              )}
            >
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                )}
              />
              <span>{isOnline ? "ONLINE" : "OFFLINE"}</span>
            </button>
          )}

          {!isWorker && (
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300"
              aria-label="Toggle theme"
            >
              {mounted ? (
                theme === "dark" ? (
                  <Sun className="w-5 h-5 text-amber-500" />
                ) : (
                  <Moon className="w-5 h-5 text-orange-500" />
                )
              ) : (
                <div className="w-5 h-5" />
              )}
            </button>
          )}

          {user && (
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative text-slate-600 dark:text-slate-300"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {isNotificationOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden"
                  >
                    <NotificationCenter
                      userId={user.uid}
                      onNavigate={() => setIsNotificationOpen(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-800 dark:text-slate-200"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu (< lg) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
          >
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
              {isWorker ? (
                <>
                  <div className="px-3 py-1 text-xs font-semibold text-orange-600 uppercase tracking-wider">
                    Kaamigo Partner Menu
                  </div>
                  {partnerNavLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="px-3.5 py-2.5 rounded-lg transition-colors font-semibold text-sm flex items-center justify-between text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-orange-500" />
                          {link.label}
                        </span>
                        {typeof link.badgeCount === "number" && link.badgeCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-500 text-white">
                            {link.badgeCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                  <Link
                    href="/worker-dashboard?tab=profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-lg transition-colors font-semibold text-sm flex items-center gap-2.5 text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                  >
                    <User className="w-4 h-4 text-orange-500" />
                    <span>My Profile &amp; Settings</span>
                  </Link>

                  <div className="my-2 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      toggleOnline();
                      setIsMobileMenuOpen(false);
                    }}
                    className={cn(
                      "px-3.5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-between border",
                      isOnline
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-slate-100 border-slate-200 text-slate-700"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Power className="w-4 h-4" />
                      Duty Status
                    </span>
                    <span>{isOnline ? "ONLINE" : "OFFLINE"}</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Menu
                  </div>
                  {primaryNavLinks.map((link) => {
                    const active = isLinkActive(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "px-3.5 py-2.5 rounded-lg transition-colors font-medium text-sm flex items-center justify-between",
                          active
                            ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400 border-l-2 border-orange-500"
                            : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        {link.label}
                      </Link>
                    );
                  })}

                  <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    More Information
                  </div>
                  {secondaryNavLinks.map((link) => {
                    const active = isLinkActive(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "px-3.5 py-2 rounded-lg transition-colors font-medium text-sm flex items-center gap-2.5",
                          active
                            ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        <link.icon className="w-4 h-4 text-slate-400" />
                        {link.label}
                      </Link>
                    );
                  })}

                  {user && (
                    <>
                      <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                      <div className="px-3 py-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        My Account
                      </div>
                      <Link
                        href="/favorites"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="px-3.5 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Heart className="w-4 h-4 text-slate-400" />
                        Saved Workers
                      </Link>
                      <Link
                        href="/membership"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="px-3.5 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Sparkles className="w-4 h-4 text-slate-400" />
                        Membership
                      </Link>
                      <Link
                        href="/billing"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="px-3.5 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        Billing History
                      </Link>
                    </>
                  )}
                </>
              )}

              {/* Mobile User Card & Actions */}
              <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                {user ? (
                  <>
                    <Link
                      href={profileHref}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl mb-1 hover:bg-slate-100 transition-colors border border-slate-200/70"
                      id="mobile-nav-profile-btn"
                    >
                      {user?.photoURL ? (
                        <Image
                          src={user.photoURL}
                          alt={fullName}
                          width={40}
                          height={40}
                          className="w-10 h-10 rounded-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center font-bold text-sm uppercase">
                          {firstName.slice(0, 2)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {fullName}
                        </p>
                        {user?.email && (
                          <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        )}
                      </div>
                      <Badge variant={isWorker ? "primary" : "neutral"} size="sm">
                        {roleBadgeLabel}
                      </Badge>
                    </Link>

                    {!isWorker && (
                      <Link
                        href={dashboardHref}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="w-full"
                        id="mobile-nav-dashboard-btn"
                      >
                        <Button
                          variant="primary"
                          className="w-full justify-center bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-xs"
                          leftIcon={<LayoutDashboard className="w-4 h-4" />}
                        >
                          Dashboard
                        </Button>
                      </Link>
                    )}

                    {role !== "admin" && (
                      <button
                        type="button"
                        disabled={switchingMode}
                        onClick={() => handleModeSwitch(isWorker ? "customer" : "worker")}
                        id="mobile-nav-mode-switch-btn"
                        className={cn(
                          "w-full px-3.5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border transition-colors",
                          isWorker
                            ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                            : "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
                        )}
                      >
                        {isWorker ? (
                          <>
                            <Users className="w-4 h-4 text-orange-500" />
                            <span>Switch to Customer</span>
                          </>
                        ) : canSwitchToWorkerDirectly ? (
                          <>
                            <ArrowLeftRight className="w-4 h-4 text-orange-600" />
                            <span>Switch to Worker Mode</span>
                          </>
                        ) : (
                          <>
                            <Briefcase className="w-4 h-4 text-orange-600" />
                            <span>Become a Worker</span>
                          </>
                        )}
                      </button>
                    )}

                    <LogoutButton
                      variant="ghost"
                      className="w-full justify-center text-red-600 hover:bg-red-50"
                      onSuccess={() => setIsMobileMenuOpen(false)}
                    />
                  </>
                ) : (
                  <div className="flex flex-col gap-2 pt-1">
                    <Link
                      href="/login"
                      className="w-full"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Button variant="outline" className="w-full justify-center font-medium">
                        Login
                      </Button>
                    </Link>
                    <Link
                      href="/register"
                      className="w-full"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Button
                        variant="primary"
                        className="w-full justify-center bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-xs"
                      >
                        Register
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
