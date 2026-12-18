import { Fraunces, Manrope, Noto_Sans_Devanagari } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "../globals.sass";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import StoreProvider from "@/redux/StoreProvider";
import QueryProvider from "@/providers/QueryProvider";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  preload: false,
});

export const metadata = {
  title: "LawDesk",
  description: "Sign in to your LawDesk account.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      dir="ltr"
      data-bs-theme="light"
      className={`${manrope.variable} ${fraunces.variable} ${notoDevanagari.variable}`}
    >
      <body>
        <NextIntlClientProvider messages={messages}>
          <QueryProvider>
            <StoreProvider>{children}</StoreProvider>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
