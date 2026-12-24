"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import "@/styles/tabs/mining.scss";
import { useGameStore } from "@/store/useGameStore";
import TreasureBox from "@/app/_tabs/mining/TreasureBox";
import { PickaxeIcon } from "@/components/icons";
import { useAnyMiningDone } from "@/app/_tabs/mining/useAnyMiningDone";
import { TREASURE_DATA } from "@/config/mining";
import { findResourceByType } from "@/config/resources";
import { useT } from "@/i18n/useT";
import { apiPost } from "@/utils/api";

// useAnyMiningDone 의 effect 의존성이 흔들리지 않도록 모듈 상수로 둔다
const DURATIONS = TREASURE_DATA.map(item => item.duration);

type ClaimedItem = { type: string; amount: number };

export default function MiningScreen() {
  const { t, lang } = useT();
  const { isConnected, address } = useAppKitAccount();

  const {
    startTimes,
    setStartTimes,
    updateStartTime,
    setResources,
    setServerTimeOffset,
    serverTimeOffset,
  } = useGameStore();

  const [claimModal, setClaimModal] = useState<{
    isOpen: boolean;
    items: ClaimedItem[];
  }>({ isOpen: false, items: [] });
  const [claimingAll, setClaimingAll] = useState(false);
  const claimingAllRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const anyDone = useAnyMiningDone(DURATIONS);

  // 폭죽 이벤트
  const triggerJackpotEffect = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // canvas-confetti 는 폭죽이 필요한 시점에 처음 로드한다 (초기 번들/컴파일 제외)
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
    if (!isConnected) return alert(t("alert.login"));

    const sTime = startTimes[idx];
    if (sTime) {
      const serverNow = Date.now() + serverTimeOffset;
      const passed = (serverNow - sTime) / 1000;
      const prog = (passed / TREASURE_DATA[idx].duration) * 100;
      if (prog < 100) return alert(t("alert.mining"));
    }

    try {
      const res = await apiPost("/api/game/claim", {
        wallet: address,
        boxIndex: idx,
      });

      const data = await res.json();
      if (!res.ok) return alert(data.message || t("alert.claimFail"));

      setClaimModal({
        isOpen: true,
        items: [{ type: data.reward.type, amount: data.reward.amount }],
      });
      triggerJackpotEffect();
      setResources(data.resources);
      updateStartTime(idx, data.nextStartTime);
    } catch {
      alert(t("alert.server"));
    }
  };

  // 완료된 모든 박스를 한 번에 수령
  const handleClaimAll = async () => {
    if (!isConnected) return alert(t("alert.login"));
    if (claimingAllRef.current) return; // 중복 요청 방지

    claimingAllRef.current = true;
    setClaimingAll(true);
    try {
      // 박스 인덱스는 보내지 않는다 — 서버가 100% 완료된 박스만 골라 수령한다
      const res = await apiPost("/api/game/claim-all", {
        wallet: address,
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 409) return alert(t("alert.nothingToClaim"));
      if (!res.ok || !data.success)
        return alert(data.message || t("alert.claimFail"));

      setResources(data.resources);
      setStartTimes(data.startTimes);
      setServerTimeOffset(data.serverNow - Date.now());
      setClaimModal({
        isOpen: true,
        items: (data.claimed as ClaimedItem[]).map(c => ({
          type: c.type,
          amount: c.amount,
        })),
      });
      triggerJackpotEffect();
    } catch {
      alert(t("alert.server"));
    } finally {
      claimingAllRef.current = false;
      setClaimingAll(false);
    }
  };

  // 최신 handleReward를 ref로 들고 있다가 안정적인 콜백으로 전달 (TreasureBox memo 유지)
  const handleRewardRef = useRef(handleReward);
  useEffect(() => {
    handleRewardRef.current = handleReward;
  });
  const onClaim = useCallback((i: number) => handleRewardRef.current(i), []);

  const claimAllDisabled = !isConnected || !anyDone || claimingAll;

  return (
    <div className="mining-screen">
      <canvas ref={canvasRef} className="confetti-canvas" />

      <h1 className="screen-title">{t("mining.title")}</h1>
      <p className="screen-subtitle">{t("mining.subtitle")}</p>

      {/* 돔/고래 배경 아트가 보이도록 비워 두는 영역 */}
      <div className="mining-spacer" />

      <section className="mining-panel">
        {TREASURE_DATA.map((item, index) => (
          <TreasureBox
            key={item.id}
            index={index}
            name={item.name}
            startTime={startTimes[index]}
            duration={item.duration}
            onClaim={onClaim}
          />
        ))}
      </section>

      <div className="claim-all-wrap">
        <button
          type="button"
          className="claim-all-btn"
          disabled={claimAllDisabled}
          onClick={handleClaimAll}
        >
          <PickaxeIcon className="claim-all-icon" />
          <span>{t("mining.claimAll")}</span>
        </button>
      </div>
      <p className="claim-all-hint">{t("mining.claimAllHint")}</p>

      {/* 광고 영역: 여기에 광고가 들어갈 예정 (현재는 높이만 확보한 빈 슬롯) */}
      <div className="ad-slot" id="ad-slot-main" />

      {claimModal.isOpen && (
        <div className="claim-modal-overlay">
          <div className="claim-modal">
            <h2>{t("modal.congrats")}</h2>
            <ul className="claim-list">
              {claimModal.items.map((item, i) => {
                const cfg = findResourceByType(item.type);
                return (
                  <li key={`${item.type}-${i}`} className="claim-item">
                    <span>+{item.amount}g</span>
                    {cfg && <img src={cfg.icon} width={20} height={20} alt="" />}
                    <span>{cfg ? cfg.name[lang] : item.type}</span>
                  </li>
                );
              })}
            </ul>
            <button
              onClick={() => setClaimModal({ ...claimModal, isOpen: false })}
            >
              {t("common.ok")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
