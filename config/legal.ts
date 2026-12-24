// 법적 고지 페이지(/privacy, /account-delete)에서 쓰는 운영자 정보.
// 아래 [대괄호] 값은 운영자만 아는 사실이므로 배포 전에 실제 값으로 교체해야 한다.
export const LEGAL = {
  companyName: "[회사명]",
  representative: "[대표자]",
  address: "[사업자 주소]",
  dpoName: "[개인정보 보호책임자 성명/직책]",
  contactEmail: "[연락처 이메일]",
  effectiveDate: "[시행일]",
  hostingRegion: "[AWS 리전]",
  /** 계정 삭제 유예 기간(일) — 백엔드 account.deletion-grace-days 기본값과 동일 */
  graceDays: 30,
  /** 거래/추천 기록 보관 기간(년) */
  retentionYears: 5,
} as const;

// 운영자 호스팅 외부 문서
export const PRIVACY_URL = "https://www.abyssia.net/privacy-policy";
export const TERMS_URL = "https://www.abyssia.net/terms-and-conditions";
