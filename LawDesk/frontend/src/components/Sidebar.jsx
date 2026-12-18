"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

function NavigationIcon({ iconKey }) {
  const sharedProps = {
    className: "sidebar-link-icon",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (iconKey === "dashboard") {
    return (
      <svg {...sharedProps}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
      </svg>
    );
  }

  if (iconKey === "requests") {
    return (
      <svg {...sharedProps}>
        <path d="M8 3.5h6l4 4v13H6v-15a2 2 0 0 1 2-2Z" />
        <path d="M14 3.5v4h4M9 12h6M9 16h6" />
      </svg>
    );
  }

  if (iconKey === "new-request") {
    return (
      <svg {...sharedProps}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    );
  }

  return (
    <svg {...sharedProps}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20v-1a5.5 5.5 0 0 1 11 0v1Z" />
      <path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a4.5 4.5 0 0 1 2.5 4v2" />
    </svg>
  );
}

export default function Sidebar({ isOpen, onClose, role }) {
  const pathname = usePathname();
  const tNav = useTranslations("Navigation");
  const tCommon = useTranslations("Common");

  const navigation = [
    { key: "dashboard", label: tNav("dashboard"), href: "/dashboard" },
    {
      key: "requests",
      label: role === "client" ? tNav("myRequests") : tNav("requests"),
      href: "/requests",
    },
    ...(role === "client"
      ? [{ key: "new-request", label: tNav("newRequest"), href: "/requests/new" }]
      : []),
    ...(role === "admin"
      ? [{ key: "users", label: tNav("users"), href: "/users" }]
      : []),
  ];

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="sidebar-backdrop d-lg-none"
          onClick={onClose}
          aria-label={tNav("closeNavigation")}
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar ${isOpen ? "sidebar-open" : ""}`}
        aria-label={tNav("mainSidebar")}
      >
        <div className="sidebar-logo">
          <div className="sidebar-brand">
            <span className="logo-mark" aria-hidden="true">
              §
            </span>
            <span>{tCommon("appName")}</span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-light d-lg-none"
            onClick={onClose}
            aria-label={tNav("closeNavigation")}
          >
            {tCommon("close")}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label={tNav("mainNavigation")}>
          {navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/requests" &&
                pathname.startsWith("/requests/") &&
                pathname !== "/requests/new");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={onClose}
              >
                <NavigationIcon iconKey={item.key} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
