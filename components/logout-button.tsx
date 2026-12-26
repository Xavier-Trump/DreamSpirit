"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

export function LogoutButton() {
  return (
    <button className="logout-button" title="退出登录" aria-label="退出登录" onClick={() => signOut({ callbackUrl: "/sign-in" })}>
      <LogOut size={18} />
    </button>
  );
}
