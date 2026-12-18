import apiClient from "@/lib/api-client";

import { toRequestListItem } from "@/lib/request-presentation";

export async function listRequests(filters = {}) {
  const { data } = await apiClient.get("/requests", { params: filters });
  return { ...data, requests: data.requests.map(toRequestListItem) };
}

export async function getRequestOptions() {
  const { data } = await apiClient.get("/requests/options");
  return data;
}

export async function createRequest(request) {
  const { data } = await apiClient.post("/requests", request);
  return toRequestListItem(data.request);
}

export async function getRequest(requestId) {
  const { data } = await apiClient.get(
    `/requests/${encodeURIComponent(requestId)}`,
  );
  return toRequestListItem(data.request);
}

export async function applyRequestAction(requestId, action, message) {
  const { data } = await apiClient.post(
    `/requests/${encodeURIComponent(requestId)}/actions`,
    { action, message },
  );
  return toRequestListItem(data.request);
}

export async function sendRequestMessage(requestId, message) {
  const { data } = await apiClient.post(
    `/requests/${encodeURIComponent(requestId)}/messages`,
    { message },
  );
  return data.message;
}
