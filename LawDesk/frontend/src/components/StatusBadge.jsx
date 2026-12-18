"use client";

import { useTranslations } from "next-intl";

const statusClasses = {
  "Action Required": "status-action-required",
  "In Review": "status-in-review",
  Completed: "status-completed",
  Voided: "status-voided",
};

const statusKeys = {
  "Action Required": "actionRequired",
  "In Review": "inReview",
  Completed: "completed",
  Voided: "voided",
};

export default function StatusBadge({ status }) {
  const t = useTranslations("Status");
  const label = statusKeys[status] ? t(statusKeys[status]) : status;

  return (
    <span className={`status-badge ${statusClasses[status] || ""}`}>
      <span className="status-dot"></span>
      {label}
    </span>
  );
}
