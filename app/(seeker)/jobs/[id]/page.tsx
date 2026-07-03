"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, DollarSign, Calendar, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Job, Application } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface PageParams {
  params: {
    id: string;
  };
}

export default function JobDetailPage({ params }: PageParams) {
  const router = useRouter();
  const { user, dbUser } = useAuth();
  const jobId = params.id;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);

  // Form States
  const [coverNote, setCoverNote] = useState("");
  const [resumeSource, setResumeSource] = useState<"profile" | "new">("profile");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchJobDetails = async () => {
    try {
      // 1. Fetch Job doc
      const { data: jobData, error: jobError } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .single();

      if (jobError || !jobData) {
        toast.error("Job not found");
        router.push("/jobs");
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

      // 2. Check if user already applied
      if (user) {
        const { data: appData, error: appError } = await supabase
          .from("applications")
          .select("id")
          .eq("job_id", jobId)
          .eq("seeker_id", user.id);

        setAlreadyApplied(appData && appData.length > 0 ? true : false);
      }
    } catch (error) {
      console.error("Error loading job details:", error);
      toast.error("Failed to load job details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobDetails();
  }, [jobId, user]);

  // Set default resume source based on profile resume
  useEffect(() => {
    if (dbUser?.resumeUrl) {
      setResumeSource("profile");
    } else {
      setResumeSource("new");
    }
  }, [dbUser]);

  // File change validation
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError(null);
    setSelectedFile(null);

    if (!file) return;

    // Validate type (PDF only)
    if (file.type !== "application/pdf") {
      setFileError("Only PDF resumes are accepted.");
      return;
    }

    // Validate size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setFileError("File is too large. Maximum file size is 5MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleApply = async () => {
    if (!user || !job) return;

    let resumeUrl = dbUser?.resumeUrl || "";

    setSubmitting(true);
    try {
      // 1. Upload new resume if needed
      if (resumeSource === "new") {
        if (!selectedFile) {
          setFileError("Please upload a PDF resume.");
          setSubmitting(false);
          return;
        }

        const filePath = `${user.id}/${Date.now()}-${selectedFile.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("resumes")
          .upload(filePath, selectedFile, {
            cacheControl: "3600",
            upsert: true,
          });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from("resumes")
          .getPublicUrl(filePath);

        resumeUrl = publicUrl;
      }

      if (!resumeUrl) {
        toast.error("No resume provided. Please select or upload a resume.");
        setSubmitting(false);
        return;
      }

      // 2. Submit application document to Supabase DB
      const { error: insertError } = await supabase
        .from("applications")
        .insert({
          job_id: job.id,
          seeker_id: user.id,
          recruiter_id: job.recruiterId,
          status: "applied",
          cover_note: coverNote.trim() || null,
          resume_url: resumeUrl,
        });

      if (insertError) throw insertError;

      toast.success("Application submitted successfully!");
      setAlreadyApplied(true);
      setApplyDialogOpen(false);
      
      // Reset form
      setCoverNote("");
      setSelectedFile(null);
    } catch (error: any) {
      console.error("Error submitting application:", error);
      toast.error(error.message || "Failed to submit application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const getRelativeDate = (timestamp: any) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  const getDeadlineDate = (timestamp: any) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Back Button */}
      <div>
        <Link href="/jobs" passHref>
          <Button variant="outline" size="sm" className="gap-1">
            <ArrowLeft className="h-4 w-4" /> Back to Jobs
          </Button>
        </Link>
      </div>

      {/* Main Job details card */}
      <Card className="border-slate-200/80 shadow-sm dark:border-slate-800">
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="capitalize">
                {job.workMode}
              </Badge>
              <Badge variant="outline" className="capitalize">
                {job.employmentType}
              </Badge>
            </div>
            <CardTitle className="text-3xl font-extrabold text-slate-900 dark:text-slate-50">
              {job.title}
            </CardTitle>
            <p className="text-lg font-semibold text-primary">{job.company}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-500 dark:text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {job.location}
              </span>
              <span className="flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-150">
                <DollarSign className="h-4 w-4 text-emerald-500" />
                {job.salaryMin.toLocaleString()} &ndash; {job.salaryMax.toLocaleString()} {job.currency}
              </span>
            </div>
          </div>

          <div className="shrink-0 pt-1">
            {alreadyApplied ? (
              <Button disabled className="w-full bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400">
                <CheckCircle2 className="mr-2 h-4 w-4" /> Applied
              </Button>
            ) : (
              <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto">Apply for Job</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg border-slate-200 dark:border-slate-800">
                  <DialogHeader>
                    <DialogTitle>Apply for {job.title}</DialogTitle>
                    <DialogDescription>Submit your profile details and cover note to {job.company}.</DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-4">
                    {/* Resume Source selection */}
                    <div className="space-y-2">
                      <Label className="font-semibold text-slate-900 dark:text-slate-100">Resume Source</Label>
                      {dbUser?.resumeUrl ? (
                        <div className="flex flex-col gap-2.5">
                          <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer bg-slate-50/50 hover:bg-slate-50 dark:bg-slate-900/50 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800">
                            <input
                              type="radio"
                              name="resumeSource"
                              checked={resumeSource === "profile"}
                              onChange={() => setResumeSource("profile")}
                              className="mt-0.5 text-primary focus:ring-primary h-4 w-4"
                            />
                            <div>
                              <span className="text-sm font-semibold">Use profile resume</span>
                              <span className="block text-xs text-slate-400 font-mono truncate max-w-sm">
                                {dbUser.resumeUrl.split("?")[0].split("/").pop()}
                              </span>
                            </div>
                          </label>

                          <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer bg-slate-50/50 hover:bg-slate-50 dark:bg-slate-900/50 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800">
                            <input
                              type="radio"
                              name="resumeSource"
                              checked={resumeSource === "new"}
                              onChange={() => setResumeSource("new")}
                              className="mt-0.5 text-primary focus:ring-primary h-4 w-4"
                            />
                            <div>
                              <span className="text-sm font-semibold">Upload a new resume</span>
                              <span className="block text-xs text-slate-400">PDF files under 5MB only.</span>
                            </div>
                          </label>
                        </div>
                      ) : (
                        <div className="p-3 border border-dashed rounded-lg text-center bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                          <p className="text-sm text-slate-500">You don&apos;t have a resume saved on your profile. Please upload one below.</p>
                        </div>
                      )}
                    </div>

                    {/* File Upload Component */}
                    {resumeSource === "new" && (
                      <div className="space-y-1.5">
                        <Label htmlFor="resume">Resume PDF</Label>
                        <Input
                          id="resume"
                          type="file"
                          accept="application/pdf"
                          onChange={handleFileChange}
                          className="dark:bg-slate-900"
                        />
                        {fileError ? (
                          <p className="text-xs text-destructive flex items-center gap-1 font-semibold">
                            <AlertCircle className="h-3.5 w-3.5" /> {fileError}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400">Upload a PDF file matching the requirements.</p>
                        )}
                      </div>
                    )}

                    {/* Cover Note Textarea */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <Label htmlFor="coverNote">Cover Note (Optional)</Label>
                        <span className={`text-xs ${coverNote.length > 500 ? "text-destructive font-bold" : "text-slate-400"}`}>
                          {coverNote.length}/500
                        </span>
                      </div>
                      <Textarea
                        id="coverNote"
                        placeholder="Write a brief note explaining why you are a good fit for this role..."
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value.slice(0, 500))}
                        className="min-h-[100px] dark:bg-slate-900"
                      />
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setApplyDialogOpen(false)} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleApply}
                      disabled={submitting || (resumeSource === "new" && !selectedFile)}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Application"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="py-6 space-y-6">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl dark:bg-slate-900/30 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>Posted {getRelativeDate(job.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-slate-400" />
              <span>Deadline: {getDeadlineDate(job.deadline)}</span>
            </div>
          </div>

          {/* Description Block */}
          <div className="space-y-3">
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">Job Description</h3>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line dark:text-slate-350">
              {job.description}
            </p>
          </div>

          {/* Tags */}
          {job.tags && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">Skills / Tags</h4>
              <div className="flex flex-wrap gap-2">
                {job.tags.map((tag) => (
                  <Badge key={tag} className="capitalize py-0.5 px-3">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
