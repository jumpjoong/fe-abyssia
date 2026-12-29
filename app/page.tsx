"use client";

import { useState, useEffect, useRef } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { useBalance } from "wagmi";
import dynamic from "next/dynamic";
// 숨김(2026-12-30): 채굴 탭 — 웹 작업 재개 시 주석 해제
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
import { markSynced } from "@/utils/syncState";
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

  const { t, lang } = useT();
  const hydrateLang = useLangStore((s) => s.hydrateLang);

  const { isConnected, address, status, embeddedWalletInfo } =
    useAppKitAccount();
  // 소셜/이메일 로그인일 때만 값이 있다 (외부 지갑은 undefined → 보내지 않음)
  const email = embeddedWalletInfo?.user?.email || undefined;
  const emailRef = useRef(email);
  useEffect(() => {
    emailRef.current = email;
  }, [email]);
  // 이메일을 이미 보낸(또는 보내는 중인) 지갑 주소 (소문자)
  const emailSentRef = useRef<string | null>(null);
  // 로그인 성공한 지갑 주소 (소문자)
  const [loginDoneKey, setLoginDoneKey] = useState<string | null>(null);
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
  // "LOADING DATA..."에 갇힌다. 앱과 동일하게 3초가 지나면 일단 들어갈 수 있게 열어 둔다.
  // 나중에 연결이 끝나면 아래 effect가 정상적으로 로그인 데이터를 채운다.
  useEffect(() => {
    if (
      status !== "connecting" &&
      status !== "reconnecting" &&
      status !== undefined
    )
      return;
    const t = setTimeout(() => setIsDataLoaded(true), 3000);
    return () => clearTimeout(t);
  }, [status, setIsDataLoaded]);

  // 앱과 동일: 로그인 API 등이 멈춰도 10초가 지나면 진입시킨다
  useEffect(() => {
    const t = setTimeout(() => setIsDataLoaded(true), 10000);
    return () => clearTimeout(t);
  }, [setIsDataLoaded]);

  // 앱과 동일: 인트로는 최소 3초 보여 준다
  const [minShown, setMinShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinShown(true), 3000);
    return () => clearTimeout(t);
  }, []);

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
          const loginEmail = emailRef.current;
          if (loginEmail) emailSentRef.current = key;
          const res = await apiPost("/api/game/login", {
            wallet,
            fingerprintId,
            referralCode,
            ...(loginEmail ? { email: loginEmail } : {}),
          });
          const data = await res.json();
          if (!res.ok) throw new Error("login");
          if (isStale()) return;
          setLoginDoneKey(key);

          setServerTimeOffset(data.serverNow - Date.now());
          setStartTimes(data.startTimes);
          setResources(data.resources);
          markSynced();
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
      emailSentRef.current = null;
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

  // embeddedWalletInfo 가 로그인 뒤에 채워진 경우: 이메일만 한 번 더 보낸다.
  // 서버는 기존 유저면 active/email 만 갱신한다 (리퍼럴·가입 제한 등은 신규 가입 때만).
  // 응답은 화면 상태에 반영하지 않는다 (첫 로그인 결과 유지).
  useEffect(() => {
    if (status !== "connected" || !address || !email) return;
    const key = address.toLowerCase();
    if (loginDoneKey !== key) return; // 첫 로그인이 끝난 뒤에만
    if (emailSentRef.current === key) return; // 지갑당 한 번
    emailSentRef.current = key;
    (async () => {
      try {
        const fingerprintId = await fingerprintIdRef.current;
        await apiPost("/api/game/login", { wallet: address, fingerprintId, email });
      } catch {
        // 참고용 값이라 실패해도 무시
      }
    })();
  }, [status, address, email, loginDoneKey]);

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

  // 앱과 동일: 준비되고 최소 3초가 지나면 자동 진입 (0.5초 페이드아웃 후 인트로 제거)
  const isFading = isDataLoaded && minShown;
  useEffect(() => {
    if (!isFading) return;
    const t = setTimeout(() => setShowIntro(false), 500);
    return () => clearTimeout(t);
  }, [isFading]);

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
            ) : /* 숨김(2026-12-30): 채굴 탭 — 웹 작업 재개 시 주석 해제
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
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100dvh",
            zIndex: 9999,
            background: "#000",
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

          {/* 심사/법적 고지 링크 */}
          <div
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
