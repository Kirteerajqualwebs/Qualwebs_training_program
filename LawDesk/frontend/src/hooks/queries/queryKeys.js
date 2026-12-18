export const authKeys = {
  all: ["auth"],
  currentUser: () => [...authKeys.all, "currentUser"],
};

export const requestKeys = {
  all: ["requests"],
  lists: () => [...requestKeys.all, "list"],
  list: (filters = {}) => [...requestKeys.lists(), filters],
  options: () => [...requestKeys.all, "options"],
  summary: () => [...requestKeys.all, "summary"],
  details: () => [...requestKeys.all, "detail"],
  detail: (requestId) => [...requestKeys.details(), String(requestId)],
};

export const userKeys = {
  all: ["users"],
  lists: () => [...userKeys.all, "list"],
  list: (filters = {}) => [...userKeys.lists(), filters],
};
