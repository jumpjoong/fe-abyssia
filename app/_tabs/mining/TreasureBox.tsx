"use client";

import { memo } from "react";
import Gauge from "@/app/_tabs/mining/Gauge";
import MiningCapsule from "@/app/_tabs/mining/MiningCapsule";
import { useMiningDone } from "@/app/_tabs/mining/useMiningDone";
import { useT } from "@/i18n/useT";

type Props = {
  index: number;
  name: string;
  startTime: number;
  duration: number;
  /** 수령 요청 진행 중 — 중복 탭 방지 */
  busy?: boolean;
  /** 참조가 안정적인 콜백을 넘겨야 memo가 유효하다 */
  onClaim: (index: number) => void;
};

// done 계산을 박스 단위로 격리해서 완료 시 해당 박스만 리렌더되게 한다
const TreasureBox = memo(function TreasureBox({
  index,
  name,
  startTime,
  duration,
  busy,
  onClaim,
}: Props) {
  const done = useMiningDone(startTime, duration);
  const { t } = useT();

  return (
    <div className="box-cell">
      <MiningCapsule
        done={done}
        className="capsule-slot"
        onClick={() => onClaim(index)}
        ariaLabel={t("mining.claimBox", { name })}
      />
      <Gauge startTime={startTime} duration={duration}>
        {/* 항상 노출하고, 완료(done) 전에는 disabled 로 비활성 처리한다 */}
        <button
          type="button"
          className="claim-pill"
          disabled={!done || busy}
          onClick={() => onClaim(index)}
        >
          {t("mining.claim")}
        </button>
      </Gauge>
    </div>
  );
});

export default TreasureBox;
