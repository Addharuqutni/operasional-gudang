import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Permission } from "../constants/permissions";
import type { AuthMe } from "../types/domain";

interface AuthState {
  isAuthenticated: boolean;
  currentUser: AuthMe | null;
  login: (user: AuthMe) => void;
  logout: () => void;
  updateProfile: (payload: { name: string; email: string }) => void;
  hasPermission: (permission: Permission) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      currentUser: null,
      login: (user) =>
        set({
          isAuthenticated: true,
          currentUser: user
        }),
      logout: () => set({ isAuthenticated: false, currentUser: null }),
      updateProfile: ({ name, email }) =>
        set((state) =>
          state.currentUser
            ? {
                currentUser: {
                  ...state.currentUser,
                  name,
                  email
                }
              }
            : state
        ),
      hasPermission: (permission) => {
        const permissions = get().currentUser?.permissions ?? [];
        return permissions.includes(permission);
      }
    }),
    {
      name: "gudang-auth-store",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persistedState) => {
        const typed = persistedState as Partial<AuthState> | undefined;
        if (!typed?.currentUser?.authToken) {
          return {
            isAuthenticated: false,
            currentUser: null
          } as AuthState;
        }
        return typed as AuthState;
      }
    }
  )
);
