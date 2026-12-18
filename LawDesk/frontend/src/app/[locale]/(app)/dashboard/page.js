"use client";

import { useMemo } from "react";
import { useSelector } from "react-redux";
import { useLocale, useTranslations } from "next-intl";

// useLocale() -> get the current language
// useTranslations() -> gets translated language

import RecentRequests from "@/components/RecentRequests";
import StatCard from "@/components/StatCard";
import {
  useRequestSummaryQuery,
  useRequestsQuery,
} from "@/hooks/queries/useRequestQueries";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatNumber } from "@/lib/formatters";

const requestStatuses = [
  { key: "In Review", translationKey: "inReview" },
  { key: "Action Required", translationKey: "actionRequired" },
  { key: "Completed", translationKey: "completed" },
  { key: "Voided", translationKey: "voided" },
];

export default function DashboardPage() {
  const locale = useLocale();
  const t = useTranslations("Dashboard");
  const tStatus = useTranslations("Status");
  const tErrors = useTranslations("Errors");

  const user = useSelector((state) => state.auth.user);
  const {
    data: summary,
    isLoading,
    error: requestError,
  } = useRequestSummaryQuery();
  const {
    data: recentRequestsData,
    error: recentRequestsError,
  } = useRequestsQuery({
    page: 1,
    pageSize: 5,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const recentRequests = recentRequestsData?.requests ?? [];
  const error = requestError
    ? getApiErrorMessage(
        requestError,
        tErrors("loadDashboardRequests"),
        tErrors("networkError"),
      )
    : recentRequestsError
      ? getApiErrorMessage(
          recentRequestsError,
          tErrors("loadRecentRequests"),
          tErrors("networkError"),
        )
      : "";

  const statusCounts = useMemo(
    () =>
      requestStatuses.map((status) => ({
        key: status.key,
        label: tStatus(status.translationKey),
        value: summary?.byStatus?.[status.key] ?? 0,
      })),
    [summary, tStatus],
  );
  const totalRequests = summary?.totalRecords ?? 0;
  const scopeDescription =
    user.role === "admin"
      ? t("scopeAdmin")
      : user.role === "attorney"
        ? t("scopeAttorney")
        : t("scopeClient");
  const totalDescription =
    user.role === "admin"
      ? t("totalAdmin")
      : user.role === "attorney"
        ? t("totalAttorney")
        : t("totalClient");
  const stats = [
    {
      key: "total",
      title: t("totalRequests"),
      value: formatNumber(totalRequests, locale),
      description: totalDescription,
    },
    {
      key: "in-review",
      title: statusCounts[0].label,
      value: formatNumber(statusCounts[0].value, locale),
      description: t("inReviewDescription"),
    },
    {
      key: "action-required",
      title: statusCounts[1].label,
      value: formatNumber(statusCounts[1].value, locale),
      description: t("actionRequiredDescription"),
    },
    {
      key: "completed",
      title: statusCounts[2].label,
      value: formatNumber(statusCounts[2].value, locale),
      description: t("completedDescription"),
    },
    {
      key: "voided",
      title: statusCounts[3].label,
      value: formatNumber(statusCounts[3].value, locale),
      description: t("voidedDescription"),
    },
  ];

  return (
    <main className="dashboard-page">
      <section className="dashboard-welcome mb-4">
        <h2 className="mb-1">{t("welcomeBack", { name: user.name })}</h2>
        <p className="text-muted mb-0">{scopeDescription}</p>
      </section>

      {isLoading && (
        <p className="text-secondary" role="status">
          {t("loadingDashboard")}
        </p>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <section className="row g-3 mb-4 dashboard-stats">
        {stats.map((stat) => (
          <div className="col-12 col-sm-6 col-xl" key={stat.key}>
            <StatCard
              title={stat.title}
              value={stat.value}
              description={stat.description}
            />
          </div>
        ))}
      </section>

      <section className="row g-4">
        <div className="col-12 col-xl-8">
          <RecentRequests requests={recentRequests} />
        </div>

        <div className="col-12 col-xl-4">
          <div className="status-overview h-100 card p-3">
            <h5 className="mb-4">{t("byStatus")}</h5>

            {statusCounts.map((item) => (
              <div className="status-overview-row" key={item.key}>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span>{item.label}</span>
                  <strong>{formatNumber(item.value, locale)}</strong>
                </div>
                <div
                  className="status-overview-track"
                  role="progressbar"
                  aria-label={t("statusProgressAria", {
                    count: formatNumber(item.value, locale),
                    total: formatNumber(totalRequests, locale),
                    status: item.label,
                  })}
                  aria-valuenow={item.value}
                  aria-valuemin="0"
                  aria-valuemax={Math.max(totalRequests, 1)}
                >
                  <span
                    className={`status-overview-fill status-${item.key
                      .toLowerCase()
                      .replace(" ", "-")}`}
                    style={{
                      width: `${totalRequests ? (item.value / totalRequests) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
