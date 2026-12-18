"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import StatusBadge from "@/components/StatusBadge";
import { formatDate } from "@/lib/formatters";

export default function RecentRequests({ requests }) {
  const locale = useLocale();
  const t = useTranslations("Dashboard");

  return (
    <section className="recent-requests">
      <div className="d-flex justify-content-between align-items-center recent-requests-header">
        <h3 className="mb-0">{t("recentRequestsTitle")}</h3>

        <Link href="/requests" className="btn btn-outline-secondary btn-sm">
          {t("viewAll")}
        </Link>
      </div>

      <div className="table-responsive">
        <table className="table align-middle mb-0 recent-requests-table">
          <colgroup>
            <col style={{ width: "51%" }} />
            <col style={{ width: "28%" }} />
            <col style={{ width: "21%" }} />
          </colgroup>

          <thead>
            <tr>
              <th scope="col">{t("tableRequest")}</th>
              <th scope="col">{t("tableStatus")}</th>
              <th scope="col">{t("tableSubmitted")}</th>
            </tr>
          </thead>

          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan="3" className="text-center text-muted py-4">
                  {t("noRequestsYet")}
                </td>
              </tr>
            ) : (
              requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <div className="request-title">{request.title}</div>
                  </td>

                  <td>
                    <StatusBadge status={request.status} />
                  </td>

                  <td className="submitted-date">
                    {request.createdAt
                      ? formatDate(request.createdAt, locale)
                      : request.submitted}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
