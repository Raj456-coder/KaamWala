"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  MapPin,
  Navigation,
  Radio,
  Search,
  CheckCircle2,
  Star,
  DollarSign,
  User,
  Zap,
  Wrench,
  Hammer,
  Paintbrush,
  Snowflake,
  Sparkles,
  RefreshCw,
  Locate,
  Info,
  Layers,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Coordinates } from "@/lib/location";
import { subscribeToNearbyWorkers, MatchedWorkerInRadius } from "@/services/bookingService";
import { WorkerDoc } from "@/types/firestore";
import { formatCurrency } from "@/lib/utils";

export type LiveMapStyle = "navigation-day" | "streets";

export interface LiveBookingMapProps {
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  onSelectWorker?: (worker: WorkerDoc, distanceKm: number) => void;
  selectedWorkerId?: string;
  initialCenter?: Coordinates;
  onLocationChange?: (coords: Coordinates, address?: string) => void;
  height?: string;
  radiusKm?: number;
  showCategoryPicker?: boolean;
  mapStyle?: LiveMapStyle;
  initialMapStyle?: LiveMapStyle;
  enableWorkerSearch?: boolean;
  isRadarActive?: boolean;
  onWorkerCountChange?: (count: number) => void;
}

const DEFAULT_CENTER: Coordinates = {
  latitude: 27.4924,
  longitude: 77.6737, // Mathura, UP
};

const CATEGORIES = [
  { id: "all", label: "All Services (सभी)", icon: Sparkles, color: "bg-orange-500" },
  { id: "plumber", label: "Plumber (प्लंबर)", icon: Wrench, color: "bg-sky-600" },
  { id: "electrician", label: "Electrician (बिजली)", icon: Zap, color: "bg-amber-500" },
  { id: "carpenter", label: "Carpenter (बढ़ई)", icon: Hammer, color: "bg-orange-600" },
  { id: "cleaning", label: "Maid / Cleaning (सफाई)", icon: Sparkles, color: "bg-emerald-600" },
  { id: "painter", label: "Painter (पेंटर)", icon: Paintbrush, color: "bg-purple-600" },
  { id: "appliance-repair", label: "AC / Appliance", icon: Snowflake, color: "bg-cyan-600" },
];

function getCategoryConfig(categoryStr: string) {
  const cat = (categoryStr || "").toLowerCase();
  if (cat.includes("plumb") || cat.includes("नल")) {
    return {
      bgClass: "bg-sky-600",
      borderClass: "border-sky-500",
      name: "Plumber",
      // Lucide Wrench SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    };
  }
  if (cat.includes("clean") || cat.includes("maid") || cat.includes("झाड़ू") || cat.includes("सफाई")) {
    return {
      bgClass: "bg-emerald-600",
      borderClass: "border-emerald-500",
      name: "Cleaning",
      // Lucide Sparkles SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>`,
    };
  }
  if (cat.includes("electr") || cat.includes("बिजली") || cat.includes("light")) {
    return {
      bgClass: "bg-amber-500",
      borderClass: "border-amber-400",
      name: "Electrician",
      // Lucide Zap SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    };
  }
  if (cat.includes("carpent") || cat.includes("बढ़ई") || cat.includes("wood")) {
    return {
      bgClass: "bg-orange-600",
      borderClass: "border-orange-500",
      name: "Carpenter",
      // Lucide Hammer SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.242-1.758H11l-2 2h1.586a2 2 0 0 1 1.414.586L14 7.586V9a2 2 0 0 1-.586 1.414L11.5 12.328"/></svg>`,
    };
  }
  if (cat.includes("paint") || cat.includes("पेंट")) {
    return {
      bgClass: "bg-purple-600",
      borderClass: "border-purple-500",
      name: "Painter",
      // Lucide Paintbrush SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 11 3-3V5a2 2 0 0 0-2-2h-3l-3 3"/><path d="m14 14 6-6"/><path d="M9 19c-1.5 1.5-3.5 1.5-5 0s-1.5-3.5 0-5l7-7 5 5-7 7Z"/></svg>`,
    };
  }
  if (cat.includes("ac") || cat.includes("appliance") || cat.includes("cool") || cat.includes("refrig")) {
    return {
      bgClass: "bg-cyan-600",
      borderClass: "border-cyan-500",
      name: "AC / Appliance",
      // Lucide Snowflake SVG
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>`,
    };
  }
  return {
    bgClass: "bg-orange-500",
    borderClass: "border-orange-600",
    name: "Service Worker",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  };
}

export default function LiveBookingMap({
  selectedCategory = "all",
  onSelectCategory,
  onSelectWorker,
  selectedWorkerId,
  initialCenter,
  onLocationChange,
  height = "420px",
  radiusKm = 5,
  showCategoryPicker = true,
  mapStyle,
  initialMapStyle = "navigation-day",
  enableWorkerSearch = false,
  isRadarActive = false,
  onWorkerCountChange,
}: LiveBookingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const customerMarkerRef = useRef<any>(null);
  const radiusCircleRef = useRef<any>(null);
  const workerMarkersRef = useRef<Map<string, any>>(new Map());

  const [activeMapStyle, setActiveMapStyle] = useState<LiveMapStyle>(
    mapStyle || initialMapStyle || "navigation-day"
  );
  const [customerCoords, setCustomerCoords] = useState<Coordinates>(
    initialCenter || DEFAULT_CENTER
  );
  const [currentCategory, setCurrentCategory] = useState<string>(selectedCategory || "all");
  const [nearbyWorkers, setNearbyWorkers] = useState<MatchedWorkerInRadius[]>([]);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [selectedWorkerCard, setSelectedWorkerCard] = useState<MatchedWorkerInRadius | null>(null);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);

  // Sync category state with prop
  useEffect(() => {
    if (selectedCategory) {
      setCurrentCategory(selectedCategory);
    }
  }, [selectedCategory]);

  // Sync map style if controlled via prop
  useEffect(() => {
    if (mapStyle) {
      setActiveMapStyle(mapStyle);
    }
  }, [mapStyle]);

  // Sync initialCenter with customer coords if prop changes
  useEffect(() => {
    if (initialCenter && (initialCenter.latitude !== customerCoords.latitude || initialCenter.longitude !== customerCoords.longitude)) {
      setCustomerCoords(initialCenter);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([initialCenter.latitude, initialCenter.longitude], 14, {
          animate: true,
          duration: 1,
        });
      }
    }
  }, [initialCenter]);

  // 1. Initialize Leaflet Map (Client Side only)
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let isMounted = true;

    // Dynamically import Leaflet to avoid SSR window errors
    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [customerCoords.latitude, customerCoords.longitude],
          zoom: 14,
          zoomControl: false,
        });

        // Add custom zoom controls at top-right
        L.control.zoom({ position: "topright" }).addTo(map);

        // Allow clicking on map to move customer pin
        map.on("click", (e: any) => {
          const newCoords: Coordinates = {
            latitude: e.latlng.lat,
            longitude: e.latlng.lng,
          };
          setCustomerCoords(newCoords);
          if (onLocationChange) {
            onLocationChange(newCoords);
          }
        });

        mapInstanceRef.current = map;
        setMapLoaded(true);
      }
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
      }
    };
  }, []);

  // 1b. Mapbox Tile Layer setup (premium raster tiles, zero watermark)
  useEffect(() => {
    if (typeof window === "undefined" || !mapInstanceRef.current || !mapLoaded) return;

    import("leaflet").then((L) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      // Remove existing tile layer if switching styles
      if (tileLayerRef.current) {
        try {
          map.removeLayer(tileLayerRef.current);
        } catch {
          // ignore if already removed
        }
        tileLayerRef.current = null;
      }

      const mapboxApiKey = process.env.NEXT_PUBLIC_MAPBOX_API_KEY;
      const stylePath =
        activeMapStyle === "streets"
          ? "mapbox/streets-v12"
          : "mapbox/navigation-day-v1";

      // Mapbox high-DPI raster tiles (512px @2x for crisp aggregator UI like Uber/Rapido)
      const tileUrl = mapboxApiKey
        ? `https://api.mapbox.com/styles/v1/${stylePath}/tiles/512/{z}/{x}/{y}@2x?access_token=${mapboxApiKey}`
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      const layer = L.tileLayer(tileUrl, {
        attribution: mapboxApiKey
          ? '&copy; <a href="https://www.mapbox.com/about/maps/" target="_blank">Mapbox</a> &copy; <a href="http://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
          : '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
        maxZoom: 19,
        tileSize: mapboxApiKey ? 512 : 256,
        zoomOffset: mapboxApiKey ? -1 : 0,
      }).addTo(map);

      // Keep base tile layer behind markers and radius vectors
      if (typeof layer.bringToBack === "function") {
        layer.bringToBack();
      }

      tileLayerRef.current = layer;
    });
  }, [activeMapStyle, mapLoaded]);

  // 2. Render and update Customer Location Marker + 5km Radius Circle
  useEffect(() => {
    if (typeof window === "undefined" || !mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      // Customer marker icon: Distinct Home / User Avatar with animated radar ripple
      const customerIcon = L.divIcon({
        className: "custom-customer-marker",
        iconSize: [40, 48],
        iconAnchor: [20, 48],
        html: `
          <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
            ${
              isRadarActive
                ? `<div style="position: absolute; top: -14px; width: 68px; height: 68px; border-radius: 9999px; background: rgba(16, 185, 129, 0.4); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
                   <div style="position: absolute; top: -28px; width: 96px; height: 96px; border-radius: 9999px; background: rgba(249, 115, 22, 0.25); animation: ping 2.5s cubic-bezier(0, 0, 0.2, 1) infinite; animation-delay: 0.5s;"></div>`
                : `<div style="position: absolute; top: -6px; width: 44px; height: 44px; border-radius: 9999px; background: rgba(249, 115, 22, 0.25); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>`
            }
            <div style="width: 38px; height: 38px; border-radius: 9999px; background: ${isRadarActive ? "#059669" : "#F97316"}; color: white; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px ${isRadarActive ? "rgba(5, 150, 105, 0.5)" : "rgba(249, 115, 22, 0.5)"}; border: 3px solid #ffffff; z-index: 10;">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div style="width: 10px; height: 10px; background: ${isRadarActive ? "#059669" : "#F97316"}; transform: rotate(45deg); margin-top: -5px; border-right: 2px solid white; border-bottom: 2px solid white; z-index: 9;"></div>
            <div style="margin-top: 4px; padding: 2px 8px; border-radius: 9999px; background: #1E293B; color: white; font-size: 10px; font-weight: 700; white-space: nowrap; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">
              ${isRadarActive ? "Dispatch Center (Live)" : "Your Location"}
            </div>
          </div>
        `,
      });

      // Update or create Customer Marker
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setLatLng([customerCoords.latitude, customerCoords.longitude]);
        customerMarkerRef.current.setIcon(customerIcon);
      } else {
        customerMarkerRef.current = L.marker(
          [customerCoords.latitude, customerCoords.longitude],
          { icon: customerIcon, zIndexOffset: 1000 }
        ).addTo(map);
      }

      // Update or create 5km radius circle
      if (radiusCircleRef.current) {
        radiusCircleRef.current.setLatLng([customerCoords.latitude, customerCoords.longitude]);
        radiusCircleRef.current.setRadius(radiusKm * 1000);
        radiusCircleRef.current.setStyle({
          color: isRadarActive ? "#059669" : "#F97316",
          fillColor: isRadarActive ? "#10B981" : "#FB923C",
          fillOpacity: isRadarActive ? 0.12 : 0.08,
          weight: 2,
          dashArray: "6, 6",
        });
      } else {
        radiusCircleRef.current = L.circle(
          [customerCoords.latitude, customerCoords.longitude],
          {
            radius: radiusKm * 1000,
            color: isRadarActive ? "#059669" : "#F97316",
            fillColor: isRadarActive ? "#10B981" : "#FB923C",
            fillOpacity: isRadarActive ? 0.12 : 0.08,
            weight: 2,
            dashArray: "6, 6",
          }
        ).addTo(map);
      }
    });
  }, [customerCoords, radiusKm, mapLoaded, isRadarActive]);

  // 3. Task 4: Real-time Firestore Listener for Workers in 5km Radius ONLY if enableWorkerSearch is true
  useEffect(() => {
    if (!enableWorkerSearch || !customerCoords.latitude || !customerCoords.longitude) {
      setNearbyWorkers([]);
      if (onWorkerCountChange) onWorkerCountChange(0);
      return;
    }

    const unsubscribe = subscribeToNearbyWorkers(
      customerCoords,
      currentCategory === "all" ? undefined : currentCategory,
      radiusKm,
      (workers) => {
        setNearbyWorkers(workers);
        if (onWorkerCountChange) {
          onWorkerCountChange(workers.length);
        }
      },
      (err) => {
        console.warn("Failed to listen for nearby workers:", err);
      }
    );

    return () => unsubscribe();
  }, [customerCoords, currentCategory, radiusKm, enableWorkerSearch, onWorkerCountChange]);

  // 4. Task 4: Dynamic Worker Markers on the Map with category-specific icons
  useEffect(() => {
    if (typeof window === "undefined" || !mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      const currentMarkerMap = workerMarkersRef.current;
      const incomingWorkerIds = new Set(nearbyWorkers.map((w) => w.id));

      // Remove markers that are no longer nearby
      currentMarkerMap.forEach((marker, workerId) => {
        if (!incomingWorkerIds.has(workerId)) {
          map.removeLayer(marker);
          currentMarkerMap.delete(workerId);
        }
      });

      // Add or update markers for each matched worker
      nearbyWorkers.forEach((item) => {
        const worker = item.worker;
        const lat = worker.lat ?? worker.serviceArea?.latitude;
        const lng = worker.lng ?? worker.serviceArea?.longitude;

        if (lat === undefined || lng === undefined) return;

        const catConfig = getCategoryConfig(
          worker.professionalInfo?.category || worker.category || ""
        );
        const isSelected = selectedWorkerId === item.id;

        const workerIcon = L.divIcon({
          className: `worker-marker-${item.id}`,
          iconSize: [42, 52],
          iconAnchor: [21, 46],
          html: `
            <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.15)'" onmouseout="this.style.transform='scale(1)'">
              ${
                isSelected
                  ? `<div style="position: absolute; top: -4px; width: 44px; height: 44px; border-radius: 9999px; background: rgba(34, 197, 94, 0.4); animation: ping 1.5s infinite;"></div>`
                  : ""
              }
              <div style="width: 36px; height: 36px; border-radius: 9999px; background: ${
                catConfig.bgClass.replace("bg-", "").includes("sky")
                  ? "#0284c7"
                  : catConfig.bgClass.replace("bg-", "").includes("amber")
                  ? "#f59e0b"
                  : catConfig.bgClass.replace("bg-", "").includes("emerald")
                  ? "#059669"
                  : catConfig.bgClass.replace("bg-", "").includes("orange")
                  ? "#ea580c"
                  : catConfig.bgClass.replace("bg-", "").includes("purple")
                  ? "#9333ea"
                  : catConfig.bgClass.replace("bg-", "").includes("cyan")
                  ? "#0891b2"
                  : "#f97316"
              }; color: white; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 16px rgba(0,0,0,0.25); border: 2.5px solid #ffffff; z-index: 10;">
                ${catConfig.svg}
              </div>
              <div style="width: 8px; height: 8px; background: #334155; transform: rotate(45deg); margin-top: -4px; border-right: 1.5px solid white; border-bottom: 1.5px solid white; z-index: 9;"></div>
              <div style="margin-top: 2px; padding: 1px 6px; border-radius: 9999px; background: rgba(15, 23, 42, 0.9); color: #FBBF24; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);">
                ★ ${(worker.rating || 4.8).toFixed(1)} · ${item.distanceKm}km
              </div>
            </div>
          `,
        });

        if (currentMarkerMap.has(item.id)) {
          // Smoothly update position if worker moved in real time
          const existingMarker = currentMarkerMap.get(item.id);
          existingMarker.setLatLng([lat, lng]);
          existingMarker.setIcon(workerIcon);
        } else {
          // Create new worker marker
          const marker = L.marker([lat, lng], { icon: workerIcon }).addTo(map);

          marker.on("click", () => {
            setSelectedWorkerCard(item);
            if (onSelectWorker) {
              onSelectWorker(worker, item.distanceKm);
            }
          });

          currentMarkerMap.set(item.id, marker);
        }
      });
    });
  }, [nearbyWorkers, selectedWorkerId, onSelectWorker, mapLoaded]);

  // Handle HTML5 Geolocation detect
  const handleDetectCustomerLocation = useCallback(() => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords: Coordinates = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setCustomerCoords(coords);

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([coords.latitude, coords.longitude], 15, {
            duration: 1.2,
          });
        }

        // Reverse geocode address via OpenStreetMap Nominatim
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.display_name || "";
            if (onLocationChange) {
              onLocationChange(coords, addr);
            }
          } else if (onLocationChange) {
            onLocationChange(coords);
          }
        } catch {
          if (onLocationChange) onLocationChange(coords);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        alert(`Location permission denied or unavailable (${err.message}). Showing Mathura center.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [onLocationChange]);

  const handleCategoryClick = (catId: string) => {
    setCurrentCategory(catId);
    setSelectedWorkerCard(null);
    if (onSelectCategory) {
      onSelectCategory(catId);
    }
  };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 shadow-md bg-slate-900">
      {/* Category Filter Pills on Top of Map */}
      {showCategoryPicker && (
        <div className="absolute top-3 left-3 right-14 z-[400] flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pointer-events-auto">
          {CATEGORIES.map((cat) => {
            const isActive = currentCategory.toLowerCase() === cat.id.toLowerCase();
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 flex-shrink-0 shadow-lg ${
                  isActive
                    ? "bg-slate-900 text-white border-2 border-white dark:border-primary shadow-primary/25"
                    : "bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-white"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-amber-400" : "text-primary"}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Map Canvas */}
      <div
        ref={mapContainerRef}
        style={{ height }}
        className="w-full z-0 relative"
      />

      {/* Floating Action Buttons: Mapbox Style Switcher & GPS Recenter */}
      <div className="absolute bottom-4 right-4 z-[400] flex flex-col gap-2">
        <button
          type="button"
          onClick={() =>
            setActiveMapStyle((prev) =>
              prev === "navigation-day" ? "streets" : "navigation-day"
            )
          }
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-white shadow-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95 group relative"
          title={`Switch Mapbox Style (Currently: ${activeMapStyle === "streets" ? "Streets-v12" : "Navigation-Day"})`}
        >
          <Layers className="w-5 h-5 text-slate-700 dark:text-slate-200 group-hover:text-primary transition-colors" />
        </button>

        <button
          type="button"
          onClick={handleDetectCustomerLocation}
          disabled={isLocating}
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-white shadow-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-transform active:scale-95"
          title="Recenter to my live GPS location"
        >
          <Navigation className={`w-5 h-5 text-primary ${isLocating ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Bottom Live Status Indicator */}
      <div className="absolute bottom-4 left-4 z-[400] pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md text-white px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-xl border border-slate-700/60 flex items-center gap-2 pointer-events-auto">
          {enableWorkerSearch ? (
            <>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span>
                {nearbyWorkers.length > 0
                  ? `${nearbyWorkers.length} Online Worker${nearbyWorkers.length > 1 ? "s" : ""} nearby (5km radius)`
                  : "Scanning 5km radius for online workers..."}
              </span>
            </>
          ) : (
            <>
              <MapPin className="w-3.5 h-3.5 text-primary animate-bounce" />
              <span>Click map or drag to set your exact location pin</span>
            </>
          )}
          <span className="text-[10px] text-slate-400 border-l border-slate-700 pl-2">
            Mapbox {activeMapStyle === "streets" ? "Streets" : "Nav"}
          </span>
        </div>
      </div>

      {/* Selected Worker Info Bottom Card Overlay */}
      {selectedWorkerCard && (
        <div className="absolute bottom-14 left-4 right-4 z-[400] max-w-sm mx-auto bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-2xl border-2 border-primary/40 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700 flex-shrink-0 border-2 border-primary">
                {selectedWorkerCard.worker.photoURL ? (
                  <img
                    src={selectedWorkerCard.worker.photoURL}
                    alt={selectedWorkerCard.worker.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <User className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {selectedWorkerCard.worker.name}
                  </h4>
                  <Badge variant="primary" size="sm" className="text-[10px] py-0">
                    {selectedWorkerCard.worker.professionalInfo?.profession ||
                      selectedWorkerCard.worker.category}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {(selectedWorkerCard.worker.rating || 4.8).toFixed(1)}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    <Navigation className="w-3 h-3" />
                    {selectedWorkerCard.distanceKm} km away
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedWorkerCard(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full"
            >
              &times;
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Hourly Charge</span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                {formatCurrency(selectedWorkerCard.worker.professionalInfo?.hourlyRate || selectedWorkerCard.worker.hourlyRate || 299)}/hr
              </span>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                if (onSelectWorker) {
                  onSelectWorker(selectedWorkerCard.worker, selectedWorkerCard.distanceKm);
                }
                setSelectedWorkerCard(null);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
            >
              Select Worker
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
