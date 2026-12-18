"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import RequestsTable from "@/components/RequestsTable";
import { useRequestsQuery } from "@/hooks/queries/useRequestQueries";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatNumber } from "@/lib/formatters";

const statuses = [
  { value: "All", key: "allStatuses", ns: "Requests" },
  { value: "In Review", key: "inReview", ns: "Status" },
  { value: "Action Required", key: "actionRequired", ns: "Status" },
  { value: "Completed", key: "completed", ns: "Status" },
  { value: "Voided", key: "voided", ns: "Status" },
];

const categories = [
  { value: "Corporate", key: "corporate" },
  { value: "Employment", key: "employment" },
  { value: "Family", key: "family" },
  { value: "Property", key: "property" },
];

export default function RequestsPage() {
  const locale = useLocale();
  const t = useTranslations("Requests");
  const tCommon = useTranslations("Common");
  const tStatus = useTranslations("Status");
  const tErrors = useTranslations("Errors");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [activeStatus, setActiveStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortOrder, setSortOrder] = useState("desc");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const filters = {
    page,
    pageSize,
    search: debouncedSearch,
    status: activeStatus === "All" ? "" : activeStatus,
    category: category === "All categories" ? "" : category,
    sortBy: "createdAt",
    sortOrder,
  };
  const {
    data,
    isLoading,
    isFetching,
    error: requestError,
  } = useRequestsQuery(filters);
  const requests = data?.requests ?? [];
  const pagination = data?.pagination;
  const error = requestError
    ? getApiErrorMessage(
        requestError,
        tErrors("loadRequests"),
        tErrors("networkError"),
      )
    : "";

  return (
    <main className="requests-page">
      <p className="requests-count">
        {isLoading
          ? t("loadingRequests")
          : t("countFound", {
              count: formatNumber(pagination?.totalRecords ?? 0, locale),
            })}
        {isFetching && !isLoading ? ` · ${tCommon("updating")}` : ""}
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <section className="requests-container">
        <div className="requests-toolbar">
          <input
            type="text"
            className="form-control search-input"
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchAria")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            className="form-select category-select small"
            aria-label={t("categoryAria")}
            role="button"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option className="small" value="All categories">
              {t("allCategories")}
            </option>
            {categories.map((item) => (
              <option className="small" key={item.value} value={item.value}>
                {tCommon(`categories.${item.key}`)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-secondary fw-normal"
            onClick={() =>
              setSortOrder((order) => (order === "desc" ? "asc" : "desc"))
            }
            aria-label={t("dateSortAria")}
          >
            {t("dateSortLabel")} {sortOrder === "desc" ? "↓" : "↑"}
          </button>
        </div>

        <div className="requests-status-filters">
          {statuses.map((status) => (
            <button
              type="button"
              key={status.value}
              className={`status-filter ${
                activeStatus === status.value ? "active" : ""
              }`}
              aria-pressed={activeStatus === status.value}
              onClick={() => {
                setActiveStatus(status.value);
                setPage(1);
              }}
            >
              {status.ns === "Requests"
                ? t(status.key)
                : tStatus(status.key)}
            </button>
          ))}
        </div>

        {!isLoading && requests.length > 0 && (
          <RequestsTable requests={requests} />
        )}

        {!isLoading && !error && requests.length === 0 && (
          <p className="text-center text-muted py-4 mb-0">
            {pagination?.totalRecords === 0
              ? t("noMatchingFilters")
              : t("noAccountRequests")}
          </p>
        )}
        {pagination && pagination.totalPages > 0 && (
          <nav
            className="d-flex align-items-center justify-content-between gap-3 flex-wrap px-3 py-3"
            aria-label={t("paginationAria")}
          >
            <span className="small text-muted">
              {t("paginationSummary", {
                currentPage: formatNumber(pagination.currentPage, locale),
                totalPages: formatNumber(pagination.totalPages, locale),
                totalRecords: formatNumber(pagination.totalRecords, locale),
              })}
            </span>
            <div className="d-flex align-items-center gap-2">
              <label className="small" htmlFor="request-page-size">
                {tCommon("rows")}
              </label>
              <select
                id="request-page-size"
                className="form-select form-select-sm w-auto"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {formatNumber(size, locale)}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={pagination.currentPage <= 1 || isFetching}
                onClick={() => setPage((current) => current - 1)}
              >
                {tCommon("previous")}
              </button>
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={
                  pagination.currentPage >= pagination.totalPages || isFetching
                }
                onClick={() => setPage((current) => current + 1)}
              >
                {tCommon("next")}
              </button>
            </div>
          </nav>
        )}
      </section>
    </main>
  );
}
