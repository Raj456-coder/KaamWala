"use client";

import { useState, useEffect, useCallback } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PwaInstallState {
  canInstall: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  isInstalled: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

// Module-level store so `beforeinstallprompt` persists across Next.js route navigations
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalInstalled = false;
let listenersAttached = false;
const promptSubscribers = new Set<() => void>();

function notifySubscribers() {
  promptSubscribers.forEach((cb) => cb());
}

function attachGlobalListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true;
  if (standalone) {
    globalInstalled = true;
  }

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener("appinstalled", () => {
    globalDeferredPrompt = null;
    globalInstalled = true;
    notifySubscribers();
  });
}

export function usePwaInstall(): PwaInstallState {
  const [, setTick] = useState(0);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    attachGlobalListeners();

    const ua = window.navigator.userAgent || "";
    setIsIos(/iphone|ipad|ipod/i.test(ua));
    setIsAndroid(/android/i.test(ua));

    const standaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    setIsStandalone(standaloneMode);
    if (standaloneMode) {
      globalInstalled = true;
    }

    const onUpdate = () => setTick((t) => t + 1);
    promptSubscribers.add(onUpdate);
    return () => {
      promptSubscribers.delete(onUpdate);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!globalDeferredPrompt) {
      return "unavailable" as const;
    }
    try {
      await globalDeferredPrompt.prompt();
      const choice = await globalDeferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        globalDeferredPrompt = null;
        globalInstalled = true;
        notifySubscribers();
      }
      return choice.outcome;
    } catch {
      return "unavailable" as const;
    }
  }, []);

  return {
    canInstall: Boolean(globalDeferredPrompt),
    isIos,
    isAndroid,
    isStandalone,
    isInstalled: globalInstalled || isStandalone,
    promptInstall,
  };
}

export default usePwaInstall;
