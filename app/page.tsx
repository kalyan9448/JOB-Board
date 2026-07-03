"use client";

import Link from "next/link";
import { Briefcase, ArrowRight, CheckCircle2, Shield, Search, Zap } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomePage() {
  const { user, role, loading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      {/* Hero Nav */}
      <header className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">CareerHub</span>
        </div>
        <div className="flex items-center gap-4">
          {loading ? (
            <Skeleton className="h-9 w-20 rounded-md" />
          ) : user ? (
            <Link href={role === "recruiter" ? "/dashboard" : "/jobs"} passHref>
              <Button size="sm">Go to Portal</Button>
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200">
                Sign In
              </Link>
              <Link href="/signup" passHref>
                <Button size="sm">Register</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main Hero */}
      <main className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 text-center space-y-10">
        <div className="space-y-4 max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary dark:bg-primary/20">
            <Zap className="h-3 w-3" /> Next-Gen AI Job Matching
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 bg-clip-text text-transparent dark:from-slate-100 dark:via-slate-200 dark:to-slate-100">
            Find Your Dream Job or Hire the Perfect Match
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto dark:text-slate-400">
            A seamless, premium job board experience for recruiters and job seekers. Track applications, manage listings, and upload resumes in minutes.
          </p>
        </div>

        {/* Call to Actions Cards */}
        <div className="grid gap-8 md:grid-cols-2 max-w-4xl mx-auto pt-8">
          {/* Seeker Card */}
          <Card className="group relative overflow-hidden border-slate-200 bg-white/50 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/50">
            <CardContent className="p-8 text-left space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/5 text-primary group-hover:bg-primary/10 transition-colors">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="text-2xl font-bold">For Job Seekers</h3>
              <p className="text-slate-500 dark:text-slate-400">
                Explore thousands of remote, hybrid, or on-site positions. Custom search, filter by salary, bookmark saved jobs, and track your application lifecycle in real-time.
              </p>
              <div className="pt-2">
                <Link href={user && role === "seeker" ? "/jobs" : "/signup"} passHref>
                  <Button className="w-full sm:w-auto">
                    {user && role === "seeker" ? "Browse Jobs" : "Join as Job Seeker"}{" "}
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Recruiter Card */}
          <Card className="group relative overflow-hidden border-slate-200 bg-white/50 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/50">
            <CardContent className="p-8 text-left space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/5 text-primary group-hover:bg-primary/10 transition-colors">
                <Shield className="h-6 w-6" />
              </div>
              <h3 className="text-2xl font-bold">For Recruiters</h3>
              <p className="text-slate-500 dark:text-slate-400">
                Post open opportunities, manage incoming applications on a Kanban board, transition candidates through hiring stages, and search top-tier talent.
              </p>
              <div className="pt-2">
                <Link href={user && role === "recruiter" ? "/dashboard" : "/signup"} passHref>
                  <Button variant="outline" className="w-full sm:w-auto group-hover:border-primary/50">
                    {user && role === "recruiter" ? "Go to Dashboard" : "Post a Job Now"}{" "}
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Simple Features section */}
        <div className="pt-16 border-t border-slate-200/50 dark:border-slate-800/50 max-w-5xl mx-auto">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="flex items-start gap-3 text-left">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold">Verify Application Timelines</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">See updates in real-time as your resume is reviewed.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-left">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold">Optimistic Kanban Board</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Drag and drop applicant cards to move them between stages instantly.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-left">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold">Secure Resume Hosting</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Safe, fast PDF uploads integrated directly with Cloud Storage.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
