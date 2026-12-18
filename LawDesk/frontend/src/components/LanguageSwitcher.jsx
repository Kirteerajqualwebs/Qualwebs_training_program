"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

const locales = [
  { code: "en", label: "EN", name: "English" },
  { code: "hi", label: "हिंदी", name: "हिन्दी" },
];

export default function LanguageSwitcher({ className = "" }) {
  const locale = useLocale();
  const t = useTranslations("Profile");
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(nextLocale) {
    if (nextLocale === locale) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.replace(`${pathname}${search}`, { locale: nextLocale });
  }

  return (
    <div
      className={`btn-group btn-group-sm ${className}`.trim()}
      role="group"
      aria-label={t("languageLabel")}
    >
      {locales.map((item) => {
        const isActive = locale === item.code;
        return (
          <button
            key={item.code}
            type="button"
            className={`btn ${
              isActive ? "btn-primary" : "btn-outline-secondary"
            }`}
            aria-pressed={isActive}
            aria-label={item.name}
            lang={item.code}
            onClick={() => handleChange(item.code)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
