import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHashRecovery } from "@/components/auth-hash-recovery";
import { NavProgress } from "@/components/nav-progress";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Digital Heroes Print",
    template: "%s · Digital Heroes Print",
  },
  description:
    "Web-to-print platform for labels, race numbers, MTB boards, stamps, trophies and laser-cut work.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthHashRecovery />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
