// 자원 공통 설정 — 교환소/자원 보유량 탭/채굴 모달에서 공유
export type ResourceKey = "rees" | "au" | "co" | "ni" | "mn" | "cu";
export type Resources = Record<ResourceKey, number>;

export const RESOURCE_CONFIG = [
  {
    key: "rees",
    name: { ko: "희토류", en: "REEs" },
    icon: "/rees.png",
    ratio: 3,
    step: 3,
  },
  {
    key: "au",
    name: { ko: "금", en: "Gold (Au)" },
    icon: "/au.png",
    ratio: 5,
    step: 5,
  },
  {
    key: "co",
    name: { ko: "코발트", en: "Cobalt (Co)" },
    icon: "/co.png",
    ratio: 15,
    step: 15,
  },
  {
    key: "ni",
    name: { ko: "니켈", en: "Nickel (Ni)" },
    icon: "/ni.png",
    ratio: 15,
    step: 15,
  },
  {
    key: "mn",
    name: { ko: "망간", en: "Manganese (Mn)" },
    icon: "/mn.png",
    ratio: 15,
    step: 15,
  },
  {
    key: "cu",
    name: { ko: "구리", en: "Copper (Cu)" },
    icon: "/cu.png",
    ratio: 15,
    step: 15,
  },
] as const;

export const EMPTY_RESOURCES: Resources = {
  rees: 0,
  au: 0,
  co: 0,
  ni: 0,
  mn: 0,
  cu: 0,
};

// 서버가 내려주는 type 문자열("Cu", "REEs" 등)로 설정 찾기 (대소문자 무시)
export const findResourceByType = (type: string) =>
  RESOURCE_CONFIG.find(r => r.key === type.toLowerCase());

// 보유 자원 -> ABS 환산 합계 (교환소와 동일한 비율, 내림)
export const calcTotalAbs = (resources: Resources): number =>
  RESOURCE_CONFIG.reduce(
    (sum, cfg) => sum + Math.floor((resources[cfg.key] ?? 0) / cfg.ratio),
    0,
  );
