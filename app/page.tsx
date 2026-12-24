"use client";

import { useState, useEffect, useRef } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { useBalance } from "wagmi";
import dynamic from "next/dynamic";
// 숨김(2026-11-25): 채굴 탭 — 웹 작업 재개 시 주석 해제
// import MiningScreen from "@/app/_tabs/mining/MiningScreen";
import ExchangeScreen from "@/app/_tabs/exchange/ExchangeScreen";
import AppHeader from "@/components/AppHeader";
import AppLaunchPopup from "@/components/AppLaunchPopup";
import TabBar, { type TabId } from "@/components/TabBar";
import { TREASURE_DATA } from "@/config/mining";
import { EMPTY_RESOURCES } from "@/config/resources";
import { useGameStore } from "@/store/useGameStore";
import { useLangStore } from "@/store/useLangStore";
import { useT } from "@/i18n/useT";
import { apiPost } from "@/utils/api";
import Link from "next/link";
import "../styles/main.scss";

// 기본 탭(교환소) 외의 탭은 열 때 로드/컴파일한다 (셸이 클라이언트 전용이라 ssr:false)
const ResourcesScreen = dynamic(
  () => import("@/app/_tabs/resources/ResourcesScreen"),
  { ssr: false },
);
// 숨김(2026-11-25): 랭킹 탭 — 웹 작업 재개 시 주석 해제
// const RankingScreen = dynamic(
//   () => import("@/app/_tabs/ranking/RankingScreen"),
//   { ssr: false },
// );

// 배경 버블 애니메이션: lottie-react + bubbles.json 을 지연 로드, 로드 전에는 아무것도 렌더하지 않음
const BubbleAnimation = dynamic(() => import("@/components/BubbleAnimation"), {
  ssr: false,
});

export default function App() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [currentTab, setCurrentTab] = useState<TabId>("SHOP");
  const [showIntro, setShowIntro] = useState(true);
  const [isFading, setIsFading] = useState(false);

  const { t, lang } = useT();
  const hydrateLang = useLangStore((s) => s.hydrateLang);

  const { isConnected, address, status } = useAppKitAccount();
  //상점 컴포넌트에서 작성할 시 데이터를 바로 안 가져와서 맨 처음 컴포넌트에서 적용
  useBalance({
    address: address as `0x${string}`,
    token: "0xd33116b843C6Df745d923BF3C7351c2BC8CF1dB9",
    chainId: 56,
  });

  const {
    startTimes,
    setStartTimes,
    setResources,
    setServerTimeOffset,
    isLoading,
    setIsLoading,
  } = useGameStore();
  const isDataLoaded = useGameStore((state) => state.isDataLoaded);
  const setIsDataLoaded = useGameStore((state) => state.setIsDataLoaded);

  const startTimesRef = useRef(startTimes);
  const addressRef = useRef(address);
  // 마지막으로 로그인 처리한 지갑 주소(소문자). StrictMode 중복 실행 방지 + 계정 전환 감지용
  const loggedAddressRef = useRef<string | null>(null);
  const fingerprintIdRef = useRef<Promise<string | undefined> | null>(null);

  useEffect(() => {
    startTimesRef.current = startTimes;
  }, [startTimes]);

  useEffect(() => {
    addressRef.current = address;
  }, [address]);

  // 저장된 언어 설정은 마운트 후에 적용 (SSR 하이드레이션 불일치 방지)
  useEffect(() => {
    hydrateLang();
  }, [hydrateLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // 중복 가입 판별용 브라우저 fingerprint 선로딩 (실패해도 로그인은 막지 않음)
  useEffect(() => {
    fingerprintIdRef.current = FingerprintJS.load()
      .then((fp) => fp.get())
      .then((result) => result.visitorId)
      .catch(() => undefined);
  }, []);

  // 로그인 처리 및 데이터 로드 (어느 탭이 활성이든 앱 셸에서 한 번만 실행)
  // 지갑 재연결(구글 소셜 로그인 등)이 끝나지 않고 멈추면 인트로가 영원히
  // "LOADING DATA..."에 갇힌다. 8초가 지나면 일단 들어갈 수 있게 열어 둔다.
  // 나중에 연결이 끝나면 아래 effect가 정상적으로 로그인 데이터를 채운다.
  useEffect(() => {
    if (
      status !== "connecting" &&
      status !== "reconnecting" &&
      status !== undefined
    )
      return;
    const t = setTimeout(() => setIsDataLoaded(true), 8000);
    return () => clearTimeout(t);
  }, [status, setIsDataLoaded]);

  useEffect(() => {
    if (
      status === "connecting" ||
      status === "reconnecting" ||
      status === undefined
    )
      return;

    if (status === "connected" && address) {
      const wallet = address;
      const key = wallet.toLowerCase();
      // 같은 주소로 이미 로그인(진행 중 포함)했으면 생략.
      // 계정을 바꾸면 키가 달라 새 주소로 다시 로그인한다 (이전 지갑의 startTimes 재사용 금지)
      if (loggedAddressRef.current === key) return;
      loggedAddressRef.current = key;

      // 진행 중 지갑이 바뀌었으면 결과를 버린다 (새 실행이 처리함)
      const isStale = () => addressRef.current?.toLowerCase() !== key;

      setIsLoading(true);
      const referralCode = new URLSearchParams(window.location.search).get(
        "ref",
      );

      (async () => {
        try {
          const fingerprintId = await fingerprintIdRef.current;
          const res = await apiPost("/api/game/login", {
            wallet,
            fingerprintId,
            referralCode,
          });
          const data = await res.json();
          if (!res.ok) throw new Error("login");
          if (isStale()) return;

          setServerTimeOffset(data.serverNow - Date.now());
          setStartTimes(data.startTimes);
          setResources(data.resources);
          setIsLoading(false);
          setIsDataLoaded(true);
        } catch {
          if (isStale()) return;
          setIsLoading(false);
          setIsDataLoaded(true); // 인트로는 닫을 수 있게 한다
        }
      })();
    } else if (status === "disconnected") {
      loggedAddressRef.current = null;
      setStartTimes([]);
      setResources({ ...EMPTY_RESOURCES });
      setServerTimeOffset(0);
      setIsLoading(false);
      setIsDataLoaded(true);
    }
  }, [
    status,
    address,
    setStartTimes,
    setResources,
    setServerTimeOffset,
    setIsLoading,
    setIsDataLoaded,
  ]);

  // 브라우저 닫기/새로고침 시 sendBeacon
  useEffect(() => {
    if (!isConnected || !address) return;

    const handleBeforeUnload = () => {
      const now = Date.now();
      const progresses = TREASURE_DATA.map((item, index) => {
        const sTime = startTimesRef.current[index];
        if (!sTime) return 0;
        const passed = (now - sTime) / 1000;
        return Math.min((passed / item.duration) * 100, 100);
      });

      navigator.sendBeacon(
        `${API_URL}/api/game/stop`,
        new Blob(
          [
            JSON.stringify({
              wallet: address,
              lastProgresses: progresses,
            }),
          ],
          { type: "application/json" },
        ),
      );
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isConnected, address, API_URL]);

  // 유저가 인트로 화면을 클릭(터치)했을 때 실행되는 함수
  const handleEnterGame = () => {
    // 백엔드 데이터가 모바일 뒤편에 완벽히 로드되어 그리기까지 끝났을 때만 입장 허용
    if (!isDataLoaded) return;

    setIsFading(true);

    // 0.5초 페이드아웃 애니메이션 후 인트로 컴포넌트 완전 제거
    setTimeout(() => {
      localStorage.setItem("abyssia_visited", "true");
      setShowIntro(false);
    }, 500);
  };

  return (
    <div className="root">
      <AppLaunchPopup enabled={isDataLoaded && (isFading || !showIntro)} />
      {/* 1. 뒤편 게임 본체: 데이터가 오면 알아서 미리 완벽하게 화면을 그려두고 대기함 */}
      <div className="game-container">
        <div className="game-board">
          {/* 모든 탭이 공유하는 배경 */}
          <img src="/abyssia_bg.png" className="bg-image" alt="" />
          {/* 자원보유량 탭 전용 배경: 항상 마운트해 두고 opacity 만 즉시 전환 (앱과 동일) */}
          <img
            src="/resources_bg.jpg"
            className="bg-image"
            style={{ opacity: currentTab === "RESOURCES" ? 1 : 0 }}
            alt=""
            decoding="async"
            fetchPriority="high"
          />
          <BubbleAnimation />

          <AppHeader />

          <main className="screen-scroll">
            {isConnected && isLoading ? (
              <div className="loading-screen">{t("loading.sync")}</div>
            ) : /* 숨김(2026-11-25): 채굴 탭 — 웹 작업 재개 시 주석 해제
            currentTab === "HOME" ? (
              <MiningScreen />
            ) : */ currentTab === "RESOURCES" ? (
              <ResourcesScreen />
            ) : /* 숨김(2026-11-25): 랭킹 탭 — 웹 작업 재개 시 주석 해제
            currentTab === "RANKING" ? (
              <RankingScreen />
            ) : */ (
              <ExchangeScreen />
            )}
          </main>
        </div>
        <TabBar current={currentTab} onChange={setCurrentTab} />
      </div>

      {/* 클릭 입장 인트로 */}
      {showIntro && (
        <div
          onClick={handleEnterGame} // 👈 화면 아무 데나 누르면 입장 시도
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100dvh",
            zIndex: 9999,
            background: "#000",
            cursor: isDataLoaded ? "pointer" : "wait",
            opacity: isFading ? 0 : 1,
            transition: "opacity 0.5s ease-in-out",
            pointerEvents: isFading ? "none" : "auto",
          }}
        >
          {/*  인트로  */}
          <video
            src="/intro.mp4"
            autoPlay
            muted
            playsInline
            loop
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
            ref={(el) => {
              if (el) {
                el.muted = true; // ← React muted 버그 우회
                el.play().catch(() => {}); // ← 자동재생 실패 시 에러 무시
              }
            }}
          />

          {/* 💡 유저 유도용 "CLICK TO ENTER" 텍스트 배너 안내 레이어 */}
          <div
            style={{
              position: "absolute",
              bottom: "10%",
              left: "50%",
              transform: "translateX(-50%)",
              color: isDataLoaded ? "#00FFC5" : "#64748b", // 데이터 로드 완료 시 네온 컬러 활성화
              fontSize: "1.2rem",
              fontWeight: "bold",
              letterSpacing: "4px",
              textAlign: "center",
              textShadow: isDataLoaded
                ? "0 0 10px rgba(0,255,197,0.6)"
                : "none",
              animation: isDataLoaded ? "pulse 1.5s infinite" : "none",
            }}
          >
            {isDataLoaded ? "▶ CLICK TO ENTER ◀" : "LOADING DATA..."}
          </div>

          {/* 심사/법적 고지 링크 (인트로 클릭 입장과 분리) */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              bottom: "max(10px, env(safe-area-inset-bottom))",
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              gap: 14,
              fontSize: 11,
              color: "#64748b",
            }}
          >
            <a
              href="https://www.abyssia.net/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "inherit" }}
            >
              개인정보처리방침 / Privacy
            </a>
            <Link href="/account-delete" style={{ color: "inherit" }}>
              계정 삭제 / Delete account
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
