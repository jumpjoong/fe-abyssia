// 채굴 박스 설정 (위치는 CSS 그리드가 담당)
export const TREASURE_DATA = [
  { id: 1, name: "Cu", duration: 60, icon: "/cu.png" },
  { id: 2, name: "Ni", duration: 300, icon: "/ni.png" },
  { id: 3, name: "Co", duration: 900, icon: "/co.png" },
  { id: 4, name: "Mn", duration: 1800, icon: "/mn.png" },
  { id: 5, name: "Au", duration: 3600, icon: "/au.png" },
  { id: 6, name: "REEs", duration: 10800, icon: "/rees.png" },
] as const;
