// store/useAuthStore.ts
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

type User = {
  id: string;
  email?: string;
  name?: string;
  avatar_url?: string;
} | null;

interface AuthState {
  user: User;
  loading: boolean;
  setUser: (user: User) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;
}

// Logger middleware (like redux-logger)
const logger =
  <T extends AuthState>(config: any) =>
  (set: any, get: any, api: any) =>
    config(
      (args: any) => {
        console.log(
          "%c Zustand Action:",
          "color: #4ade80; font-weight: bold;",
          args
        );
        set(args);
        console.log("%c Zustand New State:", "color: #60a5fa", get());
      },
      get,
      api
    );

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      logger((set) => ({
        user: null,
        loading: true,
        setUser: (user) => set({ user, loading: false }),
        clearUser: () => set({ user: null, loading: false }),
        setLoading: (loading) => set({ loading }),
      })),
      {
        name: "auth-storage",
        // Persist both user + loading
        partialize: (state) => ({ user: state.user, loading: state.loading }),
        // Log when state is rehydrated from localStorage
        onRehydrateStorage: () => (state) => {
          console.log(
            "%c Zustand Rehydrated State:",
            "color: #f59e0b; font-weight: bold;",
            state
          );
        },
      }
    ),
    { name: "AuthStore" }
  )
);
