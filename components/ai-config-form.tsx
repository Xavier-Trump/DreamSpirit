"use client";

import { useState, useTransition } from "react";

type SafeAiConfig = {
  provider: string;
  hasApiKey: boolean;
  maskedApiKey: string;
  chatModel: string;
  imageModel: string;
  chatEndpoint: string;
  imageEndpoint: string;
};

type AiConfigFormProps = {
  initialConfig: SafeAiConfig;
  readOnly?: boolean;
  readOnlyMessage?: string;
  isSharedAccount?: boolean;
};

type AiConfigResponse = Partial<SafeAiConfig> & {
  error?: unknown;
};

function containsChinese(value: string) {
  return /[\u3400-\u9fff]/u.test(value);
}

async function readFriendlyError(response: Response, fallback: string) {
  let result: AiConfigResponse | null = null;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (response.status === 400) {
    return "请检查服务商、模型名称和接口地址是否填写完整且有效。";
  }

  if (response.status === 401) {
    return "登录状态已失效，请重新登录后再保存。";
  }

  const serverMessage = typeof result?.error === "string" ? result.error.trim() : "";
  return serverMessage && containsChinese(serverMessage) ? serverMessage : fallback;
}

export function AiConfigForm({
  initialConfig,
  readOnly = false,
  readOnlyMessage,
  isSharedAccount = false
}: AiConfigFormProps) {
  const [provider, setProvider] = useState(initialConfig.provider);
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(initialConfig.hasApiKey);
  const [chatModel, setChatModel] = useState(initialConfig.chatModel);
  const [imageModel, setImageModel] = useState(initialConfig.imageModel);
  const [chatEndpoint, setChatEndpoint] = useState(initialConfig.chatEndpoint);
  const [imageEndpoint, setImageEndpoint] = useState(initialConfig.imageEndpoint);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (readOnly) {
      setError(readOnlyMessage || "访客浏览模式暂不支持保存 AI 设置。");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/settings/ai-config", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            provider,
            apiKey,
            chatModel,
            imageModel,
            chatEndpoint,
            imageEndpoint
          })
        });

        if (!response.ok) {
          throw new Error(await readFriendlyError(response, "保存 AI 设置失败，请稍后重试。"));
        }

        const result = await response.json() as AiConfigResponse;

        setApiKey("");
        setHasApiKey(Boolean(result.hasApiKey));
        setProvider(result.provider ?? provider);
        setChatModel(result.chatModel ?? chatModel);
        setImageModel(result.imageModel ?? imageModel);
        setChatEndpoint(result.chatEndpoint ?? chatEndpoint);
        setImageEndpoint(result.imageEndpoint ?? imageEndpoint);
        setMessage("AI 设置已保存。");
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "";
        setError(containsChinese(errorMessage) ? errorMessage : "保存 AI 设置失败，请检查网络后重试。");
      }
    });
  }

  return (
    <form className="stack-lg" aria-busy={pending} onSubmit={handleSubmit}>
      {readOnlyMessage ? <div className="notice">{readOnlyMessage}</div> : null}

      <div className="card stack-md">
        <div className="badge-row">
          <span className={`status-badge${hasApiKey ? " status-warning" : ""}`}>
            {hasApiKey ? "已配置 API Key" : "尚未配置 API Key"}
          </span>
        </div>

        <p className="helper-text">
          {hasApiKey
            ? "更换密钥时再填写。首次使用请在日记里试一次解析。"
            : "填入服务商提供的密钥，保存后就能在日记里请求解析、故事和画面。"}
        </p>

        {isSharedAccount ? (
          <div className="notice danger-zone">
            体验账号由多人共用。请勿在这里填写你的个人 API Key，也不要保存私人内容。需要使用自己的 AI 配置时，请登录个人账号。
          </div>
        ) : null}

        <label className="field-group">
          <span className="field-label">API Key</span>
          <input
            autoComplete="off"
            className="field-input"
            disabled={readOnly || pending}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={hasApiKey ? "留空则继续使用当前 API Key" : "粘贴你的 API Key"}
            spellCheck={false}
            type="password"
            value={apiKey}
          />
        </label>
      </div>

      <details className="card">
        <summary style={{ cursor: "pointer", fontWeight: 800 }}>高级设置：服务商、模型与接口地址</summary>
        <div className="stack-md" style={{ marginTop: 16 }}>
          <p className="helper-text">通常保持当前值即可。只有在你明确知道服务商要求时，才需要修改这些项目。</p>

          <div className="grid-two">
            <label className="field-group">
              <span className="field-label">服务商</span>
              <input
                className="field-input"
                disabled={readOnly || pending}
                onChange={(event) => setProvider(event.target.value)}
                required
                value={provider}
              />
            </label>

            <label className="field-group">
              <span className="field-label">聊天 / 解析模型</span>
              <input
                className="field-input"
                disabled={readOnly || pending}
                onChange={(event) => setChatModel(event.target.value)}
                required
                value={chatModel}
              />
            </label>
          </div>

          <label className="field-group">
            <span className="field-label">图片模型</span>
            <input
              className="field-input"
              disabled={readOnly || pending}
              onChange={(event) => setImageModel(event.target.value)}
              required
              value={imageModel}
            />
          </label>

          <div className="grid-two">
            <label className="field-group">
              <span className="field-label">聊天接口地址</span>
              <input
                className="field-input"
                disabled={readOnly || pending}
                inputMode="url"
                onChange={(event) => setChatEndpoint(event.target.value)}
                required
                type="url"
                value={chatEndpoint}
              />
            </label>

            <label className="field-group">
              <span className="field-label">图片接口地址</span>
              <input
                className="field-input"
                disabled={readOnly || pending}
                inputMode="url"
                onChange={(event) => setImageEndpoint(event.target.value)}
                required
                type="url"
                value={imageEndpoint}
              />
            </label>
          </div>
        </div>
      </details>

      <div className="button-row">
        <button className="button button-primary" disabled={readOnly || pending} type="submit">
          {pending ? "正在保存…" : "保存 API 设置"}
        </button>
      </div>

      {message ? <div className="notice" role="status">{message}</div> : null}
      {error ? <div className="notice danger-zone" role="alert">{error}</div> : null}
    </form>
  );
}
