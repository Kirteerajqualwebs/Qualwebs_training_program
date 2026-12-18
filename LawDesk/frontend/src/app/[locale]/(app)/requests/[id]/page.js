"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { requestKeys } from "@/hooks/queries/queryKeys";
import {
  useApplyRequestActionMutation,
  useRequestDetailQuery,
  useSendRequestMessageMutation,
} from "@/hooks/queries/useRequestQueries";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDate, formatDateTime, formatTime } from "@/lib/formatters";
import { createRequestSocket } from "@/lib/request-socket";
import StatusBadge from "@/components/StatusBadge";

const statusTranslationKeys = {
  "In Review": "inReview",
  "Action Required": "actionRequired",
  Completed: "completed",
  Voided: "voided",
};

function translateStatus(status, tStatus) {
  const key = statusTranslationKeys[status];
  return key ? tStatus(key) : status;
}

const requests = {
  "REQ-1042": {
    title: "Review of commercial lease agreement",
    category: "Property",
    client: "Rohan Mehta",
    initials: "RM",
    attorney: "Arjun Nair",
    status: "Action Required",
    submitted: "11/24/2026",
    updated: "11/26/2026",
    description:
      "I am reviewing a commercial lease for a new office space. Could you help me understand the renewal terms, maintenance responsibilities, and the early termination clause before I sign?",
    phone: "+91 98765 43210",
    email: "rohan.mehta@example.com",
    attorneyEmail: "arjun.nair@lawdesk.test",
  },
  "REQ-1041": {
    title: "Trademark registration for brand name",
    category: "Corporate",
    client: "Priya Sharma",
    initials: "PS",
    attorney: "Meera Kapoor",
    status: "In Review",
    submitted: "11/23/2026",
    updated: "11/24/2026",
    description:
      "We want to register our new brand name and logo. Need to know the steps and the expected timeline.",
    phone: "98111 22334",
    email: "priya.sharma@mail.test",
    attorneyEmail: "meera.kapoor@lawdesk.test",
    messages: [
      {
        author: "Priya Sharma",
        initials: "PS",
        role: "Client",
        date: "11/23/2026",
        time: "9:15 AM",
        text: "Is the brand name available in class 25 and class 35?",
        isClient: true,
      },
      {
        author: "Meera Kapoor",
        initials: "MK",
        role: "You",
        date: "11/24/2026",
        time: "10:30 AM",
        text: "I am running the search now. Expect the first filing steps by Friday.",
        isClient: false,
      },
      {
        author: "Meera Kapoor",
        initials: "MK",
        role: "You",
        date: "11/24/2026",
        time: "10:32 AM",
        text: "Please keep the logo file handy in case we need the vector version.",
        isClient: false,
      },
    ],
    history: [
      {
        title: "In Review",
        detail: "Assigned to Meera Kapoor",
        time: "11/24/2026 10:05 AM",
      },
      {
        title: "In Review",
        detail: "Submitted by Priya Sharma",
        time: "11/23/2026 9:10 AM",
      },
    ],
  },
  "REQ-1038": {
    title: "Employment contract clarification",
    category: "Employment",
    client: "Rohan Mehta",
    initials: "RM",
    attorney: "Meera Kapoor",
    status: "Completed",
    submitted: "11/19/2026",
    updated: "11/22/2026",
    description:
      "I need clarification on a few terms in my employment agreement, including the notice period and confidentiality provisions.",
    phone: "+91 98765 43210",
    email: "rohan.mehta@example.com",
    attorneyEmail: "meera.kapoor@lawdesk.test",
  },
  "REQ-1035": {
    title: "Property dispute with neighbor",
    category: "Property",
    client: "Kabir Singh",
    initials: "KS",
    attorney: "Arjun Nair",
    status: "Voided",
    submitted: "11/16/2026",
    updated: "11/18/2026",
    description:
      "I would like advice about a boundary disagreement with a neighboring property owner and the documents that may help resolve it.",
    phone: "+91 98765 43212",
    email: "kabir.singh@example.com",
    attorneyEmail: "arjun.nair@lawdesk.test",
  },
  "REQ-1031": {
    title: "Divorce settlement query",
    category: "Family",
    client: "Ananya Iyer",
    initials: "AI",
    attorney: "Sana Qureshi",
    status: "Completed",
    submitted: "11/12/2026",
    updated: "11/17/2026",
    description:
      "I have questions about the settlement process and would appreciate guidance on the documents and next steps involved.",
    phone: "+91 98765 43213",
    email: "ananya.iyer@example.com",
    attorneyEmail: "sana.qureshi@lawdesk.test",
  },
  "REQ-1029": {
    title: "Draft shareholder agreement",
    category: "Corporate",
    client: "Priya Sharma",
    initials: "PS",
    attorney: "Meera Kapoor",
    status: "In Review",
    submitted: "11/10/2026",
    updated: "11/15/2026",
    description:
      "We are preparing a shareholder agreement and need help outlining roles, decision-making, and transfer of shares.",
    phone: "+91 98765 43211",
    email: "priya.sharma@example.com",
    attorneyEmail: "meera.kapoor@lawdesk.test",
  },
};

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("");
}

function getInitialMessages(request) {
  if (request.messages) return request.messages;

  return [
    {
      author: request.client,
      initials: request.initials,
      role: "Client",
      date: request.submitted,
      time: "10:32 AM",
      text: "I have added the relevant documents for this request. Please let me know if you need anything else.",
      isClient: true,
    },
    {
      author: request.attorney,
      initials: getInitials(request.attorney),
      role: "You",
      date: request.updated,
      time: "2:15 PM",
      text: "Thanks. I have reviewed the details and will follow up if I need any more information.",
      isClient: false,
    },
  ];
}

function getInitialHistory(request) {
  if (request.history) return request.history;

  return [
    {
      title: request.status,
      detail: `Assigned to ${request.attorney}`,
      time: request.updated,
    },
    {
      title: request.status,
      detail: `Submitted by ${request.client}`,
      time: request.submitted,
    },
  ];
}

function getActionDialogConfig(t) {
  return {
    void: {
      title: t("actionDialog.void.title"),
      label: t("actionDialog.void.label"),
      placeholder: t("actionDialog.void.placeholder"),
      help: t("actionDialog.void.help"),
      buttonLabel: t("actionDialog.void.buttonLabel"),
      buttonClass: "btn-outline-danger",
      required: false,
    },
    "request-action": {
      title: t("actionDialog.requestAction.title"),
      label: t("actionDialog.requestAction.label"),
      placeholder: t("actionDialog.requestAction.placeholder"),
      help: t("actionDialog.requestAction.help"),
      buttonLabel: t("actionDialog.requestAction.buttonLabel"),
      buttonClass: "btn-primary",
      required: true,
    },
    complete: {
      title: t("actionDialog.complete.title"),
      label: t("actionDialog.complete.label"),
      placeholder: t("actionDialog.complete.placeholder"),
      help: t("actionDialog.complete.help"),
      buttonLabel: t("actionDialog.complete.buttonLabel"),
      buttonClass: "btn-success",
      required: true,
    },
  };
}

export default function RequestDetailsPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const user = useSelector((state) => state.auth.user);
  const t = useTranslations("Requests");
  const tNav = useTranslations("Navigation");
  const tErrors = useTranslations("Errors");

  const demoRequest = user.role === "admin" ? requests[id] : null;
  const {
    data: request,
    isLoading,
    error: requestError,
    refetch: refetchRequest,
  } = useRequestDetailQuery(id, {
    enabled: !demoRequest && Boolean(id),
  });
  const error = requestError
    ? getApiErrorMessage(
        requestError,
        tErrors("requestUnavailable"),
        tErrors("networkError"),
      )
    : "";

  if (demoRequest) {
    return <RequestDetailsContent key={id} id={id} request={demoRequest} />;
  }

  if (isLoading) {
    return (
      <main className="container py-5" role="status">
        {t("loadingRequest")}
      </main>
    );
  }

  if (error || !request) {
    return (
      <main className="container-fluid py-4 px-3 px-md-4 request-details-page">
        <Link
          href="/requests"
          className="btn btn-link p-0 text-decoration-none"
        >
          ← {tNav("backToRequests")}
        </Link>
        <section className="card request-details-card mt-3">
          <div className="card-body p-4">
            <h2 className="h5">{t("requestNotFound")}</h2>
            <p className="mb-0 text-secondary">
              {error || tErrors("requestUnavailable")}
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <LiveRequestDetails
      key={request.id}
      request={request}
      user={user}
      refetchRequest={refetchRequest}
    />
  );
}

function mergeRequestMessages(existingMessages = [], incomingMessages = []) {
  const messagesById = new Map();
  [...existingMessages, ...incomingMessages].forEach((message) => {
    messagesById.set(message.id, message);
  });
  return [...messagesById.values()].sort(
    (first, second) =>
      new Date(first.createdAt).getTime() -
      new Date(second.createdAt).getTime(),
  );
}

function LiveRequestDetails({ request, user, refetchRequest }) {
  const locale = useLocale();
  const t = useTranslations("Requests");
  const tNav = useTranslations("Navigation");
  const tCommon = useTranslations("Common");
  const tStatus = useTranslations("Status");
  const tValidation = useTranslations("Validation");
  const tErrors = useTranslations("Errors");

  const queryClient = useQueryClient();
  const applyActionMutation = useApplyRequestActionMutation();
  const sendMessageMutation = useSendRequestMessageMutation();
  const [currentRequest, setCurrentRequest] = useState(request);
  const [isSocketReady, setIsSocketReady] = useState(false);
  const [activeAction, setActiveAction] = useState("");
  const [actionNote, setActionNote] = useState("");
  const [actionError, setActionError] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [messageError, setMessageError] = useState("");
  const [isSendingSocketMessage, setIsSendingSocketMessage] = useState(false);
  const isSubmittingAction = applyActionMutation.isPending;
  const isSendingMessage =
    isSendingSocketMessage || sendMessageMutation.isPending;
  const socketRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const attorney =
    currentRequest.assignedAttorney ?? currentRequest.preferredAttorney;
  const messages = currentRequest.messages ?? [];
  const history = currentRequest.statusHistory ?? [];
  const isClosed =
    currentRequest.status === "Completed" || currentRequest.status === "Voided";
  const actionDialogConfig = getActionDialogConfig(t);

  useEffect(() => {
    const socket = createRequestSocket();
    socketRef.current = socket;

    function handleConnect() {
      setIsSocketReady(false);
      socket
        .timeout(10000)
        .emit(
          "join_request",
          { requestId: currentRequest.id },
          (error, result) => {
            if (socketRef.current !== socket) return;
            if (!error && result?.ok) {
              setIsSocketReady(true);
              setMessageError("");
              refetchRequest({ throwOnError: true })
                .then(({ data: freshRequest }) => {
                  if (socketRef.current !== socket || !freshRequest) return;
                  setCurrentRequest((current) => {
                    const merged = {
                      ...current,
                      ...freshRequest,
                      messages: mergeRequestMessages(
                        current.messages,
                        freshRequest.messages,
                      ),
                    };
                    queryClient.setQueryData(
                      requestKeys.detail(currentRequest.id),
                      merged,
                    );
                    return merged;
                  });
                })
                .catch((refreshError) => {
                  if (socketRef.current !== socket) return;
                  setMessageError(
                    getApiErrorMessage(
                      refreshError,
                      tErrors("refreshDiscussion"),
                      tErrors("networkError"),
                    ),
                  );
                });
            } else {
              setMessageError(result?.error || tErrors("joinDiscussion"));
            }
          },
        );
    }

    function handleDisconnect() {
      setIsSocketReady(false);
    }

    function handleConnectError() {
      setIsSocketReady(false);
    }

    function handleRequestMessage(message) {
      if (!message?.id) return;
      setCurrentRequest((current) => {
        const existingMessages = current.messages ?? [];
        if (existingMessages.some((item) => item.id === message.id)) {
          return current;
        }
        const updated = {
          ...current,
          messages: [...existingMessages, message],
          updatedAt: message.createdAt,
        };
        queryClient.setQueryData(
          requestKeys.detail(currentRequest.id),
          updated,
        );
        return updated;
      });
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("request_message", handleRequestMessage);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("request_message", handleRequestMessage);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentRequest.id, queryClient, refetchRequest, tErrors]);

  useEffect(() => {
    const messagesContainer = messagesContainerRef.current;
    if (!messagesContainer) return;

    messagesContainer.scrollTo({
      top: messagesContainer.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length]);

  function openAction(action) {
    setActiveAction(action);
    setActionNote("");
    setActionError("");
  }

  async function submitAction(event) {
    event.preventDefault();
    const note = actionNote.trim();

    if (actionDialogConfig[activeAction].required && !note) {
      setActionError(tValidation("requiredMessage"));
      return;
    }

    setActionError("");
    try {
      const updatedRequest = await applyActionMutation.mutateAsync({
        requestId: currentRequest.id,
        action: activeAction,
        message: note,
      });
      setCurrentRequest(updatedRequest);
      setActiveAction("");
      setActionNote("");
    } catch (error) {
      setActionError(
        getApiErrorMessage(
          error,
          tErrors("updateRequest"),
          tErrors("networkError"),
        ),
      );
    }
  }

  async function submitMessage(event) {
    event.preventDefault();
    const text = messageDraft.trim();
    if (!text) return;

    setMessageError("");
    try {
      const socket = socketRef.current;
      let sentMessage;

      if (socket?.connected && isSocketReady) {
        setIsSendingSocketMessage(true);
        const result = await new Promise((resolve, reject) => {
          socket
            .timeout(10000)
            .emit(
              "send_request_message",
              { requestId: currentRequest.id, message: text },
              (error, response) => {
                if (error) {
                  reject(new Error(tErrors("serverDidNotConfirmMessage")));
                  return;
                }
                resolve(response);
              },
            );
        });
        if (!result?.ok) {
          throw new Error(result?.error || tErrors("sendMessage"));
        }
        sentMessage = result.message;
      } else {
        sentMessage = await sendMessageMutation.mutateAsync({
          requestId: currentRequest.id,
          message: text,
        });
      }

      setCurrentRequest((current) => {
        const updated = {
          ...current,
          messages: (current.messages ?? []).some(
            (message) => message.id === sentMessage.id,
          )
            ? current.messages
            : [...(current.messages ?? []), sentMessage],
          updatedAt: sentMessage.createdAt,
        };
        queryClient.setQueryData(
          requestKeys.detail(currentRequest.id),
          updated,
        );
        return updated;
      });
      setMessageDraft("");
    } catch (error) {
      setMessageError(
        error instanceof Error && !error.response && !error.request
          ? error.message
          : getApiErrorMessage(
              error,
              tErrors("sendMessage"),
              tErrors("networkError"),
            ),
      );
    } finally {
      setIsSendingSocketMessage(false);
    }
  }

  const activeDialog = actionDialogConfig[activeAction];
  const submittedDate = currentRequest.createdAt
    ? formatDate(currentRequest.createdAt, locale)
    : currentRequest.submitted;
  const updatedDate = currentRequest.updatedAt
    ? formatDate(currentRequest.updatedAt, locale)
    : currentRequest.updated;

  return (
    <main className="container-fluid py-4 px-3 px-md-4 request-details-page">
      <div className="request-details-content mx-auto">
        <Link
          href="/requests"
          className="btn btn-link p-0 mb-3 text-decoration-none"
        >
          ← {tNav("backToRequests")}
        </Link>

        <section className="card request-details-card request-summary-card mb-3">
          <div className="card-body p-3 p-md-4">
            <header className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
              <div className="request-min-w-0">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <span className="small fw-semibold text-secondary">
                    {currentRequest.requestCode}
                  </span>
                  <StatusBadge status={currentRequest.status} />
                </div>
                <h2 className="request-details-title mb-2">
                  {currentRequest.title}
                </h2>
                <p className="mb-0 small text-secondary">
                  {currentRequest.categoryName}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  {t("submittedOn", { date: submittedDate })}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  {t("updatedOn", { date: updatedDate })}
                </p>
              </div>
              {user.role === "attorney" && (
                <div className="d-flex flex-wrap gap-2 request-details-header-actions">
                  <button
                    type="button"
                    className="btn btn-outline-secondary request-details-action-secondary"
                    onClick={() => openAction("request-action")}
                    disabled={isClosed || isSubmittingAction}
                  >
                    {t("requestActionButton")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-success"
                    onClick={() => openAction("complete")}
                    disabled={isClosed || isSubmittingAction}
                  >
                    {t("markCompletedButton")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => openAction("void")}
                    disabled={isClosed || isSubmittingAction}
                  >
                    {t("voidButton")}
                  </button>
                </div>
              )}
            </header>
          </div>
        </section>

        <div className="request-details-columns">
          <div className="d-flex flex-column gap-3 request-details-main-column">
            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">{t("descriptionHeading")}</h3>
              </div>
              <div className="card-body">
                <p className="mb-0 text-body-secondary request-description">
                  {currentRequest.description}
                </p>
              </div>
            </section>

            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">{t("detailsHeading")}</h3>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <p className="request-detail-label mb-2">
                      {t("clientLabel")}
                    </p>
                    <div className="d-flex align-items-center gap-2">
                      <span className="request-avatar">
                        {getInitials(currentRequest.client?.name ?? "")}
                      </span>
                      <div className="request-min-w-0">
                        <strong className="d-block small">
                          {currentRequest.client?.name ?? "—"}
                        </strong>
                        {currentRequest.client?.email && (
                          <a
                            className="small text-secondary text-decoration-none text-break"
                            href={`mailto:${currentRequest.client.email}`}
                          >
                            {currentRequest.client.email}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-2">
                      {t("attorneyLabel")}
                    </p>
                    <div className="d-flex align-items-center gap-2">
                      <span className="request-avatar request-avatar-attorney">
                        {getInitials(attorney?.name ?? "")}
                      </span>
                      <div className="request-min-w-0">
                        <strong className="d-block small">
                          {attorney?.name ?? tCommon("unassigned")}
                        </strong>
                        {attorney?.email && (
                          <a
                            className="small text-secondary text-decoration-none text-break"
                            href={`mailto:${attorney.email}`}
                          >
                            {attorney.email}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-1">
                      {t("categoryLabel")}
                    </p>
                    <span className="small">{currentRequest.categoryName}</span>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-1">
                      {t("clientPhoneLabel")}
                    </p>
                    {currentRequest.client?.phone ? (
                      <a
                        className="small text-secondary text-decoration-none"
                        href={`tel:${currentRequest.client.phone.replace(/\s/g, "")}`}
                      >
                        {currentRequest.client.phone}
                      </a>
                    ) : (
                      <span className="small text-secondary">—</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">
                  {t("statusHistoryHeading")}
                </h3>
              </div>
              <div className="card-body">
                {history.length === 0 ? (
                  <p className="small text-secondary mb-0">
                    {t("noStatusUpdates")}
                  </p>
                ) : (
                  <ol className="list-unstyled mb-0">
                    {history.map((item, index) => (
                      <li
                        className="request-history-item d-flex gap-3"
                        key={`${item.createdAt}-${index}`}
                      >
                        <span
                          className="request-history-marker"
                          aria-hidden="true"
                        />
                        <div className="request-history-content">
                          <strong className="request-history-status">
                            {translateStatus(item.newStatus, tStatus)}
                          </strong>
                          <p className="small text-secondary mb-0">
                            {item.message ||
                              (item.previousStatus
                                ? t("statusChangedFrom", {
                                    status: translateStatus(
                                      item.previousStatus,
                                      tStatus,
                                    ),
                                  })
                                : t("submittedBy", {
                                    name:
                                      item.changedBy?.name ??
                                      currentRequest.client?.name ??
                                      t("clientLabel"),
                                  }))}
                            <span className="mx-1" aria-hidden="true">
                              ·
                            </span>
                            {formatDateTime(item.createdAt, locale)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          </div>

          <div className="request-details-discussion-column">
            <section className="card request-details-card request-discussion-card">
              <div className="card-header request-discussion-header px-3 px-md-4 py-3">
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div>
                    <h3 className="h6 fw-bold mb-1">
                      {t("discussionHeading")}
                    </h3>
                    <p className="small text-secondary mb-0">
                      {t("discussionPrivacyNote")}
                    </p>
                  </div>
                </div>
              </div>
              <div className="card-body request-discussion-body">
                {user.role === "admin" ? (
                  <p className="small text-secondary mb-0">
                    {t("discussionAdminNote")}
                  </p>
                ) : (
                  <div
                    ref={messagesContainerRef}
                    className="request-discussion-messages"
                    aria-live="polite"
                  >
                    {messages.length === 0 ? (
                      <p className="small text-secondary mb-0">
                        {t("noMessagesYet")}
                      </p>
                    ) : (
                      messages.map((message, index) => {
                        const isCurrentUser = message.sender?.id === user.id;
                        const messageDate = formatDate(
                          message.createdAt,
                          locale,
                        );
                        const previousMessage = messages[index - 1];

                        return (
                          <div
                            className="request-discussion-entry"
                            key={message.id}
                          >
                            {(!previousMessage ||
                              formatDate(previousMessage.createdAt, locale) !==
                                messageDate) && (
                              <p className="request-discussion-date">
                                {messageDate}
                              </p>
                            )}
                            <article
                              className={`request-message-group ${
                                isCurrentUser ? "is-own" : "is-other"
                              }`}
                            >
                              <div className="request-message-meta">
                                {!isCurrentUser && (
                                  <span className="request-avatar request-discussion-avatar">
                                    {getInitials(message.sender?.name ?? "")}
                                  </span>
                                )}
                                <strong className="small">
                                  {isCurrentUser
                                    ? tCommon("you")
                                    : (message.sender?.name ?? tCommon("user"))}
                                </strong>
                                <time>
                                  {formatTime(message.createdAt, locale)}
                                </time>
                                {isCurrentUser && (
                                  <span className="request-avatar request-discussion-avatar request-avatar-attorney">
                                    {getInitials(message.sender?.name ?? "")}
                                  </span>
                                )}
                              </div>
                              <p
                                className={`request-message-bubble ${
                                  message.sender?.role === "client"
                                    ? "request-message-client"
                                    : "request-message-attorney"
                                }`}
                              >
                                {message.text}
                              </p>
                            </article>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
                {user.role !== "admin" && (
                  <form
                    className="request-discussion-composer"
                    onSubmit={submitMessage}
                  >
                    <label
                      className="visually-hidden"
                      htmlFor="request-message"
                    >
                      {t("messageInputLabel")}
                    </label>
                    <input
                      id="request-message"
                      className="form-control"
                      type="text"
                      maxLength={5000}
                      placeholder={t("messageInputPlaceholder")}
                      value={messageDraft}
                      autoComplete="off"
                      onChange={(event) => {
                        setMessageDraft(event.target.value);
                        setMessageError("");
                      }}
                      disabled={isClosed || isSendingMessage}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={
                        isClosed || isSendingMessage || !messageDraft.trim()
                      }
                    >
                      {isSendingMessage ? tCommon("sending") : tCommon("send")}
                    </button>
                    {messageError && (
                      <p className="request-message-error" role="alert">
                        {messageError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
      {activeAction && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="modal d-block"
            tabIndex="-1"
            role="presentation"
            onMouseDown={(event) => {
              if (!isSubmittingAction && event.target === event.currentTarget) {
                setActiveAction("");
              }
            }}
          >
            <div className="modal-dialog modal-dialog-centered request-action-dialog">
              <form
                className="modal-content request-action-modal"
                onSubmit={submitAction}
                aria-labelledby="live-request-action-title"
              >
                <div className="modal-header border-0 px-4 pt-4 pb-2">
                  <h2
                    className="modal-title fs-6 fw-bold"
                    id="live-request-action-title"
                  >
                    {activeDialog.title}
                  </h2>
                </div>
                <div className="modal-body px-4 pt-1 pb-3">
                  <label
                    className="form-label small fw-semibold w-100"
                    htmlFor="live-request-action-note"
                  >
                    {activeDialog.label}{" "}
                    {activeDialog.required && (
                      <span className="text-danger">*</span>
                    )}
                    <textarea
                      id="live-request-action-note"
                      className="form-control form-control-sm request-action-textarea mt-2"
                      rows="4"
                      value={actionNote}
                      required={activeDialog.required}
                      onChange={(event) => {
                        setActionNote(event.target.value);
                        setActionError("");
                      }}
                      placeholder={activeDialog.placeholder}
                    />
                  </label>
                  <div className="request-action-help rounded-2 px-3 py-2 small text-secondary">
                    {activeDialog.help}
                  </div>
                  {actionError && (
                    <p className="small text-danger mt-2 mb-0" role="alert">
                      {actionError}
                    </p>
                  )}
                </div>
                <div className="modal-footer border-top px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm p-2"
                    onClick={() => setActiveAction("")}
                    disabled={isSubmittingAction}
                  >
                    {tCommon("cancel")}
                  </button>
                  <button
                    type="submit"
                    className={`btn btn-sm ${activeDialog.buttonClass} p-2`}
                    disabled={isSubmittingAction}
                  >
                    {isSubmittingAction
                      ? tCommon("saving")
                      : activeDialog.buttonLabel}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

function RequestDetailsContent({ id, request }) {
  const locale = useLocale();
  const t = useTranslations("Requests");
  const tNav = useTranslations("Navigation");
  const tCommon = useTranslations("Common");
  const tStatus = useTranslations("Status");
  const tValidation = useTranslations("Validation");

  const [status, setStatus] = useState(request.status);
  const [messages, setMessages] = useState(() => getInitialMessages(request));
  const [history, setHistory] = useState(() => getInitialHistory(request));
  const [draft, setDraft] = useState("");
  const [activeAction, setActiveAction] = useState("");
  const [actionNote, setActionNote] = useState("");
  const [actionError, setActionError] = useState("");

  const actionDialogConfig = getActionDialogConfig(t);

  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    setMessages((current) => [
      ...current,
      {
        author: request.attorney,
        initials: getInitials(request.attorney),
        role: "You",
        date: tCommon("today"),
        time: tCommon("justNow"),
        text,
        isClient: false,
      },
    ]);
    setDraft("");
  }

  function applyAction(event) {
    event.preventDefault();
    const nextStatus =
      activeAction === "complete"
        ? "Completed"
        : activeAction === "void"
          ? "Voided"
          : "Action Required";
    const note = actionNote.trim();

    if (actionDialogConfig[activeAction].required && !note) {
      setActionError(tValidation("requiredMessage"));
      return;
    }

    setStatus(nextStatus);
    setHistory((current) => [
      {
        title: nextStatus,
        detail: t("statusChangedFrom", {
          status: translateStatus(status, tStatus),
        }),
        time: tCommon("today"),
      },
      ...current,
    ]);
    if (note) {
      setMessages((current) => [
        ...current,
        {
          author: request.attorney,
          initials: getInitials(request.attorney),
          role: "You",
          date: tCommon("today"),
          time: tCommon("justNow"),
          text: note,
          isClient: false,
        },
      ]);
    }
    setActiveAction("");
    setActionNote("");
    setActionError("");
  }

  const activeDialog = actionDialogConfig[activeAction];

  return (
    <main className="container-fluid py-4 px-3 px-md-4 request-details-page">
      <div className="request-details-content mx-auto">
        <Link
          href="/requests"
          className="btn btn-link p-0 mb-3 text-decoration-none"
        >
          ← {tNav("backToRequests")}
        </Link>

        <section className="card request-details-card request-summary-card mb-3">
          <div className="card-body p-3 p-md-4">
            <header className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
              <div className="request-min-w-0">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <span className="small fw-semibold text-secondary">{id}</span>
                  <StatusBadge status={status} />
                </div>
                <h2 className="request-details-title mb-2">{request.title}</h2>
                <p className="mb-0 small text-secondary">
                  {request.category}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  {t("submittedOn", {
                    date: formatDate(request.submitted, locale),
                  })}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  {t("updatedOn", {
                    date: formatDate(request.updated, locale),
                  })}
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2 request-details-header-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary request-details-action-secondary"
                  onClick={() => setActiveAction("request-action")}
                  disabled={status === "Completed" || status === "Voided"}
                >
                  {t("requestActionButton")}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-success"
                  onClick={() => setActiveAction("complete")}
                  disabled={status === "Completed" || status === "Voided"}
                >
                  {t("markCompletedButton")}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => setActiveAction("void")}
                  disabled={status === "Completed" || status === "Voided"}
                >
                  {t("voidButton")}
                </button>
              </div>
            </header>
          </div>
        </section>

        <div className="request-details-columns">
          <div className="d-flex flex-column gap-3 request-details-main-column">
            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">{t("descriptionHeading")}</h3>
              </div>
              <div className="card-body">
                <p className="mb-0 text-body-secondary request-description">
                  {request.description}
                </p>
              </div>
            </section>

            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">{t("detailsHeading")}</h3>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <p className="request-detail-label mb-2">
                      {t("clientLabel")}
                    </p>
                    <div className="d-flex align-items-center gap-2">
                      <span className="request-avatar">{request.initials}</span>
                      <div className="request-min-w-0">
                        <strong className="d-block small">
                          {request.client}
                        </strong>
                        <a
                          className="small text-secondary text-decoration-none text-break"
                          href={`mailto:${request.email}`}
                        >
                          {request.email}
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-2">
                      {t("attorneyLabel")}
                    </p>
                    <div className="d-flex align-items-center gap-2">
                      <span className="request-avatar request-avatar-attorney">
                        {getInitials(request.attorney)}
                      </span>
                      <div className="request-min-w-0">
                        <strong className="d-block small">
                          {request.attorney}
                        </strong>
                        <a
                          className="small text-secondary text-decoration-none text-break"
                          href={`mailto:${request.attorneyEmail}`}
                        >
                          {request.attorneyEmail}
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-1">
                      {t("categoryLabel")}
                    </p>
                    <span className="small">{request.category}</span>
                  </div>
                  <div className="col-md-6">
                    <p className="request-detail-label mb-1">
                      {t("clientPhoneLabel")}
                    </p>
                    <a
                      className="small text-secondary text-decoration-none"
                      href={`tel:${request.phone.replace(/\s/g, "")}`}
                    >
                      {request.phone}
                    </a>
                  </div>
                </div>
              </div>
            </section>
            <section className="card request-details-card">
              <div className="card-header request-section-header">
                <h3 className="h6 fw-bold mb-0">
                  {t("statusHistoryHeading")}
                </h3>
              </div>
              <div className="card-body">
                <ol className="list-unstyled mb-0">
                  {history.map((item, index) => (
                    <li
                      className="request-history-item d-flex gap-3"
                      key={`${item.time}-${index}`}
                    >
                      <span
                        className="request-history-marker"
                        aria-hidden="true"
                      />
                      <div className="request-history-content">
                        <strong className="request-history-status">
                          {translateStatus(item.title, tStatus)}
                        </strong>
                        <p className="small text-secondary mb-0">
                          {item.detail}
                          <span className="mx-1" aria-hidden="true">
                            ·
                          </span>
                          {item.time}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </div>

          <div className="request-details-discussion-column">
            <section className="card request-details-card request-discussion-card">
              <div className="card-header request-discussion-header px-3 px-md-4 py-3">
                <h3 className="h6 fw-bold mb-1">{t("discussionHeading")}</h3>
                <p className="small text-secondary mb-0">
                  {t("discussionPrivacyNote")}
                </p>
              </div>
              <div className="card-body request-discussion-body">
                <div className="request-discussion-messages" aria-live="polite">
                  {messages.map((message, index) => (
                    <div
                      className="request-discussion-entry"
                      key={`${message.date}-${message.time}-${index}`}
                    >
                      {(index === 0 ||
                        message.date !== messages[index - 1].date) && (
                        <p className="request-discussion-date">
                          {message.date}
                        </p>
                      )}
                      <article
                        className={`request-message-group ${
                          message.isClient ? "is-other" : "is-own"
                        }`}
                      >
                        <div className="request-message-meta">
                          {message.isClient && (
                            <span className="request-avatar request-discussion-avatar">
                              {message.initials}
                            </span>
                          )}
                          <strong className="small">
                            {message.isClient
                              ? message.author
                              : tCommon("you")}
                          </strong>
                          <time>{message.time}</time>
                          {!message.isClient && (
                            <span className="request-avatar request-discussion-avatar request-avatar-attorney">
                              {message.initials}
                            </span>
                          )}
                        </div>
                        <p
                          className={`request-message-bubble ${
                            message.isClient
                              ? "request-message-client"
                              : "request-message-attorney"
                          }`}
                        >
                          {message.text}
                        </p>
                      </article>
                    </div>
                  ))}
                </div>

                <form
                  className="request-discussion-composer"
                  onSubmit={sendMessage}
                >
                  <label
                    className="visually-hidden"
                    htmlFor="discussion-message"
                  >
                    {t("messageInputLabel")}
                  </label>
                  <input
                    id="discussion-message"
                    className="form-control"
                    type="text"
                    placeholder={t("messageInputPlaceholder")}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    disabled={status === "Completed" || status === "Voided"}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={
                      status === "Completed" ||
                      status === "Voided" ||
                      !draft.trim()
                    }
                  >
                    {tCommon("send")}
                  </button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </div>

      {activeAction && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="modal d-block"
            tabIndex="-1"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setActiveAction("");
            }}
          >
            <div className="modal-dialog modal-dialog-centered request-action-dialog">
              <section
                className="modal-content request-action-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="request-action-title"
              >
                <div className="modal-header border-0 px-4 pt-4 pb-2">
                  <h2
                    className="modal-title fs-6 fw-bold"
                    id="request-action-title"
                  >
                    {activeDialog.title}
                  </h2>
                </div>
                <div className="modal-body px-4 pt-1 pb-3">
                  <label
                    className="form-label small fw-semibold w-100"
                    htmlFor="request-action-note"
                  >
                    {activeDialog.label}{" "}
                    {activeDialog.required && (
                      <span className="text-danger">*</span>
                    )}
                    <textarea
                      id="request-action-note"
                      className="form-control form-control-sm request-action-textarea mt-2"
                      rows="4"
                      value={actionNote}
                      aria-required={activeDialog.required}
                      onChange={(event) => {
                        setActionNote(event.target.value);
                        setActionError("");
                      }}
                      placeholder={activeDialog.placeholder}
                    />
                  </label>
                  <div className="request-action-help rounded-2 px-3 py-2 small text-secondary">
                    {activeDialog.help}
                  </div>
                  {actionError && (
                    <p className="small text-danger mt-2 mb-0" role="alert">
                      {actionError}
                    </p>
                  )}
                </div>
                <div className="modal-footer border-top px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-md"
                    onClick={() => setActiveAction("")}
                  >
                    {tCommon("cancel")}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-md ${activeDialog.buttonClass}`}
                    onClick={applyAction}
                  >
                    {activeDialog.buttonLabel}
                  </button>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
