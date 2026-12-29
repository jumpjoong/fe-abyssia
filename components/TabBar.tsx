"use client";

import type { ComponentType, SVGProps } from "react";
import {
  CubeIcon,
  // PickaxeIcon, // 숨김(2026-12-30): 채굴 탭 복원 시 주석 해제
  SwapIcon,
  // TrophyIcon, // 숨김(2026-11-25): 랭킹 탭 복원 시 주석 해제
} from "@/components/icons";
import { useT } from "@/i18n/useT";
import type { DictKey } from "@/i18n/dict";

export type TabId = "HOME" | "RESOURCES" | "RANKING" | "SHOP";

const TABS: {
  id: TabId;
  labelKey: DictKey;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  // 숨김(2026-12-30): 채굴 탭 — 웹 작업 재개 시 주석 해제 (상단 PickaxeIcon import 도 함께 복원)
  // { id: "HOME", labelKey: "tab.mining", Icon: PickaxeIcon },
  { id: "RESOURCES", labelKey: "tab.resources", Icon: CubeIcon },
  // 숨김(2026-11-25): 랭킹 탭 — 웹 작업 재개 시 주석 해제 (상단 TrophyIcon import 도 함께 복원)
  // { id: "RANKING", labelKey: "tab.ranking", Icon: TrophyIcon },
  // 앱의 마지막 탭(무료 충전소) 자리 — 웹은 교환소
  { id: "SHOP", labelKey: "tab.exchange", Icon: SwapIcon },
];

export default function TabBar({
  current,
  onChange,
}: {
  current: TabId;
  onChange: (tab: TabId) => void;
}) {
  const { t } = useT();

  return (
    <nav className="tab-bar" role="tablist">
      {TABS.map(({ id, labelKey, Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={current === id}
          aria-current={current === id ? "page" : undefined}
          className={`tab-item ${current === id ? "active" : ""}`}
          onClick={() => onChange(id)}
        >
          <Icon className="tab-icon" />
          <span className="tab-label">{t(labelKey)}</span>
        </button>
      ))}
    </nav>
  );
}
