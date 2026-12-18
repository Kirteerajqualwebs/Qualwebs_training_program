"use client";

import { useTranslations } from "next-intl";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Header({
  title,
  userName,
  userRole,
  userInitials = "AD",
  menuExpanded,
  onMenuToggle,
  onLogout,
  isLoggingOut,
}) {
  const tAuth = useTranslations("Auth");
  const tNav = useTranslations("Navigation");
  const tProfile = useTranslations("Profile");

  const resolvedUserName = userName || tProfile("roleAdministrator");
  const resolvedUserRole = userRole || tProfile("roleAdministrator");

  return (
    <header className="app-header d-flex align-items-center justify-content-between bg-white border-bottom">
      <div className="app-header-main d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-primary d-lg-none app-menu-toggle"
          aria-controls="app-sidebar"
          aria-expanded={menuExpanded}
          aria-label={menuExpanded ? tNav("closeMenu") : tNav("openMenu")}
          onClick={onMenuToggle}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="d-none d-md-block fw-semibold mb-0">{title}</h1>
      </div>

      <div className="app-header-actions">
        <LanguageSwitcher />

        <div
          className="app-header-avatar rounded-circle d-flex align-items-center justify-content-center"
          aria-hidden="true"
        >
          {userInitials}
        </div>

        <div className="app-header-user">
          <p className="mb-0 fw-semibold">{resolvedUserName}</p>
          <small className="text-muted app-header-role">
            {resolvedUserRole}
          </small>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm fw-semibold"
          onClick={onLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? tAuth("loggingOut") : tAuth("logOut")}
        </button>
      </div>
    </header>
  );
}
