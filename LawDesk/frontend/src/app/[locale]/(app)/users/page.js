"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useCreateAttorneyMutation } from "@/hooks/queries/useAttorneyQueries";
import { useCreateClientMutation } from "@/hooks/queries/useClientQueries";
import {
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
  useUsersQuery,
} from "@/hooks/queries/useUserQueries";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatNumber } from "@/lib/formatters";

const practiceAreas = [
  { value: "Corporate", key: "corporate" },
  { value: "Property", key: "property" },
  { value: "Employment", key: "employment" },
  { value: "Family", key: "family" },
];

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

function PasswordVisibilityIcon({ visible }) {
  const sharedProps = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    style: { display: "block" },
  };

  if (visible) {
    return (
      <svg {...sharedProps}>
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    );
  }

  return (
    <svg {...sharedProps}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function UsersPage() {
  const locale = useLocale();
  const t = useTranslations("Users");
  const tCommon = useTranslations("Common");
  const tAuth = useTranslations("Auth");
  const tErrors = useTranslations("Errors");

  const [activeTab, setActiveTab] = useState("attorneys");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortOrder, setSortOrder] = useState("desc");
  const [actionError, setActionError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const {
    data: usersResult,
    isLoading,
    isFetching,
    error: usersError,
  } = useUsersQuery({
    page,
    pageSize,
    search: debouncedSearch,
    role: activeTab === "attorneys" ? "attorney" : "client",
    sortBy: "createdAt",
    sortOrder,
  });
  const users = usersResult?.users ?? [];
  const pagination = usersResult?.pagination;
  const createAttorneyMutation = useCreateAttorneyMutation();
  const createClientMutation = useCreateClientMutation();
  const updateUserMutation = useUpdateUserMutation();
  const updateUserStatusMutation = useUpdateUserStatusMutation();

  const pageError =
    actionError ||
    (usersError
      ? getApiErrorMessage(
          usersError,
          tErrors("loadUsers"),
          tErrors("networkError"),
        )
      : "");
  const isSaving =
    createAttorneyMutation.isPending ||
    createClientMutation.isPending ||
    updateUserMutation.isPending;

  const visibleUsers = users;
  const attorneyCount = usersResult?.roleCounts?.attorney ?? 0;
  const clientCount = usersResult?.roleCounts?.client ?? 0;

  function openDialog(user = null) {
    setDialog({ type: activeTab, userId: user?.id ?? null });
    setFormError("");
    setShowPassword(false);
    setForm({
      name: user?.name ?? "",
      email: user?.email ?? "",
      practiceArea: user?.practiceArea ?? "Corporate",
      phone: user?.phone ?? "",
      company: user?.company ?? "",
      active: user?.isActive ?? true,
      temporaryPassword: "",
    });
  }

  async function saveUser(event) {
    event.preventDefault();
    if (!dialog) return;
    setFormError("");

    const payload = {
      name: form.name,
      email: form.email,
      phone: form.phone,
      isActive: form.active,
      ...(dialog.type === "attorneys"
        ? { practiceArea: form.practiceArea }
        : { company: form.company }),
    };

    try {
      if (dialog.userId) {
        await updateUserMutation.mutateAsync({
          userId: dialog.userId,
          changes: payload,
        });
      } else if (dialog.type === "attorneys") {
        await createAttorneyMutation.mutateAsync({
          ...payload,
          isActive: form.active,
          temporaryPassword: form.temporaryPassword,
        });
      } else {
        await createClientMutation.mutateAsync({
          ...payload,
          isActive: form.active,
          temporaryPassword: form.temporaryPassword,
        });
      }

      setDialog(null);
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, tErrors("saveUser"), tErrors("networkError")),
      );
    }
  }

  async function toggleUserStatus(user) {
    setActionError("");
    setUpdatingUserId(user.id);
    try {
      await updateUserStatusMutation.mutateAsync({
        userId: user.id,
        isActive: !user.isActive,
      });
    } catch (error) {
      setActionError(
        getApiErrorMessage(
          error,
          tErrors("updateUserStatus"),
          tErrors("networkError"),
        ),
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  const isAttorney = activeTab === "attorneys";

  return (
    <main className="users-page">
      <header className="users-page-heading">
        <div>
          <p>{t("pageDescription")}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary users-add-button"
          onClick={() => openDialog()}
        >
          <span aria-hidden="true">+</span>
          {isAttorney ? t("addAttorney") : t("addClient")}
        </button>
      </header>

      <section className="users-panel" aria-label={t("manageUsersAria")}>
        <div
          className="users-tabs"
          role="tablist"
          aria-label={t("userTypeAria")}
        >
          <button
            type="button"
            role="tab"
            id="attorneys-tab"
            aria-selected={isAttorney}
            aria-controls="users-table-panel"
            className={`users-tab ${isAttorney ? "active" : ""}`}
            onClick={() => {
              setActiveTab("attorneys");
              setSearch("");
              setDebouncedSearch("");
              setPage(1);
            }}
          >
            {t("attorneysTab")} <span>{formatNumber(attorneyCount, locale)}</span>
          </button>
          <button
            type="button"
            role="tab"
            id="clients-tab"
            aria-selected={!isAttorney}
            aria-controls="users-table-panel"
            className={`users-tab ${!isAttorney ? "active" : ""}`}
            onClick={() => {
              setActiveTab("clients");
              setSearch("");
              setDebouncedSearch("");
              setPage(1);
            }}
          >
            {t("clientsTab")} <span>{formatNumber(clientCount, locale)}</span>
          </button>
        </div>

        {pageError && (
          <div className="alert alert-danger mx-3 mt-3" role="alert">
            {pageError}
          </div>
        )}

        <div className="users-search-wrap">
          <label className="visually-hidden" htmlFor="users-search">
            {t("searchLabel")}
          </label>
          <input
            id="users-search"
            type="search"
            className="form-control users-search"
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {isFetching && !isLoading && (
            <span className="small text-muted" role="status">
              {tCommon("updating")}
            </span>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary mt-2 fw-normal"
            onClick={() =>
              setSortOrder((order) => (order === "desc" ? "asc" : "desc"))
            }
            aria-label={t("sortAria")}
          >
            {t("sortNewest")} {sortOrder === "desc" ? "↓" : "↑"}
          </button>
        </div>

        {isLoading ? (
          <p className="users-empty-state" role="status">
            {t("loadingUsers")}
          </p>
        ) : (
          <div
            id="users-table-panel"
            role="tabpanel"
            aria-labelledby={isAttorney ? "attorneys-tab" : "clients-tab"}
            className="table-responsive users-table-wrap"
          >
            <table className="table align-middle mb-0 users-table">
              <thead>
                {isAttorney ? (
                  <tr>
                    <th scope="col">{t("colName")}</th>
                    <th scope="col">{t("colPracticeArea")}</th>
                    <th scope="col">{t("colCaseload")}</th>
                    <th scope="col">{t("colStatus")}</th>
                    <th scope="col">{t("colActions")}</th>
                  </tr>
                ) : (
                  <tr>
                    <th scope="col">{t("colName")}</th>
                    <th scope="col">{t("colPhone")}</th>
                    <th scope="col">{t("colCompany")}</th>
                    <th scope="col">{t("colRequests")}</th>
                    <th scope="col">{t("colStatus")}</th>
                    <th scope="col">{t("colActions")}</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="users-person">
                        <span className="users-avatar" aria-hidden="true">
                          {getInitials(user.name)}
                        </span>
                        <span className="users-person-copy">
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </span>
                      </div>
                    </td>
                    {isAttorney ? (
                      <>
                        <td>{user.practiceArea || "—"}</td>
                        <td>
                          {t("activeCaseload", {
                            count: formatNumber(user.activeCaseload ?? 0, locale),
                          })}
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{user.phone || "—"}</td>
                        <td>{user.company || tCommon("notAvailable")}</td>
                        <td>
                          {t("totalRequests", {
                            count: formatNumber(user.totalRequests ?? 0, locale),
                          })}
                        </td>
                      </>
                    )}
                    <td>
                      <span
                        className={`users-status-badge ${
                          user.isActive
                            ? "users-status-active"
                            : "users-status-inactive"
                        }`}
                      >
                        <span className="users-status-dot" aria-hidden="true" />
                        {user.isActive
                          ? t("activeStatus")
                          : t("inactiveStatus")}
                      </span>
                    </td>
                    <td>
                      <div className="users-row-actions">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => openDialog(user)}
                        >
                          {tCommon("edit")}
                        </button>
                        <button
                          type="button"
                          className={`btn ${
                            user.isActive
                              ? "btn-outline-danger"
                              : "btn-outline-success"
                          }`}
                          onClick={() => toggleUserStatus(user)}
                          disabled={updatingUserId === user.id}
                        >
                          {updatingUserId === user.id
                            ? t("updatingStatus")
                            : user.isActive
                              ? t("deactivate")
                              : t("activate")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!pageError && visibleUsers.length === 0 && (
              <p className="users-empty-state">
                {debouncedSearch
                  ? t("noMatchingUsers")
                  : isAttorney
                    ? t("noAttorneysAdded")
                    : t("noClientsAdded")}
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
                  <label className="small" htmlFor="user-page-size">
                    {tCommon("rows")}
                  </label>
                  <select
                    id="user-page-size"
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
                      pagination.currentPage >= pagination.totalPages ||
                      isFetching
                    }
                    onClick={() => setPage((current) => current + 1)}
                  >
                    {tCommon("next")}
                  </button>
                </div>
              </nav>
            )}
          </div>
        )}
      </section>

      {dialog && (
        <div
          className="users-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setDialog(null);
            }
          }}
        >
          <section
            className="users-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="users-modal-title"
          >
            <button
              type="button"
              className="users-modal-close"
              aria-label={t("closeDialogAria")}
              onClick={() => setDialog(null)}
              disabled={isSaving}
            >
              ×
            </button>
            <h3 id="users-modal-title">
              {dialog.type === "attorneys"
                ? dialog.userId
                  ? t("editAttorneyTitle")
                  : t("addAttorneyTitle")
                : dialog.userId
                  ? t("editClientTitle")
                  : t("addClientTitle")}
            </h3>

            <form className="users-modal-form" onSubmit={saveUser}>
              {formError && (
                <div className="alert alert-danger" role="alert">
                  {formError}
                </div>
              )}
              <label className="users-form-field">
                <span className="field-label">
                  {t("fullNameLabel")} <span className="required-star">*</span>
                </span>
                <input
                  className="form-control"
                  required
                  value={form.name}
                  placeholder={t("fullNamePlaceholder")}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="users-form-field">
                <span className="field-label">
                  {t("emailLabel")} <span className="required-star">*</span>
                </span>
                <input
                  className="form-control"
                  type="email"
                  required
                  placeholder={t("emailPlaceholder")}
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="users-form-field">
                <span className="field-label">
                  {t("phoneLabel")} <span className="required-star">*</span>
                </span>
                <input
                  className="form-control"
                  type="tel"
                  placeholder={t("phonePlaceholder")}
                  required
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                />
              </label>
              {dialog.type === "attorneys" ? (
                <label className="users-form-field">
                  {t("practiceAreaLabel")}
                  <select
                    className="form-select form-select-sm"
                    value={form.practiceArea}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        practiceArea: event.target.value,
                      }))
                    }
                  >
                    {practiceAreas.map((area) => (
                      <option key={area.value} value={area.value}>
                        {tCommon(`categories.${area.key}`)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="users-form-field">
                  {t("companyLabel")}
                  <input
                    placeholder={t("companyPlaceholder")}
                    className="form-control"
                    value={form.company}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        company: event.target.value,
                      }))
                    }
                  />
                </label>
              )}
              {!dialog.userId && (
                <label className="users-form-field">
                  <span className="field-label">
                    {t("passwordLabel")}{" "}
                    <span className="required-star">*</span>
                  </span>
                  <div className="login-password-input">
                    <input
                      className="form-control"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      placeholder={t("passwordPlaceholder")}
                      value={form.temporaryPassword}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          temporaryPassword: event.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      aria-label={
                        showPassword
                          ? tAuth("hidePassword")
                          : tAuth("showPassword")
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                    >
                      <PasswordVisibilityIcon visible={showPassword} />
                    </button>
                  </div>
                </label>
              )}
              <label className="users-form-field">
                {t("accountStatusLabel")}
                <select
                  className="form-select form-select-sm"
                  value={form.active ? "active" : "inactive"}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      active: event.target.value === "active",
                    }))
                  }
                >
                  <option value="active">{t("activeStatus")}</option>
                  <option value="inactive">{t("inactiveStatus")}</option>
                </select>
              </label>
              <div className="users-modal-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setDialog(null)}
                  disabled={isSaving}
                >
                  {tCommon("cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSaving}
                >
                  {isSaving
                    ? tCommon("saving")
                    : dialog.userId
                      ? tCommon("saveChanges")
                      : t("addUserButton")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
