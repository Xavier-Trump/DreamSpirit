"use client";

import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { UseDemoAccountButton } from "@/components/auth/use-demo-account-button";
import { EXPERIENCE_ACCOUNT_EMAIL, EXPERIENCE_ACCOUNT_PASSWORD } from "@/lib/experience-account-constants";

export function SignInForm({ callbackUrl = "/app", demoMode = false }: { callbackUrl?: string; demoMode?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  async function login(email: string, password: string, experience = false) {
    setLoading(true);
    setError("");
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result?.ok || result.error) {
        setError(experience ? "示例账号暂不可用，请检查是否已导入示例数据。" : "邮箱或密码不正确，请重新输入。");
        setLoading(false);
        return;
      }
      const target = new URL(callbackUrl, window.location.origin);
      router.replace(target.origin === window.location.origin ? target.href : "/app");
    } catch {
      setError("暂时无法登录，请检查网络后重试。");
      setLoading(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void login(String(data.get("email")).trim(), String(data.get("password")));
  }

  return (
    <form className="auth-form stack-lg" onSubmit={handleSubmit}>
      <header className="stack-sm">
        <h1 className="section-title">欢迎回来</h1>
        <p className="muted-text">{demoMode ? "当前为只读模式，可以浏览示例日记。" : "登录你的梦境日记"}</p>
      </header>
      <div className="stack-md">
        <label className="field-group">
          <span className="field-label">邮箱</span>
          <span className="auth-input">
            <Mail aria-hidden size={18} />
            <input className="field-input" required type="email" name="email" autoComplete="username" placeholder="请输入邮箱" />
          </span>
        </label>
        <div className="field-group">
          <label className="field-label" htmlFor="password">密码</label>
          <div className="auth-input">
            <LockKeyhole aria-hidden size={18} />
            <input className="field-input" id="password" name="password" type={visible ? "text" : "password"}
              autoComplete="current-password" required placeholder="请输入密码" />
            <button type="button" aria-label={visible ? "隐藏密码" : "显示密码"} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      </div>
      {error && <div className="notice danger-zone" role="alert">{error}</div>}
      <div className="stack-sm">
        <button className="button button-primary" disabled={loading} type="submit">
          {loading ? "登录中…" : "登录"} <ArrowRight size={18} aria-hidden />
        </button>
        {demoMode ? (
          <Link href="/app" className="button button-secondary">访客浏览</Link>
        ) : (
          <UseDemoAccountButton disabled={loading} onClick={() => login(EXPERIENCE_ACCOUNT_EMAIL, EXPERIENCE_ACCOUNT_PASSWORD, true)} />
        )}
      </div>
      <div className="auth-links">
        {!demoMode && <span>还没有账号？ <Link className="link-inline" href="/sign-up">注册账号</Link></span>}
        <a href="/api/help-doc" target="_blank" rel="noreferrer">使用帮助</a>
      </div>
    </form>
  );
}
