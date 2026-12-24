"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import "@/styles/tabs/mining.scss";
import { useGameStore } from "@/store/useGameStore";
import TreasureBox from "@/app/_tabs/mining/TreasureBox";
import { TREASURE_DATA } from "@/config/mining";
import { findResourceByType } from "@/config/resources";
import { useT } from "@/i18n/useT";
import { apiPost } from "@/utils/api";
import { isBoxReady, resyncState } from "@/utils/syncState";

type ClaimedItem = { type: string; amount: number };

export default function MiningScreen() {
  const { t, lang } = useT();
  const { isConnected, address } = useAppKitAccount();

  const startTimes = useGameStore(s => s.startTimes);
  const serverTimeOffset = useGameStore(s => s.serverTimeOffset);
  const updateStartTime = useGameStore(s => s.updateStartTime);
  const setResources = useGameStore(s => s.setResources);

  const [claimModal, setClaimModal] = useState<ClaimedItem[] | null>(null);
  const claimingRef = useRef<Set<number>>(new Set());
  const [busy, setBusy] = useState<boolean[]>(() =>
    Array(TREASURE_DATA.length).fill(false),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2800);
  };
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    [],
  );
  const setBoxBusy = (idx: number, v: boolean) =>
    setBusy(prev => prev.map((b, i) => (i === idx ? v : b)));

  // 현재 활성 지갑 (요청 진행 중 계정이 바뀌었는지 판단용)
  const addressRef = useRef(address);
  useEffect(() => {
    addressRef.current = address;
  }, [address]);
  const isStaleFor = (wallet: string) =>
    addressRef.current?.toLowerCase() !== wallet.toLowerCase();

  // 탭 진입(포커스) 시 서버 상태 재동기화 (10초 스로틀)
  useEffect(() => {
    if (!address) return;
    resyncState(address, {
      isStale: () => addressRef.current?.toLowerCase() !== address.toLowerCase(),
    });
  }, [address]);

  // 브라우저 탭이 다시 보이면(앱의 포그라운드 복귀) 타이머 재계산
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible")
        useGameStore.getState().bumpResume();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // 폭죽 (앱 Confetti 가 포팅해 온 원본 canvas-confetti 설정)
  const triggerJackpotEffect = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const confetti = (await import("canvas-confetti")).default;
    const myConfetti = confetti.create(canvas, {
      resize: true,
      useWorker: false,
    });
    const duration = 2.5 * 1000;
    const animationEnd = Date.now() + duration;
    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        myConfetti.reset();
        return;
      }
      myConfetti({
        startVelocity: 45,
        spread: 360,
        ticks: 100,
        gravity: 1.2,
        zIndex: 1000,
        shapes: ["circle"],
        scalar: 1.2,
        particleCount: 50 * (timeLeft / duration),
        origin: { x: Math.random() * 0.4 + 0.3, y: Math.random() * 0.2 + 0.4 },
        colors: ["#FFE400", "#FFBD00", "#00d2ff", "#ffffff", "#FDFFB8"],
      });
    }, 250);
  };

  const handleReward = async (idx: number) => {
    if (!isConnected || !address) return alert(t("alert.login"));
    if (claimingRef.current.has(idx)) return;

    const sTime = startTimes[idx];
    if (sTime) {
      const passed = (Date.now() + serverTimeOffset - sTime) / 1000;
      if ((passed / TREASURE_DATA[idx].duration) * 100 < 100)
        return alert(t("alert.mining"));
    }

    const wallet = address;
    claimingRef.current.add(idx);
    setBoxBusy(idx, true);
    try {
      const res = await apiPost("/api/game/claim", {
        wallet,
        boxIndex: idx,
      });
      const data = await res.json();
      if (isStaleFor(wallet)) return; // 요청 중 계정이 바뀜 -> 응답 폐기
      if (!res.ok) {
        // 서버 상태와 어긋났을 수 있음(다른 기기에서 수령) -> 즉시 재동기화
        await resyncState(wallet, {
          force: true,
          isStale: () => isStaleFor(wallet),
        });
        if (isStaleFor(wallet)) return;
        if (!isBoxReady(idx)) return showNotice(t("alert.claimedElsewhere"));
        return alert(data.message || t("alert.claimFail"));
      }

      setResources(data.resources);
      updateStartTime(idx, data.nextStartTime);

      setClaimModal([{ type: data.reward.type, amount: data.reward.amount }]);
      triggerJackpotEffect();
    } catch {
      alert(t("alert.server"));
    } finally {
      claimingRef.current.delete(idx);
      setBoxBusy(idx, false);
    }
  };

  // 최신 handleReward 를 ref 로 들고 있다가 안정적인 콜백으로 전달 (TreasureBox memo 유지)
  const handleRewardRef = useRef(handleReward);
  useEffect(() => {
    handleRewardRef.current = handleReward;
  });
  const onClaim = useCallback((i: number) => handleRewardRef.current(i), []);

  return (
    <div className="mining-screen">
      <canvas ref={canvasRef} className="confetti-canvas" />

      <div className="mining-title">
        <h1 className="screen-title">{t("mining.title")}</h1>
        <p className="screen-subtitle">{t("mining.subtitle")}</p>
      </div>

      {/* 돔/고래 배경 아트가 보이도록 비워 두는 영역 */}
      <div className="mining-spacer" />

      {notice && <div className="mining-notice">{notice}</div>}

      <section className="mining-panel">
        {TREASURE_DATA.map((item, index) => (
          <TreasureBox
            key={item.id}
            index={index}
            name={item.name}
            startTime={startTimes[index]}
            duration={item.duration}
            busy={busy[index]}
            onClaim={onClaim}
          />
        ))}
      </section>

      {claimModal && (
        <div className="claim-modal-overlay">
          <div className="claim-modal">
            <h2>{t("modal.congrats")}</h2>
            <ul className="claim-list">
              {claimModal.map((item, i) => {
                const cfg = findResourceByType(item.type);
                return (
                  <li key={`${item.type}-${i}`} className="claim-item">
                    <span>+{item.amount}g</span>
                    {cfg && <img src={cfg.icon} width={22} height={22} alt="" />}
                    <span>{cfg ? cfg.name[lang] : item.type}</span>
                  </li>
                );
              })}
            </ul>
            <button onClick={() => setClaimModal(null)}>{t("common.ok")}</button>
          </div>
        </div>
      )}

      {/* 미연결 게이트: 채굴 콘텐츠 영역만 덮는다 (탭바/헤더는 항상 사용 가능) */}
      {!isConnected && (
        <div className="connect-gate">
          <h2>{t("connect.title")}</h2>
          <p>{t("connect.desc")}</p>
        </div>
      )}
    </div>
  );
}
