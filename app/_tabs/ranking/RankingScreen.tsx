"use client";

import { TrophyIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import "@/styles/tabs/resources.scss";

// 랭킹 탭 — 아직 준비 중 (목업 데이터 없음)
export default function RankingScreen() {
  const { t } = useT();

  return (
    <div className="screen-pad">
      <h1 className="screen-title with-icon">
        <TrophyIcon className="title-icon" />
        {t("rank.title")}
      </h1>

      <div className="soon-panel">
        <p className="soon-title">{t("rank.soon")}</p>
        <p className="soon-desc">{t("rank.soonDesc")}</p>
      </div>
    </div>
  );
}
