import { formatDate } from "@/lib/formatters";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function toRequestListItem(request) {
  const clientName = request.client?.name ?? "—";

  return {
    ...request,
    requestCode: `REQ-${String(request.requestNumber).padStart(4, "0")}`,
    categoryName: request.category?.name ?? "Uncategorized",
    clientName,
    clientInitials: getInitials(clientName),
    attorneyName:
      request.assignedAttorney?.name ??
      request.preferredAttorney?.name ??
      "Unassigned",
    submitted: formatDate(request.createdAt, "en"),
    updated: formatDate(request.updatedAt, "en"),
  };
}


// law froms , my case solve it law from
