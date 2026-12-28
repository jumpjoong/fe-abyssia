// app/context/index.tsx
"use client";

import { wagmiAdapter, projectId } from "@/config"; // 밑에 설정할 config 파일
import { createAppKit } from "@reown/appkit/react";
import { ConnectorUtil } from "@reown/appkit-controllers";
import { bsc, mainnet } from "@reown/appkit/networks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import React from "react";

const queryClient = new QueryClient();

// WalletConnect Explorer 지갑 ID
const KLIP_ID = "3c2c985c0adff6f46a0d0e466b3924ed8a059043882cd1944ad7f2adf697ed54";
const METAMASK_ID = "c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96";

// PC 모달 맨 위 "WalletConnect (QR CODE)" 항목만 목록에서 뺀다.
// AppKit 1.8.19 에는 이 항목을 끄는 공식 옵션이 없다(ConnectorUtil.connectorList 가
// 데스크톱에서 항상 넣음). WalletConnect 커넥터 자체는 그대로라 Klip·모바일 MetaMask 는
// 계속 WC(QR/딥링크)로 연결된다.
const originalConnectorList = ConnectorUtil.connectorList.bind(ConnectorUtil);
ConnectorUtil.connectorList = () =>
  originalConnectorList().filter(
    (item) => !(item.kind === "connector" && item.subtype === "walletConnect")
  );

createAppKit({
  adapters: [wagmiAdapter],
  projectId,
  networks: [bsc, mainnet],
  defaultNetwork: bsc,
  // --- 수정된 부분 ---
  features: {
    email: true, // 이메일 로그인 활성화
    socials: ["google", "apple", "discord"], // 소셜 로그인 목록
    emailShowWallets: true, // 이메일 가입 시 지갑 UI 표시
  },
  // -------------------
  // 지갑 목록: Klip(카카오 클립) · MetaMask 만 노출
  includeWalletIds: [KLIP_ID, METAMASK_ID],
  featuredWalletIds: [KLIP_ID, METAMASK_ID],
  allWallets: "HIDE", // "모든 지갑" 버튼 숨김
  enableCoinbase: false, // Coinbase 기본 커넥터 숨김
});

export function AppKitProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
