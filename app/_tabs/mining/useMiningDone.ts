"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/useGameStore";

/**
 * 채굴 완료 여부만 반환하는 훅.
 * 250ms 인터벌 없이 종료 시각에 맞춘 setTimeout 한 번으로 false -> true 전환한다.
 * startTime 이 0/undefined 이면 항상 false.
 */
export function useMiningDone(startTime: number | undefined, duration: number) {
  const serverTimeOffset = useGameStore(state => state.serverTimeOffset);
  // 타이머가 만료된 (startTime, duration) 조합을 기억 — 값이 바뀌면 자동으로 무효화된다
  const [finishedKey, setFinishedKey] = useState("");
  const key = `${startTime}:${duration}:${serverTimeOffset}`;

  useEffect(() => {
    if (!startTime) return;
    const remain = startTime + duration * 1000 - (Date.now() + serverTimeOffset);
    const timer = setTimeout(() => setFinishedKey(key), Math.max(0, remain));
    return () => clearTimeout(timer);
  }, [startTime, duration, serverTimeOffset, key]);

  return !!startTime && finishedKey === key;
}
