"use client";

import { useEffect } from "react";

// app.abyssia.net/download
// - 안드로이드: 앱이 있으면 앱 실행, 없으면 구글 플레이 스토어 ABYSSIA 페이지로 이동
// - 아이폰: iOS 앱 출시 전이라 웹 메인으로 이동
// - 그 외(PC 등): 구글 플레이 스토어 페이지로 이동
const PLAY_URL = "https://play.google.com/store/apps/details?id=com.abyssia";
const ANDROID_INTENT_URL =
  "intent://#Intent;scheme=abyssia;package=com.abyssia;S.browser_fallback_url=" +
  encodeURIComponent(PLAY_URL) +
  ";end";

function targetUrl() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return ANDROID_INTENT_URL;
  if (/iPhone|iPad|iPod/i.test(ua)) return "/";
  return PLAY_URL;
}

export default function DownloadPage() {
  useEffect(() => {
    window.location.replace(targetUrl());
  }, []);

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        background: "#000",
        color: "#cbd5e1",
        fontSize: 15,
      }}
    >
      <p>ABYSSIA 앱으로 이동 중...</p>
      {/* 브라우저가 자동 이동을 막았을 때 직접 누를 수 있게 */}
      <a
        href={PLAY_URL}
        onClick={(e) => {
          e.preventDefault();
          window.location.href = targetUrl();
        }}
        style={{ color: "#00FFC5", textDecoration: "underline" }}
      >
        이동이 안 되면 여기를 눌러 주세요
      </a>
    </main>
  );
}
