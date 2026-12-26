"use client";

import { BookOpen, CalendarDays, ChartNoAxesColumn, Feather, Menu, Network, Settings, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LogoutButton } from "@/components/logout-button";
import { Wordmark } from "@/components/wordmark";
import { EXPERIENCE_ACCOUNT_EMAIL } from "@/lib/experience-account-constants";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/app", label: "我的日记", icon: BookOpen },
  { href: "/dreams/new", label: "记录梦境", icon: Feather },
  { href: "/timeline", label: "时间轴", icon: CalendarDays },
  { href: "/elements", label: "元素图谱", icon: Network },
  { href: "/insights", label: "洞察报告", icon: ChartNoAxesColumn },
  { href: "/community", label: "共享梦境", icon: Users },
  { href: "/settings", label: "设置", icon: Settings }
];

export function AppShell({ children, userName, userEmail, isGuest, isDemoMode }: {
  children: React.ReactNode;
  userName?: string | null;
  userEmail?: string | null;
  isGuest?: boolean;
  isDemoMode?: boolean;
}) {
  const currentPath = usePathname();
  const [open, setOpen] = useState(false);
  const account = userEmail === EXPERIENCE_ACCOUNT_EMAIL ? "体验账号" : userName || userEmail || "我的账号";

  return (
    <div className="app-layout">
      <aside className="app-sidebar" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
        <div className="nav-head">
          <Link href="/app" onClick={() => setOpen(false)}><Wordmark /></Link>
          <button className="menu-button" aria-expanded={open} aria-controls="navigation"
            aria-label={open ? "收起导航" : "展开导航"} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div id="navigation" className={cn("navigation", open && "expanded")}>
          <nav className="sidebar-nav" aria-label="主导航">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="nav-link" onClick={() => setOpen(false)}
                aria-current={currentPath === href ? "page" :
                  href === "/app" && currentPath.startsWith("/dreams/") && currentPath !== "/dreams/new" ? "location" : undefined}>
                <Icon size={19} strokeWidth={1.7} aria-hidden /> {label}
              </Link>
            ))}
          </nav>
          <div className="account-summary">
            <span>{isGuest ? "访客" : account}{isDemoMode && " · 只读"}</span>
            {isGuest ? <Link href="/sign-in">登录</Link> : <LogoutButton />}
          </div>
        </div>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}
