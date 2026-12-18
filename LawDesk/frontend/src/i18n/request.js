import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import enMessages from "../../messages/en.json";

function getFallbackMessage(namespace, key) {
  const path = namespace ? `${namespace}.${key}` : key;
  const segments = path.split(".");
  let current = enMessages;

  for (const segment of segments) {
    if (current && typeof current === "object" && segment in current) {
      current = current[segment];
    } else {
      return null;
    }
  }

  return typeof current === "string" ? current : null;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const messages =
    locale === routing.defaultLocale
      ? enMessages
      : (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
    onError(error) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[i18n] ${error.code}: ${error.message}`);
      }
    },
    getMessageFallback({ namespace, key }) {
      const path = namespace ? `${namespace}.${key}` : key;
      const englishFallback = getFallbackMessage(namespace, key);

      if (process.env.NODE_ENV === "development") {
        return englishFallback
          ? `[Missing ${locale}: ${path}] ${englishFallback}`
          : `[Missing ${locale}: ${path}]`;
      }

      return englishFallback ?? key;
    },
  };
});
