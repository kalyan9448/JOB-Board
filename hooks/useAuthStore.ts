import { create } from "zustand";
import { User as SupabaseUser } from "@supabase/supabase-js";
import { User as DbUser } from "@/types";

interface AuthState {
  user: SupabaseUser | null;
  dbUser: DbUser | null;
  role: 'recruiter' | 'seeker' | null;
  loading: boolean;
  setAuth: (user: SupabaseUser | null, dbUser: DbUser | null, loading: boolean) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  dbUser: null,
  role: null,
  loading: true,
  setAuth: (user, dbUser, loading) => set({ 
    user, 
    dbUser, 
    role: dbUser ? dbUser.role : null, 
    loading 
  }),
  setLoading: (loading) => set({ loading }),
}));
