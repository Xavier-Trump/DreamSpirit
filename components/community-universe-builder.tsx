"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";

import { pollJob } from "@/lib/poll-job";

type SharedDreamItem = {
  id: string;
  title: string;
  excerpt: string;
  contentPublic: string;
  emotions: string[];
  themes: string[];
};

const MIN_SELECTION = 3;
const MAX_SELECTION = 5;
const LONG_DREAM_LENGTH = 180;

export function CommunityUniverseBuilder({
  dreams,
  aiConfigured,
  readOnly = false,
  readOnlyMessage,
  children
}: {
  dreams: SharedDreamItem[];
  aiConfigured: boolean;
  readOnly?: boolean;
  readOnlyMessage?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function toggle(id: string) {
    setSelected((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= MAX_SELECTION) {
        return current;
      }
      return [...current, id];
    });
  }

  async function generateStory() {
    if (readOnly || !aiConfigured || pending || selected.length < MIN_SELECTION) return;
    setPending(true);
    try {
      setMessage("正在提交…");
      const response = await fetch("/api/community/universe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sharedDreamIds: selected })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "生成失败");
      setMessage("故事已排队，请稍候…");
      await pollJob(result.jobId);
      setMessage("梦境宇宙故事已生成。");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "生成失败");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="community-grid">
      <section className="app-panel stack-md community-dreams-panel" aria-labelledby="community-dreams-title">
        <div className="stack-sm">
          <h2 className="panel-title" id="community-dreams-title">公开梦境</h2>
        </div>

        {dreams.length === 0 ? (
          <p className="helper-text">还没有公开梦境。提交匿名共享并通过审核后，它会出现在这里。</p>
        ) : (
          <div className="dream-list">
            {dreams.map((dream) => {
              const active = selected.includes(dream.id);
              const disabled = readOnly || pending || (!active && selected.length >= MAX_SELECTION);
              const fullDream = dream.contentPublic.trim() || dream.excerpt.trim();
              const dreamCharacters = Array.from(fullDream);
              const hasMoreContent = dreamCharacters.length > LONG_DREAM_LENGTH;
              const preview = hasMoreContent
                ? `${dreamCharacters.slice(0, LONG_DREAM_LENGTH).join("")}…`
                : fullDream;
              const remainingContent = hasMoreContent
                ? dreamCharacters.slice(LONG_DREAM_LENGTH).join("")
                : "";
              const tags = Array.from(
                new Set([...dream.emotions, ...dream.themes].map((tag) => tag.trim()).filter(Boolean))
              );

              return (
                <article className="community-item stack-sm" key={dream.id}>
                  <h3>{dream.title}</h3>
                  <button
                    className={active ? "button button-primary" : "button button-secondary"}
                    disabled={disabled}
                    aria-pressed={active}
                    aria-label={`${active ? "取消选择" : "选择"}《${dream.title}》`}
                    onClick={() => toggle(dream.id)}
                    type="button"
                  >
                    {active ? <CheckCircle2 aria-hidden="true" size={18} /> : <Circle aria-hidden="true" size={18} />}
                    {active ? "已选" : "选择"}
                  </button>

                  {fullDream ? <p className="muted-text">{preview}</p> : null}

                  {hasMoreContent ? (
                    <details>
                      <summary className="helper-text">
                        展开余下 {dreamCharacters.length - LONG_DREAM_LENGTH} 字
                      </summary>
                      <p className="muted-text">{remainingContent}</p>
                    </details>
                  ) : null}

                  {tags.length > 0 ? (
                    <div className="badge-row">
                      {tags.map((tag) => (
                        <span className="chip" key={`${dream.id}-${tag}`}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="stack-lg community-sidebar">
        <section className="app-panel stack-md community-builder-panel" aria-labelledby="community-builder-title">
          <div className="stack-sm">
            <h2 className="panel-title" id="community-builder-title">生成宇宙故事</h2>
          </div>

          <p className="helper-text" aria-live="polite">
            已选择 {selected.length} / {MAX_SELECTION} 条，选择 {MIN_SELECTION}-{MAX_SELECTION} 条即可生成故事。
          </p>

          <div className="button-row">
            <button
              className="button button-primary"
              disabled={readOnly || !aiConfigured || pending || selected.length < MIN_SELECTION}
              type="button"
              onClick={generateStory}
            >
              {pending ? "正在生成…" : "生成共享宇宙"}
            </button>
          </div>

          {!aiConfigured && !readOnly ? (
            <div className="notice">
              生成故事需要先配置 AI 服务。 <Link className="link-inline" href="/settings#ai">前往 AI 设置</Link>
            </div>
          ) : null}
          {readOnlyMessage ? <div className="notice">{readOnlyMessage}</div> : null}
          {message ? <div role="status" className="notice">{message}</div> : null}
        </section>

        {children}
      </div>
    </div>
  );
}
