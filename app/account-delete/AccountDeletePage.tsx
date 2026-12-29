"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAppKit, useAppKitAccount, useDisconnect } from "@reown/appkit/react";
import Link from "next/link";
import CopyAddress from "@/components/CopyAddress";
import "./account-delete.css";

// ★ 배포 전 실제 값으로 교체하세요.
const CONTACT_EMAIL = "abyssiacorp@gmail.com";
const GRACE_DAYS = 30;

type Lang = "ko" | "en";
const L = { graceDays: GRACE_DAYS, contactEmail: CONTACT_EMAIL };

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const LANG_KEY = "abyssia_lang";

function apiPost(path: string, body: unknown): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** 언어: ?lang= > 저장된 설정 > 한국어(기본). 첫 렌더는 항상 ko (하이드레이션 일치) */
function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>("ko");
  useEffect(() => {
    let next: Lang = "ko";
    try {
      const q = new URLSearchParams(window.location.search).get("lang");
      const saved = localStorage.getItem(LANG_KEY);
      if (q === "ko" || q === "en") next = q;
      else if (saved === "ko" || saved === "en") next = saved;
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLangState(next);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const change = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  };
  return [lang, change];
}

type Result =
  | { kind: "ok"; purgeAt: number }
  | { kind: "notFound" | "rate" | "network" | "invalid" | "error" };

const T = {
  ko: {
    title: "계정 삭제 요청",
    intro: "ABYSSIA 계정 삭제를 요청할 수 있는 페이지입니다. 앱 없이 웹에서 직접 요청할 수 있습니다.",
    whatTitle: "삭제 안내",
    items: [
      `삭제 대상: 보유 자원, 채굴 진행 상황, 계정 정보. 요청 후 ${L.graceDays}일의 유예 기간이 지나면 영구 삭제되며 복구할 수 없습니다.`,
      `유예 기간(${L.graceDays}일) 안에 같은 지갑으로 게임(웹/앱)에 다시 로그인하면 삭제 요청이 자동으로 취소됩니다.`,
      "관련 법령에 따라 보관이 필요한 기록은 해당 기간 동안 보관 후 파기됩니다.",
      "연결한 지갑 자체는 삭제되지 않습니다.",
    ],
    contact: `앱/지갑 접근이 불가하면 ${L.contactEmail}로 요청해 주세요.`,
    connectHint: "계정 확인을 위해 지갑을 연결해 주세요. (연결만으로는 삭제되지 않습니다)",
    connect: "지갑 연결",
    walletLabel: "삭제할 계정(연결된 지갑)",
    copyLabels: { copy: "주소 복사", copied: "복사됨", failed: "복사에 실패했어요. 아래 주소를 길게 눌러 직접 복사해 주세요" },
    agree: `위 내용을 확인했으며, ${L.graceDays}일 후 보유 자원과 채굴 정보가 영구 삭제되는 것에 동의합니다.`,
    submit: "계정 삭제 요청",
    submitting: "요청 중...",
    confirmTitle: "정말 삭제하시겠습니까?",
    confirmBody: `${L.graceDays}일 후 보유 자원과 채굴 정보가 영구 삭제됩니다. 이 기간 안에 다시 로그인하면 취소할 수 있습니다.`,
    cancel: "취소",
    confirm: "삭제 요청",
    done: (d: string) => `${d}에 영구 삭제됩니다`,
    doneSub: "요청이 접수되어 지갑 연결을 해제했습니다. 취소하려면 삭제일 전에 같은 지갑으로 다시 로그인하세요.",
    notFound: "등록된 계정이 없습니다",
    rate: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    network: "네트워크 오류가 발생했습니다. 연결을 확인하고 다시 시도해 주세요.",
    invalid: "지갑 주소가 올바르지 않습니다.",
    error: "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    loading: "지갑 상태 확인 중...",
  },
  en: {
    title: "Delete Account",
    intro: "Use this page to request deletion of your ABYSSIA account. You can do it on the web without the app.",
    whatTitle: "What happens",
    items: [
      `What is deleted: your resources, mining progress, and account information. After a ${L.graceDays}-day grace period they are permanently deleted and cannot be recovered.`,
      `If you log in again to the game (web/app) with the same wallet within the ${L.graceDays}-day grace period, the request is automatically cancelled.`,
      "Records that must be retained under applicable law are kept for the required period and then destroyed.",
      "The connected wallet itself is not deleted.",
    ],
    contact: `If you cannot access the app or wallet, email ${L.contactEmail}.`,
    connectHint: "Connect your wallet to verify the account. (Connecting alone does not delete anything.)",
    connect: "Connect wallet",
    walletLabel: "Account to delete (connected wallet)",
    copyLabels: { copy: "Copy address", copied: "Copied", failed: "Copy failed. Long-press the address below to copy it." },
    agree: `I have read the above and agree that my resources and mining data will be permanently deleted after ${L.graceDays} days.`,
    submit: "Request account deletion",
    submitting: "Requesting...",
    confirmTitle: "Delete this account?",
    confirmBody: `Your resources and mining data will be permanently deleted after ${L.graceDays} days. You can cancel by logging in again within that period.`,
    cancel: "Cancel",
    confirm: "Request deletion",
    done: (d: string) => `Will be permanently deleted on ${d}`,
    doneSub: "Your request was received and the wallet was disconnected. To cancel, log in again with the same wallet before that date.",
    notFound: "No account is registered for this wallet",
    rate: "Too many requests. Please try again later.",
    network: "Network error. Check your connection and try again.",
    invalid: "The wallet address is invalid.",
    error: "The request could not be processed. Please try again later.",
    loading: "Checking wallet status...",
  },
} as const;

const noopSub = () => () => {};
/** SSR/하이드레이션 첫 렌더에서는 false, 이후 true (지갑 상태는 클라이언트 전용) */
const useMounted = () =>
  useSyncExternalStore(noopSub, () => true, () => false);


function fmtDate(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

export default function AccountDeletePage() {
  const [lang, setLang] = useLang();
  const mounted = useMounted();
  const t = T[lang];
  const { open } = useAppKit();
  const { disconnect } = useDisconnect();
  const { address, isConnected, status } = useAppKitAccount();

  const [agree, setAgree] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [doneWallet, setDoneWallet] = useState<string | null>(null);
  const inFlight = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setConfirming(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming, busy]);

  const done = result?.kind === "ok";

  async function submit() {
    if (!address || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setResult(null);
    const wallet = address;
    let r: Result;
    try {
      const res = await apiPost("/api/game/account/delete", { wallet });
      if (res.ok) {
        const data = await res.json();
        r = { kind: "ok", purgeAt: Number(data.purgeAt) };
      } else if (res.status === 404) r = { kind: "notFound" };
      else if (res.status === 429) r = { kind: "rate" };
      else if (res.status === 400) r = { kind: "invalid" };
      else r = { kind: "error" };
    } catch {
      r = { kind: "network" };
    }
    setConfirming(false);
    setBusy(false);
    inFlight.current = false;
    setResult(r);
    if (r.kind === "ok") {
      setDoneWallet(wallet);
      // 이 페이지는 /api/game/login 을 호출하지 않지만, 이후 메인 화면이 연결된 지갑으로
      // 자동 로그인해 삭제 요청을 취소하지 않도록 지갑 연결을 해제한다.
      try {
        await disconnect();
      } catch {}
    }
  }

  const walletShown = doneWallet ?? address;
  const errText =
    result && result.kind !== "ok"
      ? result.kind === "notFound"
        ? t.notFound
        : t[result.kind]
      : null;

  return (
    <Shell lang={lang} onLang={setLang}>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>

      <h2>{t.whatTitle}</h2>
      <ul>
        {t.items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <p className="ad-note">{t.contact}</p>

      <div className="ad-del-card">
        {done ? (
          <>
            {walletShown && <CopyAddress className="ad-del-wallet" address={walletShown} labels={t.copyLabels} />}
            <p className="ad-del-msg ok" role="status">
              {t.done(fmtDate(result.purgeAt))}
            </p>
            <p className="ad-meta">{t.doneSub}</p>
          </>
        ) : !mounted || status === "connecting" || status === "reconnecting" || status === undefined ? (
          <p>{t.loading}</p>
        ) : !isConnected || !address ? (
          <>
            <p>{t.connectHint}</p>
            <button type="button" className="ad-del-btn connect" onClick={() => open()}>
              {t.connect}
            </button>
            {errText && (
              <p className="ad-del-msg err" role="alert">
                {errText}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="ad-meta">{t.walletLabel}</p>
            <CopyAddress className="ad-del-wallet" address={address} labels={t.copyLabels} />
            <label className="ad-del-check">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
              />
              <span>{t.agree}</span>
            </label>
            <button
              type="button"
              className="ad-del-btn"
              disabled={!agree || busy}
              onClick={() => setConfirming(true)}
            >
              {t.submit}
            </button>
            {errText && (
              <p className="ad-del-msg err" role="alert">
                {errText}
              </p>
            )}
          </>
        )}
      </div>

      {confirming && (
        <div className="ad-del-overlay" onClick={() => !busy && setConfirming(false)}>
          <div
            className="ad-del-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ad-del-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="ad-del-title">{t.confirmTitle}</h2>
            {address && <CopyAddress className="ad-del-wallet" address={address} labels={t.copyLabels} />}
            <p>{t.confirmBody}</p>
            <div className="ad-del-actions">
              <button
                ref={cancelRef}
                type="button"
                className="ad-del-btn secondary"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                {t.cancel}
              </button>
              <button type="button" className="ad-del-btn" disabled={busy} onClick={submit}>
                {busy ? t.submitting : t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({
  lang,
  onLang,
  children,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="ad-root">
      <header className="ad-header">
        <Link href="/" className="ad-brand">
          <img src="/abs-logo.svg" alt="" width={26} height={26} />
          <span>ABYSSIA</span>
        </Link>
        <div className="ad-lang" role="group" aria-label="Language">
          {(["ko", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              className={lang === l ? "on" : ""}
              aria-pressed={lang === l}
              onClick={() => onLang(l)}
            >
              {l === "ko" ? "한국어" : "English"}
            </button>
          ))}
        </div>
      </header>
      <main className="ad-main">{children}</main>
      <footer className="ad-footer">
        <Link href="/">{lang === "ko" ? "게임으로 돌아가기" : "Back to game"}</Link>
      </footer>
    </div>
  );
}
