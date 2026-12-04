import type { Metadata } from "next";
import { AccountView } from "@/components/account/account-view";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <>
      <AccountView />
      <Footer />
    </>
  );
}
