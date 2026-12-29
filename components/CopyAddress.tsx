"use client";

import { useEffect, useRef, useState } from "react";

const mask = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;

/** clipboard API 실패(권한·비보안 컨텍스트 등) 시 textarea + execCommand 로 대신 복사 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 대비책으로 진행 */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

type Labels = { copy: string; copied: string; failed: string };

const DEFAULT_LABELS: Labels = {
  copy: "주소 복사",
  copied: "복사됨",
  failed: "복사에 실패했어요. 주소를 길게 눌러 직접 복사해 주세요",
};

/** 지갑 주소(줄여 표시)를 누르거나 복사 아이콘을 누르면 전체 주소를 복사 */
export default function CopyAddress({
  address,
  className,
  labels = DEFAULT_LABELS,
}: {
  address: string;
  className?: string;
  labels?: Labels;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onCopy = async () => {
    const ok = await copyText(address);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), ok ? 1800 : 4000);
  };

  return (
    <div className={className} style={{ display: "flex", flexDirection: "column", alignItems: "inherit" }}>
      <button
        type="button"
        onClick={onCopy}
        title={address}
        aria-label={`${labels.copy}: ${address}`}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "none", border: "none", padding: 0, margin: 0,
          color: "inherit", font: "inherit", cursor: "pointer",
        }}
      >
        <span>{mask(address)}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      </button>
      <span role="status" aria-live="polite" style={{ fontSize: 13, minHeight: 0, marginTop: state === "idle" ? 0 : 4, opacity: 0.85 }}>
        {state === "copied" ? labels.copied : state === "failed" ? labels.failed : ""}
      </span>
      {state === "failed" && (
        <span style={{ fontSize: 12, wordBreak: "break-all", userSelect: "all" }}>{address}</span>
      )}
    </div>
  );
}
