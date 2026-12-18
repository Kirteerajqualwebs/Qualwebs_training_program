export const USER_ROLES = Object.freeze({
  ADMIN: "admin",
  ATTORNEY: "attorney",
  CLIENT: "client",
});

export const REQUEST_STATUSES = Object.freeze({
  IN_REVIEW: "In Review",
  ACTION_REQUIRED: "Action Required",
  COMPLETED: "Completed",
  VOIDED: "Voided",
});

export const REQUEST_CATEGORIES = Object.freeze([
  "Corporate",
  "Employment",
  "Family",
  "Property",
]);
