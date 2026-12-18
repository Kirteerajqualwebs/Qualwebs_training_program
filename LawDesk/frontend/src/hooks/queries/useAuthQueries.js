"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { authKeys } from "@/hooks/queries/queryKeys";

export function useCurrentUserQuery(options = {}) {
  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: async () => {
      const { data } = await apiClient.get("/auth/me");
      return data.user;
    },
    retry: false,
    ...options,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials) => {
      const { data } = await apiClient.post("/auth/login", credentials);
      return data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.currentUser(), user);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/auth/logout");
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });
}
