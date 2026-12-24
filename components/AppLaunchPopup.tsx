"use client";

import { useEffect, useState } from "react";

const PLAY_URL = "https://play.google.com/store/apps/details?id=com.abyssia";
const POPUP_IMG = "/app-launch-popup-1224.jpg";
// 이미지(1216x1293) 대비 % 좌표
const AREAS = {
  download: { left: "37.5%", top: "66.5%", width: "57.5%", height: "10.3%" },
} as const;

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
        aria-label="ABYSSIA 앱 정식 런칭 및 서비스 변경 안내"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "min(92vw, 480px, calc(82vh * 1216 / 1293))",
        }}
      >
        <div style={{ position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={POPUP_IMG}
            alt="ABYSSIA 앱 정식 런칭 및 서비스 변경 안내"
            draggable={false}
            style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
          />
          <button
            type="button"
            aria-label="Google Play에서 ABYSSIA 다운로드"
            onClick={download}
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
        {/* 숨김 기간 없이 팝업만 닫음 */}
        <button
          type="button"
          onClick={close}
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
