// 보관용(2026-11-25): 이전 교환소 UI(다중 선택 카드 방식).
// 새 단일 자원 교환 UI로 교체되면서 참고/재사용을 위해 남겨둔 파일이며, 어디에서도 import 하지 않는다.
// 복원 방법은 docs/HIDDEN_FEATURES.md 참고. 스타일: styles/tabs/legacy/exchange-multi.scss
// 주의: 이 스타일은 전역 클래스(.shop-container 등)를 사용하므로 새 exchange.scss 와 동시에 로드하면 충돌할 수 있다.
"use client";

import { useState } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import { useGameStore } from "@/store/useGameStore";
import { useBalance } from "wagmi";
import { RESOURCE_CONFIG, type ResourceKey, type Resources } from "@/config/resources";
import { useT } from "@/i18n/useT";
import { apiPost } from "@/utils/api";
import "@/styles/tabs/legacy/exchange-multi.scss";

const MIN_EXCHANGE_TOKENS = 10000;

const fmt = (n: number) => n.toLocaleString();

// 교환 결과 메시지는 언어 전환에 대응하도록 종류만 저장하고 렌더 시 번역한다
type ExchangeResult =
  | { kind: "ok"; tokens: number }
  | { kind: "fail"; message?: string }
  | { kind: "server" };

//어차피 abs 컨트랙트는 공유되서 환경변수로 설정x
const ABS_TOKEN_ADDRESS = "0xd33116b843C6Df745d923BF3C7351c2BC8CF1dB9" as const;

export default function ExchangeScreenMulti() {
  const { t, lang } = useT();
  const { isConnected, address } = useAppKitAccount();
  const { resources, setResources } = useGameStore();

  //abs 토큰 정보
  const { data: absBalance, refetch } = useBalance({
    address: address as `0x${string}`,
    token: ABS_TOKEN_ADDRESS,
  });

  //각 자원 선택 여부
  const [selected, setSelected] = useState<Record<ResourceKey, boolean>>({
    rees: false,
    au: false,
    co: false,
    ni: false,
    mn: false,
    cu: false,
  });

  //슬라이더
  const [amounts, setAmounts] = useState<Resources>({
    rees: 0,
    au: 0,
    co: 0,
    ni: 0,
    mn: 0,
    cu: 0,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ExchangeResult | null>(null);
  const [toast, setToast] = useState<{
    visible: boolean;
    hiding: boolean;
    amount: number;
  }>({ visible: false, hiding: false, amount: 0 });

  const toggleCard = (key: ResourceKey) => {
    setSelected(prev => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next[key]) setAmounts(a => ({ ...a, [key]: 0 }));
      return next;
    });
  };

  const showToast = (amount: number) => {
    setToast({ visible: true, hiding: false, amount });
    setTimeout(() => {
      setToast(prev => ({ ...prev, hiding: true }));
      setTimeout(
        () => setToast({ visible: false, hiding: false, amount: 0 }),
        400,
      );
    }, 2000);
  };

  const handleSlider = (key: ResourceKey, val: number) => {
    setAmounts(prev => ({ ...prev, [key]: val }));
  };

  const handleMax = (key: ResourceKey) => {
    const cfg = RESOURCE_CONFIG.find(r => r.key === key)!;
    const max = Math.floor(resources[key] / cfg.ratio) * cfg.ratio;
    setAmounts(prev => ({ ...prev, [key]: max }));
  };

  const totalTokens = RESOURCE_CONFIG.reduce((sum, cfg) => {
    if (!selected[cfg.key]) return sum;
    return sum + Math.floor(amounts[cfg.key] / cfg.ratio);
  }, 0);

  const selectedCount = Object.values(selected).filter(Boolean).length;

  const handleExchange = async () => {
    if (!isConnected || totalTokens === 0) return;

    setIsLoading(true);

    try {
      const payload = RESOURCE_CONFIG.filter(
        cfg => selected[cfg.key] && amounts[cfg.key] > 0,
      ).map(cfg => ({ resource: cfg.key, amount: amounts[cfg.key] }));

      const res = await apiPost("/api/game/exchange", {
        wallet: address,
        resources: payload,
      });

      const data = await res.json();

      if (res.ok) {
        //토큰 교환 후 잔액 반영
        refetch();
        showToast(totalTokens);
        setResult({ kind: "ok", tokens: totalTokens });
        //토큰 선택 전부 해제
        setSelected({
          rees: false,
          au: false,
          co: false,
          ni: false,
          mn: false,
          cu: false,
        });
        //슬라이더 0으로 설정
        setAmounts({ au: 0, rees: 0, co: 0, ni: 0, mn: 0, cu: 0 });
        setResources(data.resources);
      } else {
        setResult({ kind: "fail", message: data.message });
      }
    } catch {
      setResult({ kind: "server" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="shop-container">
      {toast.visible && (
        <div className="toast-overlay">
          <div className={`toast-card ${toast.hiding ? "hide" : ""}`}>
            <svg className="toast-check" viewBox="0 0 52 52">
              <circle cx="26" cy="26" r="23" />
              <path d="M14 27 L22 35 L38 19" />
            </svg>
            <div className="toast-title">{t("shop.toastTitle")}</div>
            <div className="toast-amount">
              {t("shop.toastAmount", { n: fmt(toast.amount) })}
            </div>
          </div>
        </div>
      )}

      <div className="shop-header">
        <h2>{t("shop.title")}</h2>
        <p>{t("shop.subtitle")}</p>
      </div>

      <div className="abs-balance-card">
        <div className="abs-balance-left">
          <div className="abs-balance-icon">
            <img src="/abs-logo.svg" alt="ABS" width="100%" height="100%" />
          </div>
          <div>
            <p className="abs-balance-label">{t("shop.balance")}</p>
            <p className="abs-balance-value">
              {absBalance
                ? (
                    Math.floor(Number(absBalance.formatted) * 10000) / 10000
                  ).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })
                : "0.00"}
              <span className="abs-balance-symbol">ABS</span>
            </p>
          </div>
        </div>
      </div>

      <div className="shop-body">
        <div className="resource-grid">
          {RESOURCE_CONFIG.map(cfg => {
            const key = cfg.key as ResourceKey;
            const isSelected = selected[key];
            const tokens = Math.floor(amounts[key] / cfg.ratio);
            const maxAmt = resources[key];

            return (
              <div
                key={key}
                className={`resource-card ${isSelected ? "selected" : ""}`}
                onClick={() => toggleCard(key)}
              >
                <div className="rc-top">
                  <div className="rc-name">
                    <img src={cfg.icon} alt={cfg.name[lang]} className="rc-icon" />
                    <span>{cfg.name[lang]}</span>
                  </div>
                  <div className={`rc-check ${isSelected ? "on" : ""}`}>
                    {isSelected && (
                      <svg width="10" height="10" viewBox="0 0 10 10">
                        <polyline
                          points="1.5,5 4,7.5 8.5,2.5"
                          fill="none"
                          stroke="#fff"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                </div>

                <div className="rc-hold">
                  {t("shop.available", { amount: fmt(maxAmt) })}
                </div>

                <div className="rc-bar-bg">
                  <div
                    className="rc-bar-fill"
                    style={{
                      width:
                        maxAmt > 0 ? `${(amounts[key] / maxAmt) * 100}%` : "0%",
                    }}
                  />
                </div>

                <div className="rc-bottom">
                  <span className="rc-token">
                    {t(tokens !== 1 ? "shop.token.other" : "shop.token.one", {
                      n: fmt(tokens),
                    })}
                  </span>
                  <span className="rc-ratio">
                    {t("shop.ratio", { ratio: cfg.ratio })}
                  </span>
                </div>

                {isSelected && (
                  <div
                    className="rc-slider-wrap"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="rc-slider-row">
                      <input
                        type="range"
                        min={0}
                        max={maxAmt}
                        step={cfg.step}
                        value={amounts[key]}
                        onChange={e =>
                          handleSlider(key, Number(e.target.value))
                        }
                        className="rc-slider"
                      />
                      <span className="rc-val">{fmt(amounts[key])}</span>
                    </div>
                    <button
                      className="rc-max-btn"
                      onClick={e => {
                        e.stopPropagation();
                        handleMax(key);
                      }}
                    >
                      {t("shop.max")}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="shop-summary">
          <div className="summary-row">
            <span>{t("shop.selected")}</span>
            <span>
              {t(selectedCount !== 1 ? "shop.type.other" : "shop.type.one", {
                n: selectedCount,
              })}
            </span>
          </div>
          <div className="summary-row bold">
            <span>{t("shop.totalEst")}</span>
            <span>{fmt(totalTokens)} ABYSSIA</span>
          </div>
        </div>

        {totalTokens > 0 && totalTokens < MIN_EXCHANGE_TOKENS && (
          <div className="min-token-notice">
            {t("shop.minNotice", {
              min: fmt(MIN_EXCHANGE_TOKENS),
              n: fmt(totalTokens),
            })}
          </div>
        )}

        <button
          className="exchange-btn"
          disabled={totalTokens < MIN_EXCHANGE_TOKENS || isLoading}
          onClick={handleExchange}
        >
          {isLoading
            ? t("shop.processing")
            : totalTokens >= MIN_EXCHANGE_TOKENS
              ? t("shop.exchangeBtn", { n: fmt(totalTokens) })
              : t("shop.minBtn", { min: fmt(MIN_EXCHANGE_TOKENS) })}
        </button>

        {result && (
          <div className="exchange-result">
            {result.kind === "ok"
              ? t("shop.resultOk", { n: fmt(result.tokens) })
              : result.kind === "fail"
                ? result.message || t("shop.resultFail")
                : t("shop.resultServer")}
          </div>
        )}

        <div className="exchange-guide">
          <div className="guide-title">{t("shop.guide")}</div>
          <ul className="guide-list">
            <li>{t("shop.guide1")}</li>
            <li>{t("shop.guide2")}</li>
            <li>{t("shop.guide3")}</li>
          </ul>

          <div className="guide-ratio-title">{t("shop.rate")}</div>
          <div className="ratio-table">
            {RESOURCE_CONFIG.map(cfg => (
              <div className="ratio-row" key={cfg.key}>
                <div className="ratio-left">
                  <img src={cfg.icon} alt={cfg.name[lang]} className="ratio-icon" />
                  <span className="ratio-label">{cfg.name[lang]}</span>
                </div>
                <div className="ratio-right">
                  <span className="ratio-amount">{cfg.ratio}g</span>
                  <span className="ratio-arrow">→</span>
                  <span className="ratio-token">1 ABYSSIA</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
