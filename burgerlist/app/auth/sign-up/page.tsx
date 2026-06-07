import { SiteHeader } from "@/components/site-header";
import { SignUpForm } from "@/components/sign-up-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create Account | Burgerlist" };

export default function SignUpPage() {
  return (
    <>
      <SiteHeader />
      <main className="max-w-sm mx-auto px-4 py-20">
        <div className="text-center mb-8">
          <p className="text-3xl mb-2">🍔</p>
          <h1 className="text-2xl font-bold">Join Burgerlist</h1>
          <p className="text-muted-foreground text-sm mt-1">Rate burgers, share tips, find great food.</p>
        </div>
        <SignUpForm />
      </main>
    </>
  );
}
