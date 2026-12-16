"use client";

import { useEffect, useState } from "react";

const PLAY_URL = "https://play.google.com/store/apps/details?id=com.abyssia";
const SESSION_KEY = "abyssia_app_popup_closed";
const LATER_KEY = "abyssia_app_popup_later_at";
const LATER_MS = 24 * 60 * 60 * 1000;

function shouldShow() {
  if (new URLSearchParams(window.location.search).get("popup") === "1") return true;
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return false;
    const later = Number(localStorage.getItem(LATER_KEY));
    if (later && Date.now() - later < LATER_MS) return false;
  } catch {
    /* 저장소 접근 불가 시 그냥 표시 */
  }
  return true;
}

// 이미지(1199x1312) 대비 % 좌표
const AREAS = {
  download: { left: "18.5%", top: "83.5%", width: "63%", height: "11%" },
} as const;

export default function AppLaunchPopup({ enabled = true }: { enabled?: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  // enabled는 클라이언트에서 메인 진입 시에만 true가 되므로 window 접근 안전
  const open = enabled && !dismissed && shouldShow();

  // 이미지를 미리 받아 두어 표시 즉시 그려지게 함
  useEffect(() => {
    const img = new Image();
    img.src = "/app-launch-popup-v2.jpg";
  }, []);

  const close = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}
    setDismissed(true);
  };

  const later = () => {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now()));
    } catch {}
    setDismissed(true);
  };

  const download = () => {
    window.open(PLAY_URL, "_blank", "noopener,noreferrer");
    close();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const area = (a: (typeof AREAS)[keyof typeof AREAS]): React.CSSProperties => ({
    position: "absolute",
    ...a,
    background: "transparent",
    border: 0,
    padding: 0,
    cursor: "pointer",
  });

  return (
    <div
      onClick={close}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483000,
        background: "rgba(0,0,0,0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ABYSSIA 앱 구글 플레이스토어 런칭"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "min(92vw, 480px, calc(80vh * 1199 / 1312))",
        }}
      >
        <div style={{ position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/app-launch-popup-v2.jpg"
          alt="ABYSSIA 앱 구글 플레이스토어 런칭"
          draggable={false}
          style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
        />
        <button
          type="button"
          aria-label="닫기"
          onClick={close}
          style={{
            position: "absolute", top: 8, right: 8, width: 36, height: 36,
            borderRadius: "50%", border: "1px solid rgba(255,215,120,0.8)",
            background: "rgba(0,0,0,0.55)", color: "#fff", fontSize: 20,
            lineHeight: "34px", cursor: "pointer", padding: 0,
          }}
        >
          ✕
        </button>
        <button
          type="button"
          aria-label="Google Play에서 ABYSSIA 다운로드"
          onClick={download}
          style={area(AREAS.download)}
        />
        </div>
        <button
          type="button"
          onClick={later}
          style={{
            display: "block", margin: "12px auto 0", background: "transparent",
            border: 0, color: "rgba(255,255,255,0.85)", fontSize: 15,
            textDecoration: "underline", cursor: "pointer",
          }}
        >
          나중에 보기
        </button>
      </div>
    </div>
  );
}
