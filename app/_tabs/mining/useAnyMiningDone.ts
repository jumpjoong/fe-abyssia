"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/useGameStore";

/**
 * 박스 중 하나라도 채굴이 끝났는지 여부만 반환 (일괄 수령 버튼 활성화용).
 * 박스별 종료 시각에 맞춘 setTimeout 만 사용하고, 값이 바뀌면 키로 자동 무효화된다.
 */
export function useAnyMiningDone(durations: readonly number[]) {
  const startTimes = useGameStore(state => state.startTimes);
  const serverTimeOffset = useGameStore(state => state.serverTimeOffset);
  // 박스 index -> 타이머가 만료된 키
  const [finished, setFinished] = useState<Record<number, string>>({});

  const keyOf = (i: number) =>
    `${startTimes[i]}:${durations[i]}:${serverTimeOffset}`;

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    durations.forEach((duration, i) => {
      const startTime = startTimes[i];
      if (!startTime) return;
      const key = `${startTime}:${duration}:${serverTimeOffset}`;
      const remain =
        startTime + duration * 1000 - (Date.now() + serverTimeOffset);
      timers.push(
        setTimeout(
          () => setFinished(prev => ({ ...prev, [i]: key })),
          Math.max(0, remain),
        ),
      );
    });
    return () => timers.forEach(clearTimeout);
  }, [startTimes, serverTimeOffset, durations]);

  return durations.some((_, i) => !!startTimes[i] && finished[i] === keyOf(i));
}
