"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, AlertTriangle, FileText, Check, X, Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Application, ApplicationStatus, User, Job } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PageParams {
  params: {
    id: string;
  };
}

const COLUMNS: { label: string; value: ApplicationStatus; colorClass: string }[] = [
  { label: "Applied", value: "applied", colorClass: "bg-blue-50/50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/30" },
  { label: "Shortlisted", value: "shortlisted", colorClass: "bg-indigo-50/50 border-indigo-200 dark:bg-indigo-950/20 dark:border-indigo-900/30" },
  { label: "Interviewing", value: "interview", colorClass: "bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/30" },
  { label: "Hired", value: "hired", colorClass: "bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/30" },
  { label: "Rejected", value: "rejected", colorClass: "bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/30" },
];

export default function JobApplicantsPage({ params }: PageParams) {
  const router = useRouter();
  const { user } = useAuth();
  const jobId = params.id;

  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [candidates, setCandidates] = useState<Record<string, User>>({});
  const [loading, setLoading] = useState(true);

  // Reject Confirmation Dialog States
  const [pendingReject, setPendingReject] = useState<{ appId: string; currentStatus: ApplicationStatus } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchJobAndApplicants = async () => {
    if (!user) return;
    try {
      // 1. Fetch Job detail
      const { data: jobData, error: jobError } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .single();

      if (jobError || !jobData) {
        toast.error("Job not found");
        router.push("/dashboard");
        return;
      }

      setJob({
        id: jobData.id,
        recruiterId: jobData.recruiter_id,
        title: jobData.title,
        description: jobData.description,
        company: jobData.company,
        location: jobData.location,
        employmentType: jobData.employment_type,
        workMode: jobData.work_mode,
        salaryMin: Number(jobData.salary_min),
        salaryMax: Number(jobData.salary_max),
        currency: jobData.currency,
        tags: jobData.tags || [],
        status: jobData.status,
        deadline: jobData.deadline,
        createdAt: jobData.created_at,
        updatedAt: jobData.updated_at,
      } as Job);

      // 2. Fetch applications for this job
      const { data: appsData, error: appsError } = await supabase
        .from("applications")
        .select("*")
        .eq("job_id", jobId);

      if (appsError) throw appsError;

      const applicationsMapped = (appsData || []).map((row: any) => ({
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
      setApplications(applicationsMapped);

      // 3. Fetch candidate profiles
      const uniqueSeekerIds = Array.from(new Set(applicationsMapped.map((app) => app.seekerId)));
      
      if (uniqueSeekerIds.length > 0) {
        const { data: usersData, error: usersError } = await supabase
          .from("users")
          .select("*")
          .in("id", uniqueSeekerIds);

        if (usersError) throw usersError;

        const seekerProfiles: Record<string, User> = {};
        (usersData || []).forEach((row: any) => {
          seekerProfiles[row.id] = {
            id: row.id,
            email: row.email,
            name: row.name,
            role: row.role,
            avatarUrl: row.avatar_url || undefined,
            skills: row.skills || [],
            resumeUrl: row.resume_url || undefined,
            bio: row.bio || undefined,
            links: {
              portfolio: row.portfolio_url || undefined,
              linkedin: row.linkedin_url || undefined,
              github: row.github_url || undefined,
            },
            createdAt: row.created_at,
          };
        });
        setCandidates(seekerProfiles);
      }
    } catch (error) {
      console.error("Error loading applicants:", error);
      toast.error("Failed to load applicants list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobAndApplicants();
  }, [jobId, user]);

  // Handle applicant status update (with Optimistic UI updates)
  const updateApplicantStatus = async (appId: string, newStatus: ApplicationStatus, currentStatus: ApplicationStatus) => {
    // If rejecting, show confirmation modal first
    if (newStatus === "rejected") {
      setPendingReject({ appId, currentStatus });
      return;
    }

    await performStatusUpdate(appId, newStatus, currentStatus);
  };

  const performStatusUpdate = async (appId: string, newStatus: ApplicationStatus, currentStatus: ApplicationStatus) => {
    // 1. Optimistic Update (local state changes instantly)
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
    );

    // 2. Sync to Supabase
    try {
      const { error } = await supabase
        .from("applications")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", appId);

      if (error) throw error;
      toast.success(`Applicant moved to ${newStatus}`);
    } catch (error) {
      console.error("Error syncing status:", error);
      toast.error("Failed to update status. Reverting change.");
      
      // 3. Revert local state on database failure
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status: currentStatus } : app))
      );
    }
  };

  // Confirm candidate rejection
  const handleConfirmReject = async () => {
    if (!pendingReject) return;
    setActionLoading(true);
    try {
      await performStatusUpdate(pendingReject.appId, "rejected", pendingReject.currentStatus);
    } finally {
      setActionLoading(false);
      setPendingReject(null);
    }
  };

  const getRelativeDate = (timestamp: any) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="min-w-[280px] flex-1 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => router.push("/dashboard")} className="h-8 w-8">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{job?.title}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            Pipeline for {job?.company} &bull; {applications.length} total applicant(s)
          </p>
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="flex gap-4 overflow-x-auto pb-6">
        {COLUMNS.map((col) => {
          const colApps = applications.filter((app) => app.status === col.value);

          return (
            <div
              key={col.value}
              className={`flex min-w-[280px] max-w-[320px] flex-1 flex-col rounded-xl border p-4 ${col.colorClass}`}
            >
              {/* Column Header */}
              <div className="mb-4 flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{col.label}</span>
                <Badge variant="secondary" className="px-2 py-0.5 font-bold">
                  {colApps.length}
                </Badge>
              </div>

              {/* Column Cards */}
              <div className="flex-1 space-y-3 overflow-y-auto">
                {colApps.length === 0 ? (
                  <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-slate-200 text-center text-xs text-slate-400 dark:border-slate-800">
                    No candidates here
                  </div>
                ) : (
                  colApps.map((app) => {
                    const candidate = candidates[app.seekerId];
                    return (
                      <Card key={app.id} className="border-slate-200/60 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <CardContent className="p-4 space-y-3">
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-slate-50">
                              {candidate?.name || "Unknown Candidate"}
                            </h4>
                            <p className="text-xs text-slate-400 truncate">{candidate?.email}</p>
                          </div>

                          {app.coverNote && (
                            <p className="text-xs text-slate-500 line-clamp-2 italic dark:text-slate-400">
                              &ldquo;{app.coverNote}&rdquo;
                            </p>
                          )}

                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Applied {getRelativeDate(app.appliedAt)}</span>
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 font-semibold text-primary hover:underline"
                            >
                              <FileText className="h-3 w-3" /> Resume
                            </a>
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                            <Select
                              value={app.status}
                              onValueChange={(val: ApplicationStatus) =>
                                updateApplicantStatus(app.id, val, app.status)
                              }
                            >
                              <SelectTrigger className="h-7 text-xs bg-slate-50 dark:bg-slate-800">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="border-slate-200 dark:border-slate-800">
                                <SelectItem value="applied">Applied</SelectItem>
                                <SelectItem value="shortlisted">Shortlisted</SelectItem>
                                <SelectItem value="interview">Interview</SelectItem>
                                <SelectItem value="hired">Hired</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reject Confirmation Dialog */}
      <Dialog open={!!pendingReject} onOpenChange={() => setPendingReject(null)}>
        <DialogContent className="border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-center font-bold">Reject Applicant?</DialogTitle>
            <DialogDescription className="text-center">
              Are you sure you want to reject this applicant? This change is optimistic and will be synced to the database.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setPendingReject(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmReject} disabled={actionLoading}>
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reject Candidate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
