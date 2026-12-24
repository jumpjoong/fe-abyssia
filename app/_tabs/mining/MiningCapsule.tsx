"use client";

import { memo, type CSSProperties, type ReactNode } from "react";
import s from "@/styles/tabs/mining-capsule.module.scss";

// 랜덤값을 렌더 중에 만들면 SSR 하이드레이션 불일치가 나므로 고정 배열 사용
const BUBBLES = [
  { left: 8, size: 4, dur: 1.6, delay: -0.3 },
  { left: 21, size: 6, dur: 1.3, delay: -1.1 },
  { left: 34, size: 3, dur: 1.9, delay: -0.7 },
  { left: 47, size: 5, dur: 1.4, delay: -1.6 },
  { left: 60, size: 4, dur: 1.7, delay: -0.2 },
  { left: 73, size: 6, dur: 1.2, delay: -0.9 },
  { left: 86, size: 3, dur: 1.8, delay: -1.4 },
];

// [left%, top%, size px]
const STARS: [number, number, number][] = [
  [22, 18, 16],
  [78, 12, 12],
  [88, 48, 18],
  [12, 55, 12],
  [50, 6, 10],
  [66, 82, 14],
  [30, 86, 10],
  [95, 25, 9],
];

type Props = {
  /** 게이지 100% 도달 여부 — progress 숫자 대신 boolean만 넘겨서 리렌더 최소화 */
  done: boolean;
  src?: string;
  onClick?: () => void;
  /** 외부 배치용(top/left 등) */
  style?: CSSProperties;
  /** 외부 배치용 클래스 — 위치(absolute 등)는 부모 쪽에서 지정 */
  className?: string;
  ariaLabel?: string;
  /** 캡슐 하단 등에 붙일 요소(게이지 등) */
  children?: ReactNode;
};

// 너비는 부모 너비(100%)를 따라가므로 부모에서 크기를 조절한다
function MiningCapsule({
  done,
  src = "/box.png",
  onClick,
  style,
  className,
  ariaLabel,
  children,
}: Props) {
  return (
    <button
      type="button"
      className={`${s.capsule} ${done ? s.done : s.working} ${className ?? ""}`}
      style={style}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {/* 호버/프레스 transform은 .body가 받고, img는 shake 애니메이션을 유지 */}
      <span className={s.body}>
        <img src={src} alt="" className={s.img} draggable={false} />
        <span className={s.glow} />

        {/* 작동 중: 스캔 빛 + 기포 */}
        <span className={s.fx}>
          {!done &&
            BUBBLES.map((b, i) => (
              <i
                key={i}
                className={s.bubble}
                style={
                  {
                    left: `${b.left}%`,
                    width: b.size,
                    height: b.size,
                    "--d": `${b.dur}s`,
                    "--dl": `${b.delay}s`,
                  } as CSSProperties
                }
              />
            ))}
        </span>

        {/* 100%: 반사광 + 플래시 + 별 */}
        <span className={s.shine} />
        {done && <span className={s.burst} />}
        {done &&
          STARS.map(([x, y, size], i) => (
            <span
              key={i}
              className={s.star}
              style={
                {
                  left: `${x}%`,
                  top: `${y}%`,
                  "--s": `${size}px`,
                  "--dl": `${-i * 0.17}s`,
                } as CSSProperties
              }
            />
          ))}
      </span>
      {children}
    </button>
  );
}

export default memo(MiningCapsule);
