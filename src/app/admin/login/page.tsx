import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Baker sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-forest-900 px-5 py-12">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center">
          <Image src="/images/logo.png" alt="Bon Appétit" width={110} height={116} priority />
          <h1 className="mt-6 font-display text-[32px] font-bold text-cream-50">Baker dashboard</h1>
          <p className="mt-1 text-[15px] text-forest-100">Manage your menu, flavours and shop settings.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
