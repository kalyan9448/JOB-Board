"use client";

import { SeekerGuard } from "@/components/shared/RoleGuard";
import { Navbar } from "@/components/shared/Navbar";

export default function SeekerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SeekerGuard>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </SeekerGuard>
  );
}
