import { TREASURE_DATA } from "@/config/mining";
import { useGameStore } from "@/store/useGameStore";
import { apiPost } from "./api";

export const SYNC_MIN_INTERVAL_MS = 10_000;
let lastSyncAt = 0;

/** 서버 상태 재동기화(조용한 로그인: 읽기 전용). 갱신되면 true. 앱의 resyncState 와 동일 */
export async function resyncState(
  wallet: string,
  opts?: { force?: boolean; isStale?: () => boolean },
): Promise<boolean> {
  const now = Date.now();
  if (!opts?.force && now - lastSyncAt < SYNC_MIN_INTERVAL_MS) return false;
  lastSyncAt = now;
  try {
    const res = await apiPost("/api/game/login", { wallet });
    const data = await res.json();
    if (!res.ok || opts?.isStale?.()) return false;
    const s = useGameStore.getState();
    s.setServerTimeOffset(data.serverNow - Date.now());
    s.setStartTimes(data.startTimes);
    s.setResources(data.resources);
    s.bumpResume();
    return true;
  } catch {
    return false;
  }
}

/** 다른 경로(로그인 등)에서 동기화했을 때 스로틀 기준 갱신 */
export const markSynced = () => {
  lastSyncAt = Date.now();
};

export const isBoxReady = (idx: number): boolean => {
  const { startTimes, serverTimeOffset } = useGameStore.getState();
  const st = startTimes[idx];
  if (!st) return false;
  return Date.now() + serverTimeOffset >= st + TREASURE_DATA[idx].duration * 1000;
};
