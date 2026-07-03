"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, X, Globe, FileText, Upload, AlertCircle, Save } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const LinkedinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function SeekerProfilePage() {
  const { user, dbUser } = useAuth();

  // Form Fields
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  
  // Links
  const [portfolio, setPortfolio] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [github, setGithub] = useState("");

  // Resume Upload
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  // Initialize form with dbUser data
  useEffect(() => {
    if (dbUser) {
      setName(dbUser.name || "");
      setBio(dbUser.bio || "");
      setSkills(dbUser.skills || []);
      setPortfolio(dbUser.links?.portfolio || "");
      setLinkedin(dbUser.links?.linkedin || "");
      setGithub(dbUser.links?.github || "");
    }
  }, [dbUser]);

  // Skill tag input handlers
  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && skillInput.trim()) {
      e.preventDefault();
      const newSkill = skillInput.trim().toLowerCase();
      if (!skills.includes(newSkill)) {
        setSkills((prev) => [...prev, newSkill]);
      }
      setSkillInput("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  // Resume File Selection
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
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setFileError("File is too large. Maximum file size is 5MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    let resumeUrl = dbUser?.resumeUrl || "";

    try {
      // 1. Upload new resume if selected
      if (selectedFile) {
        const filePath = `${user.id}/profile-${Date.now()}-${selectedFile.name}`;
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

      // 2. Update user profile in Supabase DB
      const { error: updateError } = await supabase
        .from("users")
        .update({
          name,
          bio: bio.trim() || null,
          skills,
          resume_url: resumeUrl || null,
          portfolio_url: portfolio.trim() || null,
          linkedin_url: linkedin.trim() || null,
          github_url: github.trim() || null,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      toast.success("Profile updated successfully!");
      setSelectedFile(null); // Reset selection after successful save
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error(error.message || "Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Manage your personal information, skills, portfolio links, and resume.
        </p>
      </div>

      <form onSubmit={handleSaveProfile}>
        <Card className="border-slate-200/80 shadow-sm dark:border-slate-800">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>Keep your information updated to stand out to recruiters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Jane Doe"
                className="dark:bg-slate-900"
              />
            </div>

            {/* Bio */}
            <div className="space-y-1.5">
              <Label htmlFor="bio">Professional Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell recruiters about yourself, your experience, and what you're looking for..."
                className="min-h-[120px] dark:bg-slate-900"
              />
            </div>

            {/* Skills (Enter-to-add tags) */}
            <div className="space-y-2.5">
              <Label htmlFor="skills">Skills</Label>
              <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 min-h-[50px] items-center">
                {skills.length === 0 ? (
                  <span className="text-xs text-slate-400">No skills added yet.</span>
                ) : (
                  skills.map((skill) => (
                    <Badge key={skill} className="flex items-center gap-1 py-0.5 pl-2.5 pr-1 text-xs">
                      <span className="capitalize">{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="rounded-full hover:bg-slate-200/20 p-0.5 text-primary-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))
                )}
              </div>
              <Input
                id="skill-input"
                placeholder="Type a skill (e.g. react) and press Enter"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleAddSkill}
                className="dark:bg-slate-900"
              />
            </div>

            <Separator />

            {/* Resume Upload / Replace */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-base font-semibold">Your Resume</Label>
                {dbUser?.resumeUrl && (
                  <a
                    href={dbUser.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    <FileText className="h-4.5 w-4.5" /> View Current Resume
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="resume">
                  {dbUser?.resumeUrl ? "Replace Resume" : "Upload Resume"}
                </Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="resume"
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="dark:bg-slate-900"
                  />
                </div>
                {fileError ? (
                  <p className="text-xs text-destructive flex items-center gap-1 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" /> {fileError}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">PDF files under 5MB only.</p>
                )}
              </div>
            </div>

            <Separator />

            {/* Links / Portfolio */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">Web & Social Profiles</Label>
              
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Portfolio */}
                <div className="space-y-1.5">
                  <Label htmlFor="portfolio" className="flex items-center gap-1">
                    <Globe className="h-4 w-4 text-slate-400" /> Portfolio Website
                  </Label>
                  <Input
                    id="portfolio"
                    placeholder="https://johndoe.com"
                    value={portfolio}
                    onChange={(e) => setPortfolio(e.target.value)}
                    className="dark:bg-slate-900"
                  />
                </div>

                {/* LinkedIn */}
                <div className="space-y-1.5">
                  <Label htmlFor="linkedin" className="flex items-center gap-1">
                    <LinkedinIcon className="h-4 w-4 text-slate-400" /> LinkedIn URL
                  </Label>
                  <Input
                    id="linkedin"
                    placeholder="https://linkedin.com/in/johndoe"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    className="dark:bg-slate-900"
                  />
                </div>

                {/* GitHub */}
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="github" className="flex items-center gap-1">
                    <GithubIcon className="h-4 w-4 text-slate-400" /> GitHub URL
                  </Label>
                  <Input
                    id="github"
                    placeholder="https://github.com/johndoe"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    className="dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="border-t border-slate-100 p-6 flex justify-end dark:border-slate-800 bg-slate-50/20">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving changes...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Save Profile
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
