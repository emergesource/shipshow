import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
  const supabase = await createClient();

  // You can also use getUser() which will be slower.
  const { data } = await supabase.auth.getClaims();

  const user = data?.claims;

  return user ? (
    <div className="flex items-center gap-4">
      <span className="font-mono text-xs text-[#1A1A1A]/30 hidden sm:block truncate max-w-[160px]">{user.email}</span>
      <LogoutButton />
    </div>
  ) : (
    <div className="flex gap-3">
      <Link href="/auth/login" className="font-mono text-sm font-bold text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors">
        Log in
      </Link>
      <Link href="/auth/sign-up" className="font-mono text-sm font-black bg-[#1A1A1A] text-[#F4EEE0] px-4 py-1.5 hover:bg-[#C0392B] transition-colors">
        Sign up
      </Link>
    </div>
  );
}
