"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLangStore, type Lang } from "@/store/useLangStore";
import { PRIVACY_URL, TERMS_URL } from "@/config/legal";
import "@/styles/legal.scss";

/** 법적 고지 페이지용 언어 훅: ?lang= > 저장된 설정 > 한국어(기본) */
export function useLegalLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>("ko");
  const setStoreLang = useLangStore((s) => s.setLang);

  useEffect(() => {
    let next: Lang = "ko";
    try {
      const q = new URLSearchParams(window.location.search).get("lang");
      const saved = localStorage.getItem("abyssia_lang");
      if (q === "ko" || q === "en") next = q;
      else if (saved === "ko" || saved === "en") next = saved;
    } catch {}
    // SSR 하이드레이션 일치를 위해 마운트 후에만 적용
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLangState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const change = (l: Lang) => {
    setLangState(l);
    setStoreLang(l);
  };
  return [lang, change];
}

export function LegalShell({
  lang,
  onLang,
  children,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="legal">
      <header className="legal-header">
        <Link href="/" className="legal-brand">
          <img src="/abs-logo.svg" alt="" width={26} height={26} />
          <span>ABYSSIA</span>
        </Link>
        <div className="legal-lang" role="group" aria-label="Language">
          {(["ko", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              className={lang === l ? "on" : ""}
              aria-pressed={lang === l}
              onClick={() => onLang(l)}
            >
              {l === "ko" ? "한국어" : "English"}
            </button>
          ))}
        </div>
      </header>
      <main className="legal-main">{children}</main>
      <footer className="legal-footer">
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
          {lang === "ko" ? "개인정보처리방침" : "Privacy Policy"}
        </a>
        <span aria-hidden="true">·</span>
        <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">
          {lang === "ko" ? "이용약관" : "Terms and Conditions"}
        </a>
        <span aria-hidden="true">·</span>
        <Link href="/">{lang === "ko" ? "게임으로 돌아가기" : "Back to game"}</Link>
      </footer>
    </div>
  );
}
