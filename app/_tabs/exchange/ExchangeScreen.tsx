"use client";

import { useEffect, useState } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import { useBalance } from "wagmi";
import { useGameStore } from "@/store/useGameStore";
import { RESOURCE_CONFIG } from "@/config/resources";
import { SwapIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import { apiPost } from "@/utils/api";
import { fmtResource } from "@/utils/format";
import "@/styles/tabs/exchange.scss";

// 이전 다중 선택 교환 UI: app/_tabs/exchange/legacy/ExchangeScreenMulti.tsx (보관용)

const MIN_EXCHANGE_TOKENS = 10000;

const fmt = (n: number) => n.toLocaleString();

// 교환 결과 메시지는 언어 전환에 대응하도록 종류만 저장하고 렌더 시 번역한다
type ExchangeResult =
  | { kind: "ok"; tokens: number }
  | { kind: "fail"; message?: string }
  | { kind: "server" };

//어차피 abs 컨트랙트는 공유되서 환경변수로 설정x
const ABS_TOKEN_ADDRESS = "0xd33116b843C6Df745d923BF3C7351c2BC8CF1dB9" as const;

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

export default function ExchangeScreen() {
  const { t, lang } = useT();
  const { isConnected, address } = useAppKitAccount();
  const { resources, setResources } = useGameStore();

  //abs 토큰 정보
  const { data: absBalance, refetch } = useBalance({
    address: address as `0x${string}`,
    token: ABS_TOKEN_ADDRESS,
  });

  const [index, setIndex] = useState(0);
  const [amount, setAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ExchangeResult | null>(null);
  const [toast, setToast] = useState<{
    visible: boolean;
    hiding: boolean;
    amount: number;
  }>({ visible: false, hiding: false, amount: 0 });

  // 안내/결과 메시지는 레이아웃을 밀지 않는 오버레이라 일정 시간 후 자동으로 사라진다
  useEffect(() => {
    if (!result) return;
    const id = setTimeout(() => setResult(null), 5000);
    return () => clearTimeout(id);
  }, [result]);

  const cfg = RESOURCE_CONFIG[index];
  const key = cfg.key;
  const held = resources[key] ?? 0;
  const tokens = Math.floor(amount / cfg.ratio);
  const canExchange = isConnected && !isLoading && tokens >= MIN_EXCHANGE_TOKENS;

  const select = (i: number) => {
    setIndex(i);
    setAmount(0);
  };
  const n = RESOURCE_CONFIG.length;
  const prev = () => select((index - 1 + n) % n);
  const next = () => select((index + 1) % n);

  const showToast = (amt: number) => {
    setToast({ visible: true, hiding: false, amount: amt });
    setTimeout(() => {
      setToast(p => ({ ...p, hiding: true }));
      setTimeout(
        () => setToast({ visible: false, hiding: false, amount: 0 }),
        400,
      );
    }, 2000);
  };

  const handleMax = () => {
    setAmount(Math.floor(held / cfg.ratio) * cfg.ratio);
  };

  const handleExchange = async () => {
    if (!canExchange) return;

    setIsLoading(true);

    try {
      const res = await apiPost("/api/game/exchange", {
        wallet: address,
        resources: [{ resource: key, amount }],
      });

      const data = await res.json();

      if (res.ok) {
        //토큰 교환 후 잔액 반영
        refetch();
        showToast(tokens);
        setResult({ kind: "ok", tokens });
        setAmount(0);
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

  const fillPct = held > 0 ? (amount / held) * 100 : 0;
  const absText = absBalance
    ? (Math.floor(Number(absBalance.formatted) * 10000) / 10000).toLocaleString(
        undefined,
        { minimumFractionDigits: 2, maximumFractionDigits: 4 },
      )
    : "0.00";

  return (
    <div className="ex-container">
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

      <header className="ex-header">
        <h2 className="ex-title">
          <SwapIcon className="ex-title-icon" />
          {t("shop.title")}
        </h2>
        <p className="ex-subtitle">{t("ex.subtitle")}</p>
      </header>

      <section className="ex-balance">
        <img className="ex-balance-coin" src="/abs-logo.svg" alt="ABS" />
        <span className="ex-balance-divider" />
        <div className="ex-balance-text">
          <p className="ex-balance-label">{t("ex.absHeld")}</p>
          <p className="ex-balance-value">
            {absText}
            <span className="ex-balance-symbol"> ABS</span>
          </p>
        </div>
      </section>

      <div className="ex-toggle" role="tablist">
        <button type="button" role="tab" aria-selected="true" className="ex-toggle-btn active">
          <SwapIcon className="ex-toggle-icon" />
          {t("ex.toAbs")}
        </button>
        <button type="button" role="tab" aria-selected="false" aria-disabled="true" disabled className="ex-toggle-btn">
          {t("ex.toRes")}
          <span className="ex-soon">{t("ex.soon")}</span>
        </button>
      </div>

      <section className="ex-carousel">
        <button type="button" className="ex-arrow" onClick={prev} aria-label={t("ex.prev")}>
          <Chevron dir="left" />
        </button>
        <div className="ex-stage">
          <img key={key} className="ex-hero" src={cfg.icon} alt={cfg.name[lang]} />
          <div className="ex-pedestal" aria-hidden="true">
            <span className="ex-ring ex-ring-outer" />
            <span className="ex-ring ex-ring-inner" />
            <span className="ex-glow" />
          </div>
          <span className="ex-name">{cfg.name[lang]}</span>

          {/* 오버레이: 높이를 차지하지 않아 한 화면 레이아웃을 깨지 않는다 */}
          {tokens > 0 && tokens < MIN_EXCHANGE_TOKENS && (
            <div className="min-token-notice ex-msg" role="status">
              {t("shop.minNotice", {
                min: fmt(MIN_EXCHANGE_TOKENS),
                n: fmt(tokens),
              })}
            </div>
          )}
          {result && (
            <div className="exchange-result ex-msg" role="status">
              {result.kind === "ok"
                ? t("shop.resultOk", { n: fmt(result.tokens) })
                : result.kind === "fail"
                  ? result.message || t("shop.resultFail")
                  : t("shop.resultServer")}
            </div>
          )}
        </div>
        <button type="button" className="ex-arrow" onClick={next} aria-label={t("ex.next")}>
          <Chevron dir="right" />
        </button>
      </section>

      <div className="ex-thumbs">
        {RESOURCE_CONFIG.map((r, i) => (
          <button
            key={r.key}
            type="button"
            className={`ex-thumb ${i === index ? "selected" : ""}`}
            onClick={() => select(i)}
            aria-label={r.name[lang]}
            aria-pressed={i === index}
          >
            <img src={r.icon} alt="" />
          </button>
        ))}
      </div>

      <div className="ex-info">
        <span>
          {t("ex.holding")} <b>{fmtResource(held)}</b>
        </span>
        <span className="ex-info-sep" />
        <span>
          {t("ex.rate")} {fmtResource(cfg.ratio)} = <b>1 ABS</b>
        </span>
      </div>

      <section className="ex-amount">
        <div className="ex-amount-head">
          <span className="ex-amount-label">{t("ex.amountLabel")}</span>
          <p className="ex-amount-value">
            {fmtResource(amount)}
            <span className="ex-amount-held">
              {" "}
              {t("ex.held", { amount: fmtResource(held) })}
            </span>
          </p>
          <button type="button" className="ex-max" onClick={handleMax} disabled={held <= 0}>
            {t("shop.max")}
          </button>
        </div>
        <input
          type="range"
          className="ex-slider"
          min={0}
          max={held}
          step={cfg.step}
          value={amount}
          style={{ ["--fill" as string]: `${fillPct}%` }}
          onChange={e => setAmount(Number(e.target.value))}
          aria-label={t("ex.amountLabel")}
        />
        <div className="ex-slider-labels">
          <span>{fmtResource(0)}</span>
          <span>{fmtResource(held)}</span>
        </div>
      </section>

      <svg className="ex-down" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 5l6 6 6-6M6 12l6 6 6-6" />
      </svg>

      <div className="ex-footer">
      <section className="ex-expected">
        <span className="ex-expected-label">{t("ex.expected")}</span>
        <span className="ex-expected-value">
          <img src="/abs-logo.svg" alt="" className="ex-expected-coin" />
          {fmt(tokens)} ABS
        </span>
      </section>

      <button type="button" className="ex-submit" disabled={!canExchange} onClick={handleExchange}>
        <span className="ex-submit-inner">
          <SwapIcon className="ex-submit-icon" />
          {isLoading ? t("shop.processing") : t("ex.btn")}
        </span>
      </button>
      </div>
    </div>
  );
}
