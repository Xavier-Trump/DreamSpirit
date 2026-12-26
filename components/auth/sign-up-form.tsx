"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignUpForm({ demoMode = false }: { demoMode?: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (demoMode || loading) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("nickname")).trim();
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    if (!name) {
      setMessage("请输入昵称。");
      return;
    }

    setLoading(true);
    setMessage("");
    let registered = false;
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      if (!response.ok) {
        setMessage(response.status === 409 ? "这个邮箱已注册，请直接登录。" : "注册失败，请检查填写的信息后重试。");
        return;
      }
      registered = true;
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.ok && !result.error) {
        router.replace("/app");
      } else {
        setMessage("账号已创建，请返回登录。");
      }
    } catch {
      setMessage(registered ? "账号已创建，请返回登录。" : "无法连接服务器，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="auth-form stack-lg" onSubmit={handleSubmit}>
      <header className="stack-sm">
        <h1 className="section-title">创建账号</h1>
        <p className="muted-text">{demoMode ? "访客浏览模式暂不开放注册。" : "开始写你的第一篇梦境日记"}</p>
      </header>
      {!demoMode && (
        <div className="stack-md">
          <label className="field-group">
            <span className="field-label">昵称</span>
            <input className="field-input" name="nickname" autoComplete="nickname" maxLength={60} required />
          </label>
          <label className="field-group">
            <span className="field-label">邮箱</span>
            <input className="field-input" type="email" name="email" autoComplete="username" required />
          </label>
          <label className="field-group">
            <span className="field-label">密码</span>
            <input className="field-input" type="password" name="password" minLength={8} autoComplete="new-password" placeholder="至少 8 个字符" required />
          </label>
          {message && <div role="alert" className="notice danger-zone">{message}</div>}
          <button className="button button-primary" disabled={loading} type="submit">
            {loading ? "创建中…" : "创建并登录"}
          </button>
        </div>
      )}
      <Link href="/sign-in" className="link-inline">返回登录</Link>
    </form>
  );
}
