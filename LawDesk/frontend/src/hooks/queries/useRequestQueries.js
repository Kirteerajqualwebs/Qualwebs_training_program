"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { toRequestListItem } from "@/lib/request-presentation";
import { requestKeys } from "@/hooks/queries/queryKeys";

export function useRequestsQuery(filters = {}, options = {}) {
  return useQuery({
    queryKey: requestKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get("/requests", { params: filters });
      return { ...data, requests: data.requests.map(toRequestListItem) };
    },
    ...options,
  });
}

export function useRequestSummaryQuery(options = {}) {
  return useQuery({
    queryKey: requestKeys.summary(),
    queryFn: async () => {
      const { data } = await apiClient.get("/requests/summary");
      return data;
    },
    ...options,
  });
}

export function useRequestOptionsQuery(options = {}) {
  return useQuery({
    queryKey: requestKeys.options(),
    queryFn: async () => {
      const { data } = await apiClient.get("/requests/options");
      return data;
    },
    ...options,
  });
}

export function useRequestDetailQuery(requestId, options = {}) {
  return useQuery({
    queryKey: requestKeys.detail(requestId),
    queryFn: async () => {
      const { data } = await apiClient.get(
        `/requests/${encodeURIComponent(requestId)}`,
      );
      return toRequestListItem(data.request);
    },
    enabled: Boolean(requestId),
    ...options,
  });
}

export function useCreateRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request) => {
      const { data } = await apiClient.post("/requests", request);
      return toRequestListItem(data.request);
    },
    onSuccess: (createdRequest) => {
      queryClient.invalidateQueries({ queryKey: requestKeys.lists() });
      queryClient.invalidateQueries({ queryKey: requestKeys.summary() });
      if (createdRequest?.id) {
        queryClient.setQueryData(
          requestKeys.detail(createdRequest.id),
          createdRequest,
        );
      }
    },
  });
}

export function useApplyRequestActionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, action, message }) => {
      const { data } = await apiClient.post(
        `/requests/${encodeURIComponent(requestId)}/actions`,
        { action, message },
      );
      return toRequestListItem(data.request);
    },
    onSuccess: (updatedRequest, variables) => {
      queryClient.setQueryData(
        requestKeys.detail(variables.requestId),
        updatedRequest,
      );
      queryClient.invalidateQueries({ queryKey: requestKeys.lists() });
      queryClient.invalidateQueries({ queryKey: requestKeys.summary() });
    },
  });
}

export function useSendRequestMessageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, message }) => {
      const { data } = await apiClient.post(
        `/requests/${encodeURIComponent(requestId)}/messages`,
        { message },
      );
      return data.message;
    },
    onSuccess: (sentMessage, variables) => {
      queryClient.setQueryData(
        requestKeys.detail(variables.requestId),
        (current) => {
          if (!current || !sentMessage?.id) return current;
          const existingMessages = current.messages ?? [];
          if (existingMessages.some((item) => item.id === sentMessage.id)) {
            return current;
          }
          return {
            ...current,
            messages: [...existingMessages, sentMessage],
          };
        },
      );
      queryClient.invalidateQueries({ queryKey: requestKeys.lists() });
    },
  });
}
