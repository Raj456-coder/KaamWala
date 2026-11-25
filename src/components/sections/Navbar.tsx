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
  Award,
  Sparkles,
  CreditCard,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import LogoutButton from "@/components/ui/LogoutButton";
import { cn } from "@/lib/utils";
import { getUnreadCount } from "@/services/notificationService";
import NotificationCenter from "@/components/notifications/NotificationCenter";

// Core primary links displayed directly in the header
const primaryNavLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/categories", label: "Categories" },
  { href: "/search", label: "Find Workers" },
];

// Secondary links grouped in the "More" dropdown on desktop
const secondaryNavLinks = [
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
  const [unreadCount, setUnreadCount] = useState(0);
  const { theme, toggleTheme } = useTheme();
  const { user, role } = useAuth();
  const notificationRef = useRef<HTMLDivElement>(null);
  const moreDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const isMoreActive = () => {
    const morePaths = [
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

  // Click outside detection for Notification popover and More dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setIsNotificationOpen(false);
      }
      if (
        moreDropdownRef.current &&
        !moreDropdownRef.current.contains(target)
      ) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard navigation: Close popovers on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMoreOpen(false);
        setIsNotificationOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setIsMoreOpen(false);
    setIsNotificationOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 transition-all duration-200",
        isScrolled
          ? "bg-white/95 dark:bg-slate-900/95 shadow-xs border-b border-gray-200 dark:border-slate-800 backdrop-blur-md"
          : "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800/60"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between h-16 lg:h-18 w-full">
          {/* 1. Left Section: Logo */}
          <div className="flex items-center flex-shrink-0">
            <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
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
              <span className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Kaami<span className="text-orange-500">go</span>
              </span>
            </Link>
          </div>

          {/* 2. Center Section: Navigation Links (Strictly Home, Services, Categories, Find Workers, More) */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Main Navigation">
            {primaryNavLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-all px-3 py-1.5 rounded-lg whitespace-nowrap flex items-center",
                    active
                      ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50 border border-orange-200/60 dark:border-orange-800/40"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {/* More Dropdown Menu */}
            <div className="relative inline-flex items-center" ref={moreDropdownRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen(!isMoreOpen)}
                className={cn(
                  "text-sm font-medium transition-all px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap",
                  isMoreActive() || isMoreOpen
                    ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50 border border-orange-200/60 dark:border-orange-800/40"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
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
                    className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-800 p-1.5 z-50 py-1"
                  >
                    <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Explore & Info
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
                          <link.icon className={cn("w-4 h-4 flex-shrink-0", active ? "text-orange-500" : "text-slate-400")} />
                          {link.label}
                        </Link>
                      );
                    })}

                    {/* Logged in supplementary shortcuts inside dropdown */}
                    {user && (
                      <>
                        <div className="my-1 border-t border-gray-100 dark:border-slate-800" />
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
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
                          <Heart className={cn("w-4 h-4 flex-shrink-0", isLinkActive("/favorites") ? "text-orange-500" : "text-slate-400")} />
                          Saved Workers
                        </Link>

                        {role === "worker" && (
                          <Link
                            href="/subscriptions"
                            onClick={() => setIsMoreOpen(false)}
                            className={cn(
                              "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                              isLinkActive("/subscriptions")
                                ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50"
                                : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            )}
                          >
                            <Award className={cn("w-4 h-4 flex-shrink-0", isLinkActive("/subscriptions") ? "text-orange-500" : "text-slate-400")} />
                            Worker Plans
                          </Link>
                        )}

                        {role === "customer" && (
                          <>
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
                              <Sparkles className={cn("w-4 h-4 flex-shrink-0", isLinkActive("/membership") ? "text-orange-500" : "text-slate-400")} />
                              Membership
                            </Link>
                            <Link
                              href="/billing"
                              onClick={() => setIsMoreOpen(false)}
                              className={cn(
                                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                                isLinkActive("/billing")
                                  ? "text-orange-600 dark:text-orange-400 font-semibold bg-orange-50 dark:bg-orange-950/50 border-0"
                                  : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                              )}
                            >
                              <CreditCard className={cn("w-4 h-4 flex-shrink-0", isLinkActive("/billing") ? "text-orange-500" : "text-slate-400")} />
                              Billing History
                            </Link>
                          </>
                        )}
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* 3. Right Section: Utility & Auth (Moon Icon, Bell Icon, Dashboard, Profile, Logout) */}
          <div className="hidden lg:flex items-center gap-4 flex-shrink-0">
            {/* Moon Icon Toggle (Fixed Width/Height Placeholder) */}
            <div className="w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center flex-shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 flex items-center justify-center"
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
            </div>

            {/* Bell Icon */}
            {user && (
              <div className="relative flex items-center flex-shrink-0" ref={notificationRef}>
                <button
                  type="button"
                  onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                  className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 flex items-center justify-center"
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
                      className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-slate-800 z-50 overflow-hidden"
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

            {/* Dashboard Button & Profile / Auth Actions */}
            {user ? (
              <>
                <Link href="/dashboard" id="nav-dashboard-btn" className="flex-shrink-0">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<LayoutDashboard className="w-4 h-4" />}
                    className="bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold shadow-xs"
                  >
                    Dashboard
                  </Button>
                </Link>

                <Link
                  href="/profile"
                  id="nav-user-profile-btn"
                  className="flex items-center gap-2 p-1 pl-1 pr-2.5 rounded-full border border-gray-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-500 transition-colors bg-white dark:bg-slate-900 flex-shrink-0"
                  title={user?.displayName || user?.email || "Profile"}
                  aria-label="User profile"
                >
                  {user?.photoURL ? (
                    <Image
                      src={user.photoURL}
                      alt={user?.displayName || "Avatar"}
                      width={28}
                      height={28}
                      className="w-7 h-7 rounded-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900 flex items-center justify-center font-bold text-xs uppercase">
                      {user?.displayName
                        ? user.displayName.slice(0, 2)
                        : user?.email
                          ? user.email.slice(0, 2)
                          : <User className="w-3.5 h-3.5" />}
                    </div>
                  )}
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200 hidden xl:inline-block max-w-[120px] truncate">
                    {user?.displayName || user?.email?.split("@")[0] || "Profile"}
                  </span>
                  {role && (
                    <Badge variant={role === "worker" ? "primary" : "neutral"} size="sm" className="hidden 2xl:inline-flex">
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </Badge>
                  )}
                </Link>

                <div className="flex-shrink-0">
                  <LogoutButton variant="ghost" size="sm" />
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="flex-shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<LogIn className="w-4 h-4" />}
                    className="border-gray-200 dark:border-slate-700 hover:border-orange-300 font-medium text-slate-700 dark:text-slate-200"
                  >
                    Login
                  </Button>
                </Link>
                <Link href="/register" className="flex-shrink-0">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<UserPlus className="w-4 h-4" />}
                    className="bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold shadow-xs"
                  >
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Right Bar (Theme, Notification, Hamburger) */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2">
            <button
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

            {user && (
              <div className="relative" ref={notificationRef}>
                <button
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
                      className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-slate-800 z-50 overflow-hidden"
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
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-800 dark:text-slate-200"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 shadow-xl overflow-hidden"
          >
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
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

              <div className="my-2 border-t border-gray-100 dark:border-slate-800" />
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
                  <div className="my-2 border-t border-gray-100 dark:border-slate-800" />
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    My Account
                  </div>

                  <Link
                    href="/membership"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "px-3.5 py-2 rounded-lg transition-colors font-medium text-sm flex items-center gap-2.5",
                      isLinkActive("/favorites")
                        ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                  >
                    <Heart className="w-4 h-4 text-slate-400" />
                    Saved Workers
                  </Link>

                  {role === "worker" && (
                    <Link
                      href="/subscriptions"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "px-3.5 py-2 rounded-lg transition-colors font-medium text-sm flex items-center gap-2.5",
                        isLinkActive("/subscriptions")
                          ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <Award className="w-4 h-4 text-slate-400" />
                      Worker Plans
                    </Link>
                  )}

                  {role === "customer" && (
                    <>
                      <Link
                        href="/membership"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "px-3.5 py-2 rounded-lg transition-colors font-medium text-sm flex items-center gap-2.5",
                          isLinkActive("/membership")
                            ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        <Sparkles className="w-4 h-4 text-slate-400" />
                        Membership
                      </Link>
                      <Link
                        href="/billing"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "px-3.5 py-2 rounded-lg transition-colors font-medium text-sm flex items-center gap-2.5",
                          isLinkActive("/billing")
                            ? "bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/60 dark:text-orange-400"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        Billing History
                      </Link>
                    </>
                  )}
                </>
              )}

              {/* Bottom user profile card and actions */}
              <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-slate-800">
                {user ? (
                  <>
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl mb-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-gray-200/60 dark:border-slate-700/60"
                      id="mobile-nav-profile-btn"
                    >
                      {user?.photoURL ? (
                        <Image
                          src={user.photoURL}
                          alt={user?.displayName || "Avatar"}
                          width={40}
                          height={40}
                          className="w-10 h-10 rounded-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border border-orange-200 flex items-center justify-center font-bold text-sm uppercase">
                          {user?.displayName
                            ? user.displayName.slice(0, 2)
                            : user?.email
                              ? user.email.slice(0, 2)
                              : <User className="w-5 h-5" />}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {user?.displayName || user?.email?.split("@")[0] || "User"}
                        </p>
                        {user?.email && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                        )}
                      </div>
                      {role && (
                        <Badge variant={role === "worker" ? "primary" : "neutral"} size="sm">
                          {role.charAt(0).toUpperCase() + role.slice(1)}
                        </Badge>
                      )}
                    </Link>

                    <Link
                      href="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full"
                      id="mobile-nav-dashboard-btn"
                    >
                      <Button
                        variant="primary"
                        className="w-full justify-center bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold shadow-xs"
                        leftIcon={<LayoutDashboard className="w-4 h-4" />}
                      >
                        Dashboard
                      </Button>
                    </Link>

                    <LogoutButton
                      variant="ghost"
                      className="w-full justify-center text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                      onSuccess={() => setIsMobileMenuOpen(false)}
                    />
                  </>
                ) : (
                  <div className="flex flex-col gap-2 pt-1">
                    <Link href="/login" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                      <Button variant="outline" className="w-full justify-center font-medium">
                        Login
                      </Button>
                    </Link>
                    <Link href="/register" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                      <Button variant="primary" className="w-full justify-center bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-xs">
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
