import { create } from "zustand";

type Resources = {
  rees: number;
  au: number;
  co: number;
  ni: number;
  mn: number;
  cu: number;
};

interface GameState {
  startTimes: number[];
  resources: Resources;
  setStartTimes: (times: number[]) => void;
  updateStartTime: (idx: number, time: number) => void;
  setResources: (resources: Resources) => void;
  isDataLoaded: boolean;
  setIsDataLoaded: (loaded: boolean) => void;
  serverTimeOffset: number;
  setServerTimeOffset: (offset: number) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  /** 탭 복귀/재동기화마다 증가 — 타이머 훅이 재계산하는 트리거 */
  resumeNonce: number;
  bumpResume: () => void;
}

export const useGameStore = create<GameState>(set => ({
  startTimes: Array(6).fill(0),
  resources: { rees: 0, au: 0, co: 0, ni: 0, mn: 0, cu: 0 },
  isDataLoaded: false,
  serverTimeOffset: 0,
  isLoading: true,
  resumeNonce: 0,

  setStartTimes: times => set({ startTimes: times }),

  updateStartTime: (idx, time) =>
    set(state => {
      const newStartTimes = [...state.startTimes];
      newStartTimes[idx] = time;
      return { startTimes: newStartTimes };
    }),

  setResources: resources => set({ resources }),

  setIsDataLoaded: loaded => set({ isDataLoaded: loaded }),

  setServerTimeOffset: offset => set({ serverTimeOffset: offset }),

  setIsLoading: loaded => set({ isLoading: loaded }),

  bumpResume: () => set(s => ({ resumeNonce: s.resumeNonce + 1 })),
}));
