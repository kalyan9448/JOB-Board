"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Briefcase, Loader2, SlidersHorizontal, BookmarkCheck, FileText, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ParticleBackground } from "@/components/ui/particle-background";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      // 1. Sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) throw error;
      const user = data.user;

      if (!user) {
        throw new Error("No user returned from login.");
      }

      // 2. Fetch the user profile to determine role
      const { data: userData, error: profileError } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || !userData) {
        toast.error("User profile not found in database.");
        return;
      }

      toast.success("Welcome back!");
      
      // 3. Redirect based on role
      if (userData.role === "recruiter") {
        router.push("/dashboard");
      } else {
        router.push("/jobs");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to log in. Please check your credentials.");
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
            Connecting tech talent, instantly.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Welcome back to the modern tech workspace. Sign in to check applications, shortlist candidates, and find your next opportunity.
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

        <Card className="w-full max-w-md border-slate-200 shadow-2xl rounded-2xl dark:border-slate-800 dark:bg-slate-950/80 backdrop-blur-md overflow-hidden relative z-10">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
          <CardHeader className="space-y-2 text-center pt-10 pb-6 px-8">
            <CardTitle className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Sign In
            </CardTitle>
            <CardDescription className="text-slate-500 dark:text-slate-400">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

                <Button type="submit" className="w-full mt-4 h-11 rounded-xl font-semibold gap-2 shadow-sm transition-all hover:shadow-md active:scale-[0.98]" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="px-8 pb-10 justify-center border-t border-slate-100 dark:border-slate-800/50 pt-6">
            <div className="text-center text-sm text-slate-500 dark:text-slate-400">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors hover:underline">
                Create one
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
