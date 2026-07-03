import { useAuthStore } from "./useAuthStore";

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const dbUser = useAuthStore((state) => state.dbUser);
  const role = useAuthStore((state) => state.role);
  const loading = useAuthStore((state) => state.loading);

  return { user, dbUser, role, loading };
}
