import Image from "next/image";

import { Wordmark } from "@/components/wordmark";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-shell">
      <section className="hero-panel">
        <Image src="/brand/night-whale.png" priority fill sizes="(max-width: 800px) 100vw, 60vw" alt="" />
        <Wordmark />
        <div className="hero-copy">
          <p>昨夜，梦见了什么？</p>
          <span>用文字或声音记下梦境，和 AI 一起读懂梦里的意象。</span>
        </div>
      </section>
      <section className="auth-panel">{children}</section>
    </main>
  );
}
