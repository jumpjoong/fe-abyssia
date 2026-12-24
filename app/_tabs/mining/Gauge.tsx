"use client";

import { memo, useEffect, useState, type ReactNode } from "react";
import { useGameStore } from "@/store/useGameStore";

// 진행률 텍스트(+ 우측 슬롯) 한 줄과 그 아래 얇은 진행 바를 그린다
const Gauge = memo(function Gauge({
    startTime,
    duration,
    children,
  }: {
    startTime: number;
    duration: number;
    /** 퍼센트 텍스트 오른쪽에 붙일 요소 (수령 버튼 등) */
    children?: ReactNode;
  }) {
    const serverTimeOffset = useGameStore(state => state.serverTimeOffset);
    const resumeNonce = useGameStore(state => state.resumeNonce);
    const [now, setNow] = useState(() => Date.now() + serverTimeOffset);

    useEffect(() => {
      if (!startTime) {
        setNow(Date.now() + serverTimeOffset);
        return;
      }

      const update = () => {
        const current = Date.now() + serverTimeOffset;
        const passed = (current - startTime) / 1000;
        const prog = (passed / duration) * 100;

        if (prog >= 100) {
          setNow(startTime + duration * 1000);
          return false;
        }

        setNow(current);
        return true;
      };

      if (!update()) return;

      const timer = setInterval(() => {
        if (!update()) clearInterval(timer);
      }, 250);

      return () => clearInterval(timer);
    }, [startTime, duration, serverTimeOffset, resumeNonce]);

    const passed = startTime ? Math.max(0, (now - startTime) / 1000) : 0;
    const prog = startTime ? Math.min((passed / duration) * 100, 100) : 0;

    return (
      <>
        <div className="box-row">
          <span className="box-pct">{Math.floor(prog)}%</span>
          {children}
        </div>
        <div className="box-bar">
          <div className="box-bar-fill" style={{ width: `${prog}%` }} />
        </div>
      </>
    );
  },
);

export default Gauge;
