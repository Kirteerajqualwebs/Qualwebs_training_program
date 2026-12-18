"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  useCreateRequestMutation,
  useRequestOptionsQuery,
} from "@/hooks/queries/useRequestQueries";
import { getApiErrorMessage } from "@/lib/api-error";

export default function NewRequestPage() {
  const t = useTranslations("Requests");
  const tNav = useTranslations("Navigation");
  const tCommon = useTranslations("Common");
  const tErrors = useTranslations("Errors");

  const [form, setForm] = useState({
    title: "",
    categoryId: "",
    assignedAttorneyId: "",
    description: "",
  });
  const [submitError, setSubmitError] = useState("");
  const [submittedRequest, setSubmittedRequest] = useState("");
  const {
    data: options = { categories: [], attorneys: [] },
    isLoading: isLoadingOptions,
    error: optionsQueryError,
  } = useRequestOptionsQuery();
  const createRequestMutation = useCreateRequestMutation();
  const isSubmitting = createRequestMutation.isPending;
  const optionsError = optionsQueryError
    ? getApiErrorMessage(
        optionsQueryError,
        tErrors("loadRequestOptions"),
        tErrors("networkError"),
      )
    : "";
  const selectedCategoryId = form.categoryId || options.categories[0]?.id || "";

  async function submitRequest(event) {
    event.preventDefault();
    setSubmitError("");
    setSubmittedRequest("");

    try {
      const request = await createRequestMutation.mutateAsync({
        ...form,
        categoryId: selectedCategoryId,
        assignedAttorneyId: form.assignedAttorneyId || null,
      });
      setSubmittedRequest(request.requestCode);
      setForm((current) => ({
        ...current,
        title: "",
        description: "",
      }));
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(
          error,
          tErrors("submitRequest"),
          tErrors("networkError"),
        ),
      );
    }
  }

  const hasCategories = options.categories.length > 0;

  return (
    <main className="container-fluid py-4 px-3 px-md-4 new-request-page">
      <div className="mx-auto" style={{ maxWidth: 960 }}>
        <Link
          href="/requests"
          className="btn btn-link p-0 mb-3 text-decoration-none"
        >
          ← {tNav("backToMyRequests")}
        </Link>

        <section className="card new-request-card shadow-none">
          <div className="card-body p-3 p-md-4">
            <h2 className="h6 fw-bold mb-4">{t("newRequestTitle")}</h2>

            {submittedRequest && (
              <div className="alert alert-success py-2 small" role="status">
                {t("submittedBanner", { requestCode: submittedRequest })}{" "}
                <Link href="/requests">{t("viewYourRequests")}</Link>
              </div>
            )}
            {optionsError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {optionsError}
              </div>
            )}
            {!isLoadingOptions && !optionsError && !hasCategories && (
              <div className="alert alert-warning py-2 small" role="alert">
                {t("noCategoriesWarning")}
              </div>
            )}
            {submitError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {submitError}
              </div>
            )}

            <form onSubmit={submitRequest}>
              <div className="mb-3">
                <label
                  className="form-label small fw-semibold"
                  htmlFor="request-title"
                >
                  {t("titleLabel")} <span className="text-danger">*</span>
                </label>
                <input
                  id="request-title"
                  name="title"
                  type="text"
                  className="form-control"
                  placeholder={t("titlePlaceholder")}
                  maxLength={200}
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label
                    className="form-label small fw-semibold"
                    htmlFor="request-category"
                  >
                    {t("categoryLabel")}
                  </label>
                  <select
                    id="request-category"
                    name="categoryId"
                    className="form-select"
                    value={selectedCategoryId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        categoryId: event.target.value,
                      }))
                    }
                    disabled={isLoadingOptions || !hasCategories}
                    required
                  >
                    {options.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label
                    className="form-label small fw-semibold"
                    htmlFor="assigned-attorney"
                  >
                    {t("assignAttorneyLabel")}
                  </label>
                  <select
                    id="assigned-attorney"
                    name="assignedAttorneyId"
                    className="form-select"
                    value={form.assignedAttorneyId || ""}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        assignedAttorneyId: event.target.value,
                      }))
                    }
                    disabled={isLoadingOptions}
                  >
                    <option value="">{t("selectAttorneyOption")}</option>
                    {options.attorneys.map((attorney) => (
                      <option key={attorney.id} value={attorney.id}>
                        {attorney.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-2">
                <label
                  className="form-label small fw-semibold"
                  htmlFor="request-description"
                >
                  {t("descriptionLabel")} <span className="text-danger">*</span>
                </label>
                <textarea
                  id="request-description"
                  name="description"
                  className="form-control"
                  rows="6"
                  maxLength={10000}
                  placeholder={t("descriptionPlaceholder")}
                  required
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </div>

              <p className="small text-secondary mb-4">
                {t("startsInReviewNote")}
              </p>

              <div className="d-flex justify-content-end gap-2">
                <Link
                  href="/requests"
                  className="btn btn-outline-secondary btn-md"
                >
                  {tCommon("cancel")}
                </Link>
                <button
                  type="submit"
                  className="btn btn-primary btn-md"
                  disabled={isLoadingOptions || !hasCategories || isSubmitting}
                >
                  {isSubmitting
                    ? tCommon("submitting")
                    : t("submitRequestButton")}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
