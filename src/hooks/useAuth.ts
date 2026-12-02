"use client";

import { useAuthContext } from "@/context/AuthContext";

export function useAuth() {
  const context = useAuthContext();
  return {
    user: context.user,
    profile: context.profile,
    userProfile: context.userProfile,
    workerProfile: context.workerProfile,
    role: context.role,
    roles: context.roles,
    activeMode: context.activeMode,
    hasCustomerProfile: context.hasCustomerProfile,
    hasWorkerProfile: context.hasWorkerProfile,
    isWorker: context.isWorker,
    loading: context.loading,
    error: context.error,
    switchMode: context.switchMode,
    refreshRole: context.refreshRole,
    refreshProfile: context.refreshProfile,
    refreshUserProfile: context.refreshUserProfile,
  };
}

export default useAuth;
