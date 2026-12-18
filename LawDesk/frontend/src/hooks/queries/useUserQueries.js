"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { requestKeys, userKeys } from "@/hooks/queries/queryKeys";

export function useUsersQuery(filters = {}, options = {}) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get("/users", { params: filters });
      return data;
    },
    ...options,
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, changes }) => {
      const { data } = await apiClient.patch(
        `/users/${encodeURIComponent(userId)}`,
        changes,
      );
      return data.user;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueriesData(
        { queryKey: userKeys.lists() },
        (current) =>
          Array.isArray(current?.users)
            ? { ...current, users: current.users.map((user) =>
                user.id === updatedUser.id ? { ...user, ...updatedUser } : user,
              ) }
            : current,
      );
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: requestKeys.options() });
    },
  });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, isActive }) => {
      const { data } = await apiClient.patch(
        `/users/${encodeURIComponent(userId)}/status`,
        { isActive },
      );
      return data.user;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueriesData(
        { queryKey: userKeys.lists() },
        (current) =>
          Array.isArray(current?.users)
            ? { ...current, users: current.users.map((user) =>
                user.id === updatedUser.id ? { ...user, ...updatedUser } : user,
              ) }
            : current,
      );
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: requestKeys.options() });
    },
  });
}
