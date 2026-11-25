import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search Workers - Kaamigo",
  description: "Search and find verified local workers near you on Kaamigo. Filter by category, rating, availability, and more.",
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
