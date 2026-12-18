import apiClient from "@/lib/api-client";

export async function listUsers(filters = {}) {
  const { data } = await apiClient.get("/users", { params: filters });
  return data;
}

export async function updateUser(userId, changes) {
  const { data } = await apiClient.patch(
    `/users/${encodeURIComponent(userId)}`,
    changes,
  );
  return data.user;
}

export async function updateUserStatus(userId, isActive) {
  const { data } = await apiClient.patch(
    `/users/${encodeURIComponent(userId)}/status`,
    { isActive },
  );
  return data.user;
}
