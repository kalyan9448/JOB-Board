"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Calendar, CheckCircle2, XCircle, Clock, MapPin, ChevronRight, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Application, Job, ApplicationStatus } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const STEPS: { label: string; value: ApplicationStatus }[] = [
  { label: "Applied", value: "applied" },
  { label: "Shortlisted", value: "shortlisted" },
  { label: "Interview", value: "interview" },
  { label: "Hired", value: "hired" },
];

export default function SeekerApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [loading, setLoading] = useState(true);

  const fetchApplicationsData = async () => {
    if (!user) return;
    try {
      // 1. Fetch applications for logged-in seeker and join job data
      const { data, error } = await supabase
        .from("applications")
        .select(`
          *,
          job:jobs (*)
        `)
        .eq("seeker_id", user.id)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      const appsMapped = (data || []).map((row: any) => ({
        id: row.id,
        jobId: row.job_id,
        seekerId: row.seeker_id,
        recruiterId: row.recruiter_id,
        status: row.status as ApplicationStatus,
        coverNote: row.cover_note || undefined,
        resumeUrl: row.resume_url,
        appliedAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      const jobsMapped: Record<string, Job> = {};
      (data || []).forEach((row: any) => {
        const j = row.job;
        if (j) {
          jobsMapped[j.id] = {
            id: j.id,
            recruiterId: j.recruiter_id,
            title: j.title,
            description: j.description,
            company: j.company,
            location: j.location,
            employmentType: j.employment_type,
            workMode: j.work_mode,
            salaryMin: Number(j.salary_min),
            salaryMax: Number(j.salary_max),
            currency: j.currency,
            tags: j.tags || [],
            status: j.status,
            deadline: j.deadline,
            createdAt: j.created_at,
            updatedAt: j.updated_at,
          };
        }
      });

      setApplications(appsMapped);
      setJobs(jobsMapped);
    } catch (error) {
      console.error("Error loading applications:", error);
      toast.error("Failed to load applications list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplicationsData();
  }, [user]);

  const getRelativeDate = (timestamp: any) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  // Helper to determine step status in the timeline
  const getStepStatus = (currentStatus: ApplicationStatus, stepIndex: number) => {
    if (currentStatus === "rejected") {
      return "inactive"; // Will handle rejection separately
    }

    const statusOrder: Record<ApplicationStatus, number> = {
      applied: 0,
      shortlisted: 1,
      interview: 2,
      hired: 3,
      rejected: -1,
    };

    const currentOrder = statusOrder[currentStatus] ?? 0;
    if (currentOrder > stepIndex) return "completed";
    if (currentOrder === stepIndex) return "active";
    return "inactive";
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Applications</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Track the progress and status of jobs you have applied for.
        </p>
      </div>

      {applications.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-slate-200 dark:border-slate-800">
          <div className="rounded-full bg-slate-100 p-4 dark:bg-slate-900">
            <Briefcase className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-50">
            No applications yet
          </h3>
          <p className="mt-2 text-sm text-slate-500 max-w-sm dark:text-slate-400">
            You haven&apos;t applied for any jobs yet. Start exploring opportunities now!
          </p>
          <Link href="/jobs" passHref className="mt-6">
            <Button>Browse Open Jobs</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {applications.map((app) => {
            const job = jobs[app.jobId];
            if (!job) return null;

            return (
              <Card key={app.id} className="border-slate-200/80 shadow-sm dark:border-slate-800">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 gap-2">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      {job.title}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-primary">{job.company}</span>
                      <span>&bull;</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {job.location}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        app.status === "hired"
                          ? "default"
                          : app.status === "rejected"
                          ? "destructive"
                          : "secondary"
                      }
                      className="capitalize"
                    >
                      {app.status}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6 py-4">
                  {/* Timeline Stepper */}
                  <div className="relative flex flex-col sm:flex-row items-center justify-between w-full pt-4 px-4 gap-6 sm:gap-2">
                    {/* Stepper horizontal line (Desktop only) */}
                    <div className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2 bg-slate-200 dark:bg-slate-800 hidden sm:block -z-10" />

                    {app.status === "rejected" ? (
                      // Rejected timeline
                      <div className="flex items-center justify-center gap-3 w-full bg-rose-50 border border-rose-200 p-3 rounded-lg dark:bg-rose-950/20 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 text-sm font-semibold">
                        <XCircle className="h-5 w-5 shrink-0" />
                        <span>Application was Rejected</span>
                      </div>
                    ) : (
                      // Normal timeline (Applied -> Shortlisted -> Interview -> Hired)
                      STEPS.map((step, idx) => {
                        const status = getStepStatus(app.status, idx);

                        return (
                          <div
                            key={step.value}
                            className="flex flex-row sm:flex-col items-center justify-start sm:justify-center flex-1 w-full gap-3 sm:gap-2"
                          >
                            {/* Step Indicator Ball */}
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300 font-bold text-xs ${
                                status === "completed"
                                  ? "bg-primary border-primary text-primary-foreground"
                                  : status === "active"
                                  ? "bg-background border-primary text-primary ring-2 ring-primary/20 dark:bg-slate-900"
                                  : "bg-background border-slate-300 text-slate-400 dark:bg-slate-900 dark:border-slate-800"
                              }`}
                            >
                              {status === "completed" ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                            </div>
                            
                            {/* Step Label */}
                            <span
                              className={`text-xs font-semibold ${
                                status === "active"
                                  ? "text-primary font-bold"
                                  : status === "completed"
                                  ? "text-slate-800 dark:text-slate-200"
                                  : "text-slate-400"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {app.coverNote && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-500 italic dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-400">
                      <strong>Your Cover Note:</strong> &ldquo;{app.coverNote}&rdquo;
                    </div>
                  )}
                </CardContent>
                <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400 dark:bg-slate-900/10 gap-2">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>Applied {getRelativeDate(app.appliedAt)}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <a
                      href={app.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <FileText className="h-4.5 w-4.5" /> View Submitted Resume
                    </a>
                    <Link href={`/jobs/${app.jobId}`}>
                      <Button variant="ghost" size="xs" className="hover:text-primary gap-1">
                        View Job Listing <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
