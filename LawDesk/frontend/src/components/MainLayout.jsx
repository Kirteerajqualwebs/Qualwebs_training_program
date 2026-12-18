"use client";

import Sidebar from "./Sidebar";
import Header from "./Header";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslations } from "next-intl";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useCurrentUserQuery,
  useLogoutMutation,
} from "@/hooks/queries/useAuthQueries";
import {
  setAuthError,
  setIsLoadingUser,
  setIsLoggingOut,
  setUser,
} from "@/redux/features/auth/authSlice";

function getUserInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function MainLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const tNav = useTranslations("Navigation");
  const tAuth = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const tErrors = useTranslations("Errors");
  const tProfile = useTranslations("Profile");

  const { user, isLoadingUser, authError, isLoggingOut } = useSelector(
    (state) => state.auth,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const {
    data: currentUser,
    isLoading: isLoadingCurrentUser,
    isError: isCurrentUserError,
    error: currentUserError,
  } = useCurrentUserQuery();
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    dispatch(setIsLoadingUser(isLoadingCurrentUser));

    if (currentUser) {
      dispatch(setUser(currentUser));
      dispatch(setAuthError(""));
    }
  }, [currentUser, dispatch, isLoadingCurrentUser]);

  useEffect(() => {
    if (!isCurrentUserError || !currentUserError) return;

    if (currentUserError.response?.status === 401) {
      dispatch(setUser(null));
      router.replace("/login");
      return;
    }

    dispatch(
      setAuthError(
        getApiErrorMessage(
          currentUserError,
          tErrors("verifySession"),
          tErrors("networkError"),
        ),
      ),
    );
  }, [currentUserError, dispatch, isCurrentUserError, router, tErrors]);

  useEffect(() => {
    if (
      !isLoadingUser &&
      user &&
      ((pathname === "/users" && user.role !== "admin") ||
        (pathname === "/requests/new" && user.role !== "client"))
    ) {
      router.replace("/dashboard");
    }
  }, [isLoadingUser, pathname, router, user]);

  async function handleLogout() {
    setLogoutError("");
    dispatch(setIsLoggingOut(true));

    try {
      await logoutMutation.mutateAsync();
      dispatch(setUser(null));
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        getApiErrorMessage(
          error,
          tErrors("logOutFailed"),
          tErrors("networkError"),
        ),
      );
    } finally {
      dispatch(setIsLoggingOut(false));
    }
  }

  if (isLoadingUser) {
    return (
      <main className="container py-5" role="status">
        {tAuth("checkingSession")}
      </main>
    );
  }

  if (authError) {
    return (
      <main className="container py-5">
        <div className="alert alert-danger" role="alert">
          {authError}
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => window.location.reload()}
        >
          {tCommon("retry")}
        </button>
      </main>
    );
  }

  if (!user) return null;

  if (
    (pathname === "/users" && user.role !== "admin") ||
    (pathname === "/requests/new" && user.role !== "client")
  ) {
    return null;
  }

  const requestsTitle =
    user.role === "client"
      ? tNav("myRequests")
      : user.role === "attorney"
        ? tNav("assignedRequests")
        : tNav("requests");
  const pageTitles = {
    "/dashboard": tNav("dashboard"),
    "/requests": requestsTitle,
    "/requests/new": tNav("newRequest"),
    "/users": tNav("users"),
  };
  const title =
    pageTitles[pathname] ||
    (pathname.startsWith("/requests/")
      ? tNav("requestDetails")
      : tCommon("appName"));

  return (
    <div className="app-shell d-flex min-vh-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        role={user.role}
      />
      <div className="app-main">
        <Header
          title={title}
          userName={user.name}
          userRole={
            user.role === "admin"
              ? tProfile("roleAdministrator")
              : user.role === "attorney"
                ? tProfile("roleAttorney")
                : tProfile("roleClient")
          }
          userInitials={getUserInitials(user.name)}
          menuExpanded={sidebarOpen}
          onMenuToggle={() => setSidebarOpen((open) => !open)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />
        {logoutError && (
          <div className="alert alert-danger mx-4 mt-3" role="alert">
            {logoutError}
          </div>
        )}
        <div className="app-content">{children}</div>
      </div>
    </div>
  );
}
