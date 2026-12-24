// 자원량(g)을 g / kg / t 단위로 표기 (kg/t는 소수점 3자리 고정, 내림 처리)
export const fmtResource = (g: number): string => {
  if (g == null || isNaN(g) || g < 0) return "0g";
  const n = Math.floor(g);
  // 부동소수점 오차를 피하기 위해 정수 연산으로 정수부/소수부 분리
  const fmt = (int: number, frac: number) =>
    `${int}.${String(frac).padStart(3, "0")}`;
  if (n >= 1_000_000)
    return fmt(Math.floor(n / 1_000_000), Math.floor((n % 1_000_000) / 1_000)) + "t";
  if (n >= 1_000) return fmt(Math.floor(n / 1_000), n % 1_000) + "kg";
  return n + "g";
};
