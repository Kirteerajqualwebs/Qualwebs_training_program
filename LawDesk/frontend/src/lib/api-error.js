export function getApiErrorMessage(error, fallback, networkFallback) {
  const message = error?.response?.data?.message;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (error?.response) {
    return fallback;
  }

  if (error?.request) {
    return (
      networkFallback ||
      "Could not connect to the server. Check your connection and try again."
    );
  }

  return fallback;
}
