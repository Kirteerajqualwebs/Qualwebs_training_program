"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/lib/api-error";
import { useLoginMutation } from "@/hooks/queries/useAuthQueries";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const tErrors = useTranslations("Errors");

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const loginMutation = useLoginMutation();
  const isSubmitting = loginMutation.isPending;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      await loginMutation.mutateAsync({ email, password });
      router.replace("/dashboard");
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          tErrors("signInFailed"),
          tErrors("networkError"),
        ),
      );
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand-section" aria-label={t("aboutBrandAria")}>
        <div className="login-brand">
          <span className="login-brand-mark" aria-hidden="true">
            §
          </span>
          <span>{tCommon("appName")}</span>
        </div>

        <div className="login-brand-content">
          <h1>
            {t("brandHeadlineLine1")}
            <br />
            {t("brandHeadlineLine2")}
          </h1>
          <p>{t("brandDescription")}</p>
        </div>

        <div className="login-brand-footer">{t("brandFooter")}</div>
      </section>

      <section className="login-form-section" aria-labelledby="login-title">
        <div className="login-form-content">
          <div className="d-flex justify-content-end mb-3">
            <LanguageSwitcher />
          </div>

          <h2 id="login-title">{t("signInTitle")}</h2>
          <p className="login-description">{t("signInDescription")}</p>

          <form onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                {t("emailLabel")}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                className="form-control"
                placeholder={t("emailPlaceholder")}
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="password" className="form-label">
                {t("passwordLabel")}
              </label>
              <div className="login-password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  className="form-control"
                  placeholder={t("passwordPlaceholder")}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={
                    showPassword ? t("hidePassword") : t("showPassword")
                  }
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? t("hide") : t("show")}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary login-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? t("signingIn") : t("signInButton")}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
