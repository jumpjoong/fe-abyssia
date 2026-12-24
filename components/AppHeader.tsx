"use client";

import { useAppKit, useAppKitAccount } from "@reown/appkit/react";
import { WalletIcon } from "@/components/icons";
import { useLangStore, type Lang } from "@/store/useLangStore";
import { useT } from "@/i18n/useT";

// 모든 탭에서 공유하는 상단 헤더 (로고 + 언어 선택 + 지갑 버튼)
export default function AppHeader() {
  const { open } = useAppKit();
  const { isConnected } = useAppKitAccount();
  const { t, lang } = useT();
  const setLang = useLangStore(s => s.setLang);

  return (
    <header className="app-header">
      <div className="brand">
        <img src="/abs-logo.svg" alt="" className="brand-logo" />
        <span className="brand-name">ABYSSIA</span>
      </div>

      <div className="header-actions">
        <select
          className="lang-select"
          value={lang}
          aria-label={t("header.language")}
          onChange={e => setLang(e.target.value as Lang)}
        >
          <option value="ko">한국어</option>
          <option value="en">English</option>
        </select>
        <button className="wallet-btn" onClick={() => open()}>
          <WalletIcon className="wallet-icon" />
          {isConnected ? t("header.myWallet") : t("header.connectWallet")}
        </button>
      </div>
    </header>
  );
}
