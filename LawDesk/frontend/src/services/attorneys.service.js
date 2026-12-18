import apiClient from "@/lib/api-client";

export async function createAttorney(attorney) {
  const { data } = await apiClient.post("/users/attorneys", attorney);
  return data.user;
}