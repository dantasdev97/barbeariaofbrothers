"use client";

import { useState, useEffect } from "react";
import Script from "next/script";
import Link from "next/link";
import { useT } from "@/components/public/locale-provider";

const KEY = "cookie_consent";

export function CookieBanner() {
  const { t } = useT();
  const [consent, setConsent] = useState<"accepted" | "rejected" | null>(null);
  const [visible, setVisible] = useState(false);
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  useEffect(() => {
    const stored = localStorage.getItem(KEY) as "accepted" | "rejected" | null;
    if (stored) setConsent(stored);
    else setVisible(true);
  }, []);

  function accept() {
    localStorage.setItem(KEY, "accepted");
    setConsent("accepted");
    setVisible(false);
  }

  function reject() {
    localStorage.setItem(KEY, "rejected");
    setConsent("rejected");
    setVisible(false);
  }

  return (
    <>
      {/* GA4 — só carrega após consentimento explícito */}
      {consent === "accepted" && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">{`
            window.dataLayer=window.dataLayer||[];
            function gtag(){dataLayer.push(arguments)}
            gtag('js',new Date());
            gtag('config','${gaId}',{anonymize_ip:true});
          `}</Script>
        </>
      )}

      {/* Banner */}
      {visible && (
        <div
          role="dialog"
          aria-label={t.cookieBanner.dialogLabel}
          className="animate-panel-in fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-[28px] bg-ink p-5 shadow-[0_18px_50px_-18px_rgba(19,18,16,0.6)] sm:flex sm:items-center sm:gap-5 sm:p-6"
        >
          <p className="flex-1 text-[15px] leading-relaxed text-white/75">
            {t.cookieBanner.message}{" "}
            <Link
              href="/privacidade"
              className="font-medium text-white underline underline-offset-4"
            >
              {t.cookieBanner.policyLink}
            </Link>
            .
          </p>
          <div className="mt-4 flex shrink-0 gap-2 sm:mt-0">
            <button
              onClick={reject}
              className="btn btn-sm btn-outline-dark flex-1 sm:flex-none"
            >
              {t.cookieBanner.reject}
            </button>
            <button
              onClick={accept}
              className="btn btn-sm btn-brand flex-1 sm:flex-none"
            >
              {t.cookieBanner.accept}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
