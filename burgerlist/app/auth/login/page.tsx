import { SiteHeader } from "@/components/site-header";
import { LoginForm } from "@/components/login-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign In | Burgerlist" };

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="max-w-sm mx-auto px-4 py-20">
        <div className="text-center mb-8">
          <p className="text-3xl mb-2">🍔</p>
          <h1 className="text-2xl font-bold">Sign in to Burgerlist</h1>
        </div>
        <LoginForm />
      </main>
    </>
  );
}
