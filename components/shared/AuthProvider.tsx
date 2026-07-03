"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/hooks/useAuthStore";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    // 1. Initial session fetch & event listener registration
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;

      if (user) {
        try {
          const { data: dbUser, error } = await supabase
            .from("users")
            .select("*")
            .eq("id", user.id)
            .single();

          if (dbUser && !error) {
            setAuth(
              user,
              {
                id: dbUser.id,
                email: dbUser.email,
                name: dbUser.name,
                role: dbUser.role,
                avatarUrl: dbUser.avatar_url,
                skills: dbUser.skills,
                resumeUrl: dbUser.resume_url,
                bio: dbUser.bio,
                links: {
                  portfolio: dbUser.portfolio_url,
                  linkedin: dbUser.linkedin_url,
                  github: dbUser.github_url,
                },
                createdAt: dbUser.created_at,
              },
              false
            );
          } else {
            // User row might not exist yet if signup trigger is completing, or profile fetch failed
            setAuth(user, null, false);
          }
        } catch (error) {
          console.error("Error fetching user data from Supabase DB:", error);
          setAuth(user, null, false);
        }
      } else {
        setAuth(null, null, false);
      }
    });

    return () => subscription.unsubscribe();
  }, [setAuth]);

  return <>{children}</>;
}
