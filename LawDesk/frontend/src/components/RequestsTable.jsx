"use client";

import { useLocale, useTranslations } from "next-intl";
import StatusBadge from "@/components/StatusBadge";
import ClientInfo from "@/components/ClientInfo";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/formatters";

export default function RequestsTable({ requests }) {
  const locale = useLocale();
  const t = useTranslations("Requests");
  const tCommon = useTranslations("Common");

  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0 requests-table">
        <thead>
          <tr>
            <th>{t("columnRequest")}</th>
            <th>{t("columnCategory")}</th>
            <th>{t("columnClient")}</th>
            <th>{t("columnAttorney")}</th>
            <th>{t("columnStatus")}</th>
            <th>{t("columnSubmitted")}</th>
          </tr>
        </thead>

        <tbody>
          {requests.map((request) => {
            const attorneyName =
              request.assignedAttorney?.name ??
              request.preferredAttorney?.name ??
              tCommon("unassigned");
            const categoryName =
              request.category?.name ?? tCommon("uncategorized");

            return (
              <tr key={request.id} className="position-relative">
                <td>
                  <Link
                    href={`/requests/${request.id}`}
                    className="request-link text-decoration-none stretched-link"
                  >
                    <div className="request-title">{request.title}</div>
                  </Link>
                </td>
                <td>{categoryName}</td>
                <td>
                  <ClientInfo
                    initials={request.clientInitials}
                    name={request.clientName}
                  />
                </td>
                <td>{attorneyName}</td>
                <td>
                  <StatusBadge status={request.status} />
                </td>
                <td>
                  {request.createdAt
                    ? formatDate(request.createdAt, locale)
                    : request.submitted}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
