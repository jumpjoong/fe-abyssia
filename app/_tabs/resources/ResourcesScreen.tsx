"use client";

import { useState } from "react";
import { InfoIcon } from "@/components/icons";
import { RESOURCE_CONFIG, calcTotalAbs } from "@/config/resources";
import { useGameStore } from "@/store/useGameStore";
import { useT } from "@/i18n/useT";
import { fmtResource } from "@/utils/format";
import "@/styles/tabs/resources.scss";

// 자원 보유량 탭 — 연결 전에도 store 기본값(0)으로 표시된다
export default function ResourcesScreen() {
  const { t, lang } = useT();
  const resources = useGameStore(s => s.resources);
  const [showInfo, setShowInfo] = useState(false);

  const totalAbs = calcTotalAbs(resources);

  return (
    <div className="screen-pad">
      <h1 className="screen-title">{t("res.title")}</h1>
      <p className="screen-subtitle">{t("res.subtitle")}</p>

      <div className="total-card">
        <div className="total-label">
          {t("res.total")}
          <button
            type="button"
            className="info-btn"
            aria-label={t("res.infoLabel")}
            aria-expanded={showInfo}
            onClick={() => setShowInfo(v => !v)}
          >
            <InfoIcon />
          </button>
        </div>
        <div className="total-value">{totalAbs.toLocaleString()} ABS</div>
        {showInfo && (
          <div className="info-popover" role="note">
            {t("res.info")}
          </div>
        )}
      </div>

      <ul className="res-list">
        {RESOURCE_CONFIG.map(cfg => (
          <li key={cfg.key} className="res-row">
            <img src={cfg.icon} alt="" className="res-icon" />
            <span className="res-name">{cfg.name[lang]}</span>
            <span className="res-amount">
              {fmtResource(resources[cfg.key])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
