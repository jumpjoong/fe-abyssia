import { create } from "zustand";

export type Lang = "ko" | "en";

const STORAGE_KEY = "abyssia_lang";

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** 마운트 후 localStorage 값을 적용 (SSR 하이드레이션 불일치 방지) */
  hydrateLang: () => void;
}

// 첫 렌더는 항상 en — 저장된 값은 마운트 후 hydrateLang 으로 반영
export const useLangStore = create<LangState>(set => ({
  lang: "en",
  setLang: lang => {
    set({ lang });
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
  },
  hydrateLang: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "ko" || saved === "en") set({ lang: saved });
    } catch {}
  },
}));
