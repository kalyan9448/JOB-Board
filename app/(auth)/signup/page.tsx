"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Briefcase, Users, Loader2, SlidersHorizontal, BookmarkCheck, FileText, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ParticleBackground } from "@/components/ui/particle-background";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["recruiter", "seeker"], {
    message: "Please select a role",
  }),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: undefined,
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setLoading(true);
    try {
      // Create user in Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            name: values.name,
            role: values.role,
          },
        },
      });

      if (error) throw error;

      toast.success("Account created successfully!");
      
      // Redirect based on role
      if (values.role === "recruiter") {
        router.push("/dashboard");
      } else {
        router.push("/jobs");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background font-sans">
      {/* Left Column (Branding & Features) - Hidden on Mobile */}
      <div className="relative hidden lg:flex lg:col-span-5 bg-slate-950 flex-col justify-between p-12 text-white overflow-hidden">
        {/* Background glow blobs */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-primary/20 blur-3xl opacity-40 pointer-events-none" />

        {/* Top Logo */}
        <div className="flex items-center gap-2 z-10">
          <Briefcase className="h-7 w-7 text-indigo-400" />
          <span className="text-xl font-black tracking-wider bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">
            CAREERHUB
          </span>
        </div>

        {/* Value Pitch */}
        <div className="space-y-8 my-auto z-10 max-w-sm">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            The next generation of tech hiring.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            CareerHub bridges the gap between top developers and leading tech companies with intuitive pipelines, real-time feedback, and secure asset management.
          </p>

          <div className="space-y-6 pt-4">
            {/* Feature 1 */}
            <div className="flex gap-4 items-start">
              <div className="rounded-lg bg-white/5 p-2.5 text-indigo-400 shrink-0 border border-white/5">
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-100 text-sm">Interactive Pipelines</h4>
                <p className="text-slate-400 text-xs mt-1">Recruiters screen talent seamlessly using dynamic Kanban boards.</p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex gap-4 items-start">
              <div className="rounded-lg bg-white/5 p-2.5 text-indigo-400 shrink-0 border border-white/5">
                <BookmarkCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-100 text-sm">Real-time Tracker</h4>
                <p className="text-slate-400 text-xs mt-1">Seekers track application milestones dynamically as hiring processes advance.</p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex gap-4 items-start">
              <div className="rounded-lg bg-white/5 p-2.5 text-indigo-400 shrink-0 border border-white/5">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-100 text-sm">Secure Cloud Storage</h4>
                <p className="text-slate-400 text-xs mt-1">PDF resume uploads and updates are protected by robust storage policy checks.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="border-t border-slate-900 pt-6 z-10 flex justify-between text-xs text-slate-500">
          <span>&copy; {new Date().getFullYear()} CareerHub Inc.</span>
          <span>All rights reserved.</span>
        </div>
      </div>

      {/* Right Column (Form container) */}
      <div className="flex col-span-12 lg:col-span-7 items-center justify-center p-6 sm:p-12 bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
        {/* Interactive Mouse Particle Background */}
        <ParticleBackground />
        
        {/* Soft Glowing Blobs */}
        <div className="absolute top-1/4 -left-20 w-72 h-72 bg-indigo-500/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-blue-500/20 dark:bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <Card className="w-full max-w-lg border-slate-200 shadow-2xl rounded-2xl dark:border-slate-800 dark:bg-slate-950/80 backdrop-blur-md overflow-hidden relative z-10">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
          <CardHeader className="space-y-2 text-center pt-10 pb-6 px-8">
            <CardTitle className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Create an account
            </CardTitle>
            <CardDescription className="text-slate-500 dark:text-slate-400">
              Choose your role and register to get started
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                {/* Name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} className="dark:bg-slate-900 h-11 rounded-xl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Email */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Email</FormLabel>
                      <FormControl>
                        <Input placeholder="john@example.com" type="email" {...field} className="dark:bg-slate-900 h-11 rounded-xl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Password */}
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Password</FormLabel>
                      <FormControl>
                        <Input placeholder="******" type="password" {...field} className="dark:bg-slate-900 h-11 rounded-xl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Role selection card cards */}
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem className="space-y-2.5">
                      <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold">Register as a</FormLabel>
                      <FormControl>
                        <div className="grid grid-cols-2 gap-4">
                          {/* Seeker Card */}
                          <div
                            onClick={() => field.onChange("seeker")}
                            className={`group cursor-pointer border rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all duration-200 ${
                              field.value === "seeker"
                                ? "border-primary bg-primary/[0.03] ring-2 ring-primary/20 dark:border-primary dark:bg-primary/[0.02]"
                                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 hover:dark:border-slate-700"
                            }`}
                          >
                            <div className={`rounded-full p-2.5 mb-2.5 transition-colors ${
                              field.value === "seeker"
                                ? "bg-primary text-primary-foreground"
                                : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-750"
                            }`}>
                              <Briefcase className="h-5 w-5" />
                            </div>
                            <span className="font-bold text-sm text-slate-900 dark:text-slate-150">Job Seeker</span>
                            <span className="mt-1 text-[11px] text-slate-400 leading-normal">Apply for open jobs</span>
                          </div>

                          {/* Recruiter Card */}
                          <div
                            onClick={() => field.onChange("recruiter")}
                            className={`group cursor-pointer border rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all duration-200 ${
                              field.value === "recruiter"
                                ? "border-primary bg-primary/[0.03] ring-2 ring-primary/20 dark:border-primary dark:bg-primary/[0.02]"
                                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 hover:dark:border-slate-700"
                            }`}
                          >
                            <div className={`rounded-full p-2.5 mb-2.5 transition-colors ${
                              field.value === "recruiter"
                                ? "bg-primary text-primary-foreground"
                                : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-750"
                            }`}>
                              <Users className="h-5 w-5" />
                            </div>
                            <span className="font-bold text-sm text-slate-900 dark:text-slate-150">Recruiter</span>
                            <span className="mt-1 text-[11px] text-slate-400 leading-normal">Post jobs & hire talent</span>
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full mt-4 h-11 rounded-xl font-semibold gap-2 shadow-sm transition-all hover:shadow-md active:scale-[0.98]" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="px-8 pb-10 justify-center border-t border-slate-100 dark:border-slate-800/50 pt-6">
            <div className="text-center text-sm text-slate-500 dark:text-slate-400">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors hover:underline">
                Log in
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
