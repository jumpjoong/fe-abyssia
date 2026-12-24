import type { Metadata } from "next";
import AccountDeletePage from "@/components/legal/AccountDeletePage";

export const metadata: Metadata = {
  title: "계정 삭제 요청 / Delete Account",
  description: "ABYSSIA 계정 삭제 요청 / Request deletion of your ABYSSIA account",
};

export default function Page() {
  return <AccountDeletePage />;
}
