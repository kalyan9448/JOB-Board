"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Briefcase, Users, Calendar, MoreVertical, Edit2, CheckCircle, AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Job, Application } from "@/types";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function RecruiterDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applicantCounts, setApplicantCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Modal / Dialog States
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDashboardData = async () => {
    if (!user) return;
    try {
      // 1. Fetch jobs posted by recruiter
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("recruiter_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const jobsData = (data || []).map((j: any) => ({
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
      })) as Job[];

      setJobs(jobsData);

      // 2. Fetch all applications for recruiter's jobs to count applicants
      const { data: appsData, error: appsError } = await supabase
        .from("applications")
        .select("job_id")
        .eq("recruiter_id", user.id);

      if (appsError) throw appsError;

      const counts: Record<string, number> = {};
      (appsData || []).forEach((app: any) => {
        counts[app.job_id] = (counts[app.job_id] || 0) + 1;
      });
      setApplicantCounts(counts);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  // Handle closing a job
  const handleCloseJob = async () => {
    if (!confirmCloseId) return;
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from("jobs")
        .update({
          status: "closed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", confirmCloseId);

      if (error) throw error;
      
      toast.success("Job closed successfully");
      setJobs((prev) =>
        prev.map((j) => (j.id === confirmCloseId ? { ...j, status: "closed" } : j))
      );
    } catch (error) {
      console.error("Error closing job:", error);
      toast.error("Failed to close job");
    } finally {
      setActionLoading(false);
      setConfirmCloseId(null);
    }
  };

  // Handle updating an edited job
  const handleUpdateJob = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingJob) return;
    setActionLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const company = formData.get("company") as string;
    const location = formData.get("location") as string;
    const description = formData.get("description") as string;
    const employmentType = formData.get("employmentType") as any;
    const workMode = formData.get("workMode") as any;
    const salaryMin = Number(formData.get("salaryMin"));
    const salaryMax = Number(formData.get("salaryMax"));
    const tagsString = formData.get("tags") as string;

    const tags = tagsString
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    try {
      const { error } = await supabase
        .from("jobs")
        .update({
          title,
          company,
          location,
          description,
          employment_type: employmentType,
          work_mode: workMode,
          salary_min: salaryMin,
          salary_max: salaryMax,
          tags,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingJob.id);

      if (error) throw error;

      toast.success("Job details updated successfully");
      setJobs((prev) =>
        prev.map((j) =>
          j.id === editingJob.id
            ? { ...j, title, company, location, description, employmentType, workMode, salaryMin, salaryMax, tags }
            : j
        )
      );
      setEditingJob(null);
    } catch (error) {
      console.error("Error updating job:", error);
      toast.error("Failed to update job details");
    } finally {
      setActionLoading(false);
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
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recruiter Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400">
            Manage your job postings and candidate pipelines.
          </p>
        </div>
        <Link href="/jobs/new" passHref>
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Post a Job
          </Button>
        </Link>
      </div>

      {jobs.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-slate-200 dark:border-slate-800">
          <div className="rounded-full bg-slate-100 p-4 dark:bg-slate-900">
            <Briefcase className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-50">
            You haven&apos;t posted any jobs yet
          </h3>
          <p className="mt-2 text-sm text-slate-500 max-w-sm dark:text-slate-400">
            Get started by posting your first job opportunity and start reviewing candidates.
          </p>
          <Link href="/jobs/new" passHref className="mt-6">
            <Button>Post Your First Job</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card key={job.id} className="flex flex-col border-slate-200/80 hover:shadow-md transition-all dark:border-slate-800">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-50">
                    {job.title}
                  </CardTitle>
                  <CardDescription className="font-semibold text-primary">{job.company}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="-mr-2 h-8 w-8 text-slate-500">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 border-slate-200 dark:border-slate-800">
                    <DropdownMenuItem onClick={() => setEditingJob(job)} className="cursor-pointer">
                      <Edit2 className="mr-2 h-4 w-4" />
                      <span>Edit</span>
                    </DropdownMenuItem>
                    {job.status === "open" && (
                      <DropdownMenuItem
                        onClick={() => setConfirmCloseId(job.id)}
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                      >
                        <EyeOff className="mr-2 h-4 w-4" />
                        <span>Close Job</span>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent className="flex-1 pb-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant={job.status === "open" ? "default" : "secondary"}>
                    {job.status}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {job.workMode}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {job.employmentType}
                  </Badge>
                </div>
                <div className="space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>{applicantCounts[job.id] || 0} Candidates applied</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>Posted {getRelativeDate(job.createdAt)}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/80 dark:bg-slate-900/20">
                <Link href={`/jobs/${job.id}/applicants`} className="w-full">
                  <Button variant="outline" size="sm" className="w-full">
                    View Applicants
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Confirmation Dialog for closing a Job */}
      <Dialog open={!!confirmCloseId} onOpenChange={() => setConfirmCloseId(null)}>
        <DialogContent className="border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-center">Close Job Opportunity?</DialogTitle>
            <DialogDescription className="text-center">
              Are you sure you want to close this job listing? No new applications will be accepted. This action is permanent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setConfirmCloseId(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleCloseJob} disabled={actionLoading}>
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Close Listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Job Details Modal */}
      <Dialog open={!!editingJob} onOpenChange={() => setEditingJob(null)}>
        <DialogContent className="max-w-xl border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle>Edit Job Details</DialogTitle>
            <DialogDescription>Modify fields below and save changes.</DialogDescription>
          </DialogHeader>
          {editingJob && (
            <form onSubmit={handleUpdateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="title">Job Title</Label>
                  <Input id="title" name="title" defaultValue={editingJob.title} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" name="company" defaultValue={editingJob.company} required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" name="location" defaultValue={editingJob.location} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input id="tags" name="tags" defaultValue={editingJob.tags.join(", ")} required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="employmentType">Employment Type</Label>
                  <Select name="employmentType" defaultValue={editingJob.employmentType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="workMode">Work Mode</Label>
                  <Select name="workMode" defaultValue={editingJob.workMode}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="remote">Remote</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="salaryMin">Min Salary</Label>
                  <Input id="salaryMin" name="salaryMin" type="number" defaultValue={editingJob.salaryMin} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="salaryMax">Max Salary</Label>
                  <Input id="salaryMax" name="salaryMax" type="number" defaultValue={editingJob.salaryMax} required />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="description">Job Description</Label>
                <Textarea id="description" name="description" className="min-h-[100px]" defaultValue={editingJob.description} required />
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setEditingJob(null)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={actionLoading}>
                  {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
