import apiClient from "@/lib/api-client";

export async function createClient(client) {
  const { data } = await apiClient.post("/users/clients", client);
  return data.user;
}
