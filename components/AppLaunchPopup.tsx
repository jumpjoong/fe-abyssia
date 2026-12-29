"use client";

import { useEffect, useState } from "react";

const POPUP_IMG = "/app-launch-popup-1230b.jpg";
const PLAY_URL = "https://play.google.com/store/apps/details?id=com.abyssia";
// 이미지(1254x1254) 대비 % 좌표 — 원본에서 버튼 위치를 측정
const AREAS = {
  start: { left: "22.3%", top: "76.4%", width: "55.2%", height: "6.6%" },
  download: { left: "22.9%", top: "84.6%", width: "53.8%", height: "8.2%" },
} as const;
const area = (a: (typeof AREAS)[keyof typeof AREAS]): React.CSSProperties => ({
  position: "absolute",
  ...a,
  display: "block",
  background: "transparent",
  border: 0,
  padding: 0,
  borderRadius: 999,
  cursor: "pointer",
});

export default function AppLaunchPopup({ enabled = true }: { enabled?: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  // enabled는 클라이언트에서 메인 진입 시에만 true가 되므로 window 접근 안전
  // 메인 진입 때마다 항상 표시 (닫아도 다음 진입 시 다시 뜸)
  const open = enabled && !dismissed;

  // 이미지를 미리 받아 두어 표시 즉시 그려지게 함
  useEffect(() => {
    const img = new Image();
    img.src = POPUP_IMG;
  }, []);

  const close = () => setDismissed(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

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
        aria-label="ABYSSIA 구글 로그인 복구 완료 안내 및 Google Play 앱 다운로드"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "min(92vw, 480px, calc(82vh * 1254 / 1254))",
        }}
      >
        <div style={{ position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={POPUP_IMG}
            alt="ABYSSIA 구글 로그인 복구 완료 안내 및 Google Play 앱 다운로드"
            draggable={false}
            style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
          />
          <button
            type="button"
            aria-label="지금 바로 ABYSSIA 이용하기"
            onClick={close}
            style={area(AREAS.start)}
          />
          <a
            href={PLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Google Play에서 ABYSSIA 앱 다운로드하기"
            onClick={close}
            style={area(AREAS.download)}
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
        </div>
      </div>
    </div>
  );
}
