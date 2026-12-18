"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { requestKeys, userKeys } from "@/hooks/queries/queryKeys";

export function useCreateAttorneyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (attorney) => {
      const { data } = await apiClient.post("/users/attorneys", attorney);
      return data.user;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: requestKeys.options() });
    },
  });
}
