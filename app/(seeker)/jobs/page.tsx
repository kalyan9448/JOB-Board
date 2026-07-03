"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Search, MapPin, DollarSign, Calendar, Bookmark, BookmarkCheck, SlidersHorizontal, X, ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Job, SavedJob, EmploymentType, WorkMode } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

export default function SeekerJobsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  // All jobs loaded from DB
  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedJobs, setSavedJobs] = useState<Record<string, boolean>>({}); // Maps jobId -> true
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedModes, setSelectedModes] = useState<string[]>([]);
  const [salaryMaxLimit, setSalaryMaxLimit] = useState<number>(300000);
  const [salaryFilter, setSalaryFilter] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Mobile Filters Drawer
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // TRADEOFF: We perform client-side search and filtering after an initial fetch of all 'open' jobs.
  // This is highly responsive (instant results, no loading spinners) and avoids creating compound Firestore indexes
  // for every filter combination. However, if the dataset grows to thousands of jobs, this would fetch too much data
  // at once. In a production-scale app, we would use a dedicated search service (like Algolia or Elasticsearch) or
  // server-side pagination with Firestore compound queries.

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load URL params on mount
  useEffect(() => {
    const types = searchParams.getAll("type");
    const modes = searchParams.getAll("mode");
    const salary = searchParams.get("salary");
    const search = searchParams.get("q");
    const tags = searchParams.getAll("tag");

    if (types.length) setSelectedTypes(types);
    if (modes.length) setSelectedModes(modes);
    if (salary) setSalaryFilter(Number(salary));
    else setSalaryFilter(0);
    if (search) setSearchQuery(search);
    if (tags.length) setSelectedTags(tags);
  }, [searchParams]);

  // Sync filters to URL query parameters
  const updateUrlParams = (newTypes = selectedTypes, newModes = selectedModes, newSalary = salaryFilter, newSearch = searchQuery, newTags = selectedTags) => {
    const params = new URLSearchParams();
    
    newTypes.forEach((t) => params.append("type", t));
    newModes.forEach((m) => params.append("mode", m));
    if (newSalary < salaryMaxLimit) params.set("salary", String(newSalary));
    if (newSearch) params.set("q", newSearch);
    newTags.forEach((tag) => params.append("tag", tag));

    // Preserve saved flag if it exists in search params
    if (searchParams.get("saved") === "true") {
      params.set("saved", "true");
    }

    router.replace(`/jobs?${params.toString()}`);
  };

  const fetchJobs = async () => {
    try {
      // 1. Fetch all open jobs
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("status", "open")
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

      // Determine max salary dynamically
      if (jobsData.length > 0) {
        const highestSalary = Math.max(...jobsData.map((j) => j.salaryMax || 0));
        setSalaryMaxLimit(highestSalary > 0 ? highestSalary : 300000);
        // Do not override salaryFilter here as it's controlled by URL params or default 0
      }

      // 2. Fetch saved jobs for bookmark mapping
      if (user) {
        const { data: savedData, error: savedError } = await supabase
          .from("saved_jobs")
          .select("*")
          .eq("seeker_id", user.id);

        if (savedError) throw savedError;

        const savedMap: Record<string, boolean> = {};
        (savedData || []).forEach((row: any) => {
          savedMap[row.job_id] = true;
        });
        setSavedJobs(savedMap);
      }
    } catch (error) {
      console.error("Error loading jobs:", error);
      toast.error("Failed to load jobs list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [user]);

  // Handle Bookmarking toggles (with Optimistic updates)
  const toggleBookmark = async (jobId: string) => {
    if (!user) {
      toast.error("Please sign in to bookmark jobs");
      return;
    }

    const isCurrentlySaved = !!savedJobs[jobId];

    if (isCurrentlySaved) {
      // Optimistic delete
      const updatedSaved = { ...savedJobs };
      delete updatedSaved[jobId];
      setSavedJobs(updatedSaved);

      try {
        const { error } = await supabase
          .from("saved_jobs")
          .delete()
          .match({ job_id: jobId, seeker_id: user.id });

        if (error) throw error;
        toast.success("Job removed from bookmarks");
      } catch (error) {
        console.error("Error unsaving job:", error);
        toast.error("Failed to remove bookmark");
        // Revert local state
        setSavedJobs((prev) => ({ ...prev, [jobId]: true }));
      }
    } else {
      // Optimistic add
      setSavedJobs((prev) => ({ ...prev, [jobId]: true }));

      try {
        const { error } = await supabase
          .from("saved_jobs")
          .insert({
            seeker_id: user.id,
            job_id: jobId,
          });

        if (error) throw error;
        toast.success("Job bookmarked!");
      } catch (error) {
        console.error("Error saving job:", error);
        toast.error("Failed to bookmark job");
        // Revert local state
        setSavedJobs((prev) => {
          const updated = { ...prev };
          delete updated[jobId];
          return updated;
        });
      }
    }
  };

  // Get all unique tags from jobs list for filter options
  const allUniqueTags = useMemo(() => {
    const tags = new Set<string>();
    jobs.forEach((job) => job.tags?.forEach((t) => tags.add(t)));
    return Array.from(tags);
  }, [jobs]);

  // Compute filtered jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // 1. Saved-only filter (coming from ?saved=true URL option)
      const isSavedView = searchParams.get("saved") === "true";
      if (isSavedView && !savedJobs[job.id]) return false;

      // 2. Search Text Query (Title/Company/Tags)
      if (debouncedSearch) {
        const searchLower = debouncedSearch.toLowerCase();
        const matchesTitle = job.title.toLowerCase().includes(searchLower);
        const matchesCompany = job.company.toLowerCase().includes(searchLower);
        const matchesTags = job.tags?.some((t) => t.toLowerCase().includes(searchLower));
        if (!matchesTitle && !matchesCompany && !matchesTags) return false;
      }

      // 3. Employment Type Checkbox
      if (selectedTypes.length > 0 && !selectedTypes.includes(job.employmentType)) {
        return false;
      }

      // 4. Work Mode Checkbox
      if (selectedModes.length > 0 && !selectedModes.includes(job.workMode)) {
        return false;
      }

      // 5. Salary Cap (Slider)
      // If the user wants a minimum salary of X, hide jobs that pay less than X
      if (job.salaryMax < salaryFilter) {
        return false;
      }

      // 6. Tags Multi-select
      if (selectedTags.length > 0 && !selectedTags.every((t) => job.tags?.includes(t))) {
        return false;
      }

      return true;
    });
  }, [jobs, savedJobs, debouncedSearch, selectedTypes, selectedModes, salaryFilter, selectedTags, searchParams]);

  // Filter handlers
  const handleTypeChange = (type: string) => {
    const updated = selectedTypes.includes(type)
      ? selectedTypes.filter((t) => t !== type)
      : [...selectedTypes, type];
    setSelectedTypes(updated);
    updateUrlParams(updated);
  };

  const handleModeChange = (mode: string) => {
    const updated = selectedModes.includes(mode)
      ? selectedModes.filter((m) => m !== mode)
      : [...selectedModes, mode];
    setSelectedModes(updated);
    updateUrlParams(undefined, updated);
  };

  const handleSalaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setSalaryFilter(value);
    updateUrlParams(undefined, undefined, value);
  };

  const handleTagToggle = (tag: string) => {
    const updated = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(updated);
    updateUrlParams(undefined, undefined, undefined, undefined, updated);
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedTypes([]);
    setSelectedModes([]);
    setSalaryFilter(0);
    setSelectedTags([]);
    
    // Clear URL params except saved flag
    const isSavedView = searchParams.get("saved") === "true";
    router.replace(isSavedView ? "/jobs?saved=true" : "/jobs");
  };

  const getRelativeDate = (timestamp: any) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  if (loading) {
    return (
      <div className="flex gap-8">
        <div className="hidden w-64 shrink-0 space-y-6 md:block">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="flex-1 space-y-6">
          <Skeleton className="h-10 w-full" />
          <div className="grid gap-6 sm:grid-cols-2">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const isSavedView = searchParams.get("saved") === "true";

  return (
    <div className="space-y-6">
      {/* Search & Header banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isSavedView ? "Your Bookmarked Jobs" : "Find Your Next Opportunity"}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isSavedView
              ? "Keep track of listings you want to revisit."
              : "Browse through open positions posted by leading companies."}
          </p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search title, company, tags..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              updateUrlParams(undefined, undefined, undefined, e.target.value);
            }}
            className="pl-9 pr-4 dark:bg-slate-900"
          />
        </div>
      </div>

      <div className="flex gap-8">
        {/* Filters Sidebar (Desktop) */}
        <aside className="hidden w-64 shrink-0 space-y-6 md:block">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-1.5">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </h2>
            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="h-8 px-2 text-xs">
              Clear All
            </Button>
          </div>

          <Separator />

          {/* Job Type Checkboxes */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Employment Type</h3>
            <div className="space-y-2">
              {["full-time", "part-time", "contract", "internship"].map((type) => (
                <label key={type} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => handleTypeChange(type)}
                    className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="capitalize">{type.replace("-", " ")}</span>
                </label>
              ))}
            </div>
          </div>

          <Separator />

          {/* Work Mode Checkboxes */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Work Mode</h3>
            <div className="space-y-2">
              {["remote", "hybrid", "onsite"].map((mode) => (
                <label key={mode} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedModes.includes(mode)}
                    onChange={() => handleModeChange(mode)}
                    className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="capitalize">{mode}</span>
                </label>
              ))}
            </div>
          </div>

          <Separator />

          {/* Salary Limit Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">Min Base Salary</h3>
              <span className="font-bold text-primary">${salaryFilter.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={0}
              max={salaryMaxLimit}
              step={5000}
              value={salaryFilter}
              onChange={handleSalaryChange}
              className="w-full accent-primary h-1.5 bg-slate-200 rounded-lg appearance-none dark:bg-slate-800"
            />
            <div className="flex justify-between text-xs text-slate-400">
              <span>$0</span>
              <span>${salaryMaxLimit.toLocaleString()}</span>
            </div>
          </div>

          <Separator />

          {/* Tags Filter */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {allUniqueTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <Badge
                    key={tag}
                    variant={isSelected ? "default" : "outline"}
                    onClick={() => handleTagToggle(tag)}
                    className="cursor-pointer capitalize hover:opacity-80"
                  >
                    {tag}
                  </Badge>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Mobile Filters Trigger (Responsive) */}
        <div className="flex items-center justify-between w-full md:hidden">
          <Button variant="outline" size="sm" onClick={() => setMobileFiltersOpen(true)} className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </Button>
          <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-xs">
            Clear
          </Button>
        </div>

        {/* Job Cards Feed */}
        <div className="flex-1 space-y-6">
          {filteredJobs.length === 0 ? (
            <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-slate-200 dark:border-slate-800">
              <div className="rounded-full bg-slate-100 p-4 dark:bg-slate-900">
                <Search className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-50">
                No jobs match your criteria
              </h3>
              <p className="mt-2 text-sm text-slate-500 max-w-sm dark:text-slate-400">
                Try widening your search keywords, adjusting your salary range, or clearing checkboxes.
              </p>
              <Button onClick={clearAllFilters} className="mt-6">
                Clear all filters
              </Button>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">
              {filteredJobs.map((job) => {
                const isSaved = !!savedJobs[job.id];
                return (
                  <Card key={job.id} className="flex flex-col border-slate-200/80 shadow-sm hover:shadow transition-all dark:border-slate-800">
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                      <div>
                        <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-50 group-hover:text-primary">
                          {job.title}
                        </CardTitle>
                        <CardDescription className="font-semibold text-primary">{job.company}</CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleBookmark(job.id)}
                        className={`-mr-2 h-8 w-8 transition-colors ${
                          isSaved ? "text-amber-500 hover:text-amber-600" : "text-slate-400 hover:text-slate-600"
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="h-5 w-5 fill-current" /> : <Bookmark className="h-5 w-5" />}
                      </Button>
                    </CardHeader>
                    <CardContent className="flex-1 pb-4 space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="capitalize text-xs font-semibold">
                          {job.workMode}
                        </Badge>
                        <Badge variant="outline" className="capitalize text-xs font-semibold">
                          {job.employmentType}
                        </Badge>
                        <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0" /> {job.location}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-slate-100">
                        <DollarSign className="h-4 w-4 shrink-0 text-emerald-500" />
                        <span>
                          {job.salaryMin.toLocaleString()} &ndash; {job.salaryMax.toLocaleString()}{" "}
                          <span className="text-xs text-slate-400 uppercase font-medium">{job.currency}</span>
                        </span>
                      </div>

                      {job.tags && (
                        <div className="flex flex-wrap gap-1">
                          {job.tags.slice(0, 4).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-2 capitalize bg-slate-100 dark:bg-slate-800">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 p-4 flex items-center justify-between dark:bg-slate-900/10">
                      <span className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="h-3.5 w-3.5" /> Posted {getRelativeDate(job.createdAt)}
                      </span>
                      <Link href={`/jobs/${job.id}`} passHref>
                        <Button size="sm" variant="ghost" className="hover:text-primary gap-1">
                          Apply <ArrowUpRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Backdrop and Layout (Placeholder simple CSS drawer) */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm md:hidden">
          <div className="w-80 h-full bg-white dark:bg-slate-950 p-6 flex flex-col space-y-6 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-1.5">
                <SlidersHorizontal className="h-4 w-4" /> Filters
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setMobileFiltersOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Separator />
            {/* Job Types */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Employment Type</h3>
              {["full-time", "part-time", "contract", "internship"].map((type) => (
                <label key={type} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => handleTypeChange(type)}
                    className="rounded text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="capitalize">{type.replace("-", " ")}</span>
                </label>
              ))}
            </div>
            <Separator />
            {/* Work Mode */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Work Mode</h3>
              {["remote", "hybrid", "onsite"].map((mode) => (
                <label key={mode} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedModes.includes(mode)}
                    onChange={() => handleModeChange(mode)}
                    className="rounded text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="capitalize">{mode}</span>
                </label>
              ))}
            </div>
            <Separator />
            {/* Salary Limit */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <h3 className="font-semibold">Min Base Salary</h3>
                <span className="font-bold text-primary">${salaryFilter.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={0}
                max={salaryMaxLimit}
                step={5000}
                value={salaryFilter}
                onChange={handleSalaryChange}
                className="w-full accent-primary h-1.5 bg-slate-200 rounded-lg"
              />
            </div>
            <Separator />
            <Button onClick={() => setMobileFiltersOpen(false)} className="w-full">
              Apply Filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
