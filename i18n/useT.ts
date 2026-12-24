"use client";

import { useCallback } from "react";
import { useLangStore, type Lang } from "@/store/useLangStore";
import { dicts, type DictKey } from "./dict";

export type TFunction = (
  key: DictKey,
  vars?: Record<string, string | number>,
) => string;

/** 번역 함수와 현재 언어를 돌려주는 훅 */
export function useT(): { t: TFunction; lang: Lang } {
  const lang = useLangStore(s => s.lang);

  const t = useCallback<TFunction>(
    (key, vars) => {
      let text: string = dicts[lang][key] ?? dicts.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.split(`{${k}}`).join(String(v));
        }
      }
      return text;
    },
    [lang],
  );

  return { t, lang };
}
