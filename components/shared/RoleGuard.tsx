"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface GuardProps {
  children: React.ReactNode;
}

function PageSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Nav Skeleton */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <div className="flex gap-4">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
      </header>
      {/* Content Skeleton */}
      <main className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </main>
    </div>
  );
}

function WrongRoleScreen({ requiredRole }: { requiredRole: "recruiter" | "seeker" }) {
  const router = useRouter();
  const { role } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <Card className="w-full max-w-md border-slate-200/80 shadow-md dark:border-slate-800">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Access Restricted
          </CardTitle>
          <CardDescription className="mt-1">
            This section is reserved for {requiredRole}s.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center text-sm text-slate-600 dark:text-slate-400">
          {role ? (
            <p>
              Your account has the role of <strong>{role}</strong>, so you cannot access this page.
            </p>
          ) : (
            <p>You need to sign in to access this page.</p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <Button variant="outline" onClick={() => router.back()} className="w-full sm:w-auto">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Button>
          {role === "recruiter" && (
            <Link href="/dashboard" passHref className="w-full sm:w-auto">
              <Button className="w-full">Go to Recruiter Dashboard</Button>
            </Link>
          )}
          {role === "seeker" && (
            <Link href="/jobs" passHref className="w-full sm:w-auto">
              <Button className="w-full">Browse Jobs</Button>
            </Link>
          )}
          {!role && (
            <Link href="/login" passHref className="w-full sm:w-auto">
              <Button className="w-full">Sign In</Button>
            </Link>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

export function RecruiterGuard({ children }: GuardProps) {
  const router = useRouter();
  const { user, role, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router, mounted]);

  if (!mounted || loading) {
    return <PageSkeleton />;
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  if (role !== "recruiter") {
    return <WrongRoleScreen requiredRole="recruiter" />;
  }

  return <>{children}</>;
}

export function SeekerGuard({ children }: GuardProps) {
  const router = useRouter();
  const { user, role, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router, mounted]);

  if (!mounted || loading) {
    return <PageSkeleton />;
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  if (role !== "seeker") {
    return <WrongRoleScreen requiredRole="seeker" />;
  }

  return <>{children}</>;
}
