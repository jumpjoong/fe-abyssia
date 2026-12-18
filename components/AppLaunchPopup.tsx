"use client";

import { useEffect, useState } from "react";

const PLAY_URL = "https://play.google.com/store/apps/details?id=com.abyssia";
// 이미지(792x1188) 대비 % 좌표
const AREAS = {
  close: { left: "88.4%", top: "0.3%", width: "10.1%", height: "6.7%" },
  download: { left: "11.6%", top: "78.9%", width: "76.8%", height: "10.7%" },
  later: { left: "40.4%", top: "91.3%", width: "19.2%", height: "4.2%" },
} as const;

export default function AppLaunchPopup({ enabled = true }: { enabled?: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  // enabled는 클라이언트에서 메인 진입 시에만 true가 되므로 window 접근 안전
  // 메인 진입 때마다 항상 표시 (닫아도 다음 진입 시 다시 뜸)
  const open = enabled && !dismissed;

  // 이미지를 미리 받아 두어 표시 즉시 그려지게 함
  useEffect(() => {
    const img = new Image();
    img.src = "/app-launch-popup.webp";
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
        aria-label="ABYSSIA 앱 구글 플레이스토어 런칭"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          aspectRatio: "792 / 1188",
          width: "min(90vw, 420px, calc(90vh * 792 / 1188))",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/app-launch-popup.webp"
          alt="ABYSSIA 앱 구글 플레이스토어 런칭"
          draggable={false}
          style={{ display: "block", width: "100%", height: "100%" }}
        />
        <button type="button" aria-label="닫기" onClick={close} style={area(AREAS.close)} />
        <button
          type="button"
          aria-label="Google Play에서 ABYSSIA 다운로드"
          onClick={download}
          style={area(AREAS.download)}
        />
        {/* 이미지의 "나중에 보기": 숨김 기간 없이 팝업만 닫음 */}
        <button type="button" aria-label="나중에 보기" onClick={close} style={area(AREAS.later)} />
      </div>
    </div>
  );
}
