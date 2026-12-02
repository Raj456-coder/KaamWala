import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { WorkerJobAlertProvider } from "@/context/WorkerAlertContext";
import PwaProvider from "@/components/pwa/PwaProvider";
import SplashScreen from "@/components/SplashScreen";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://kamigo.in"),
  title: {
    default: "Kaamigo - Local Services On-Demand",
    template: "%s | Kaamigo",
  },
  description:
    "Kaamigo is India's trusted platform to instantly find verified local workers on-demand - electricians, plumbers, painters, carpenters, AC repair, drivers, maids, mechanics, tutors and more.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kaamigo",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Kaamigo - Local Services On-Demand",
    description:
      "Kaamigo is India's trusted platform to instantly find verified local workers on-demand - electricians, plumbers, painters, carpenters, AC repair, drivers, maids, mechanics, tutors and more.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#F97316",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(sessionStorage.getItem('kamigo_splash_shown')&&!window.location.search.includes('splash=true')){document.documentElement.classList.add('splash-hidden');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-text">
        <ThemeProvider>
          <AuthProvider>
            <WorkerJobAlertProvider>
              <PwaProvider />
              <SplashScreen />
              {children}
            </WorkerJobAlertProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
