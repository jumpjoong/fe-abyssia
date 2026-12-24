"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/useGameStore";

/**
 * 채굴 완료 여부. 렌더 시점의 시각으로 직접 계산(파생)하므로 재동기화로 serverTimeOffset/startTimes 가
 * 바뀌어도 완료 상태가 잠깐 false 로 깜빡이지 않는다. 종료 시각에 setTimeout 한 번으로 리렌더만 트리거.
 * startTime 이 0/undefined 이면 항상 false. 탭 복귀(resumeNonce) 시 재계산. (앱 useMiningDone 과 동일)
 */
export function useMiningDone(startTime: number | undefined, duration: number) {
  const serverTimeOffset = useGameStore(state => state.serverTimeOffset);
  const resumeNonce = useGameStore(state => state.resumeNonce);
  const [, force] = useState(0);
  const end = startTime ? startTime + duration * 1000 : 0;
  // 의도적으로 렌더 시점 시각을 읽는다 (타이머가 만료 시 리렌더를 트리거)
  // eslint-disable-next-line react-hooks/purity
  const done = !!startTime && Date.now() + serverTimeOffset >= end;

  useEffect(() => {
    if (!startTime) return;
    const remain = end - (Date.now() + serverTimeOffset);
    if (remain <= 0) return;
    const timer = setTimeout(() => force(n => n + 1), remain);
    return () => clearTimeout(timer);
  }, [startTime, end, serverTimeOffset, resumeNonce]);

  return done;
}
