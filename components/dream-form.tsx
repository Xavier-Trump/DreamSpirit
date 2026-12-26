"use client";

import { JSONContent } from "@tiptap/core";
import { Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { BrowserSpeechDictation } from "@/components/browser-speech-dictation";
import { RichTextEditor } from "@/components/rich-text-editor";
import { cn } from "@/lib/utils";

type DreamFormPayload = {
  id?: string;
  title: string;
  contentRich: JSONContent;
  contentPlain: string;
  dreamedAt: string;
  emotions: string[];
  clarity: number;
  isRecurring: boolean;
  realityConnection?: string | null;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED" | "DELETED";
};

function toLocalInput(date: string) {
  const value = new Date(date);
  const offset = value.getTimezoneOffset();
  const local = new Date(value.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function defaultDoc(): JSONContent {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph"
      }
    ]
  };
}

export function DreamForm({
  mode,
  initialDream,
  emotionOptions,
  aiConfigured,
  readOnly = false,
  readOnlyMessage
}: {
  mode: "create" | "edit";
  initialDream?: DreamFormPayload;
  emotionOptions: string[];
  aiConfigured: boolean;
  readOnly?: boolean;
  readOnlyMessage?: string;
}) {
  const router = useRouter();
  const [leaving, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => ({
    title: initialDream?.title ?? "",
    contentRich: initialDream?.contentRich ?? defaultDoc(),
    contentPlain: initialDream?.contentPlain ?? "",
    dreamedAt: toLocalInput(initialDream?.dreamedAt ?? new Date().toISOString()),
    emotions: initialDream?.emotions ?? [],
    clarity: initialDream?.clarity ?? 3,
    isRecurring: initialDream?.isRecurring ?? false,
    realityConnection: initialDream?.realityConnection ?? ""
  }));
  const [lastSaved, setLastSaved] = useState(draft);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [customEmotion, setCustomEmotion] = useState("");
  const [dictationInsert, setDictationInsert] = useState<{ id: number; text: string } | null>(null);
  const latestDraft = useRef(draft);
  const dreamId = useRef(initialDream?.id);
  const saving = useRef(false);
  const [analyzing, setAnalyzing] = useState(false);
  const disabled = readOnly || leaving || analyzing;
  const dirty = draft !== lastSaved;
  const savedStatus = initialDream?.status === "ARCHIVED" ? "ARCHIVED" : "ACTIVE";
  const emotionLimit = draft.emotions.length >= 8;
  const visibleEmotions = [...new Set([...emotionOptions, ...draft.emotions].map((item) => item.trim()).filter(Boolean))];

  function change(fields: Partial<typeof draft>) {
    latestDraft.current = { ...latestDraft.current, ...fields };
    setDraft(latestDraft.current);
    if (!saving.current) {
      setStatus("idle");
      setMessage("");
    }
  }

  const saveDream = useCallback(async (nextStatus?: "DRAFT" | "ACTIVE" | "ARCHIVED", analyze = false) => {
    if (readOnly || saving.current) return;

    const snapshot = latestDraft.current;
    const contentPlain = snapshot.contentPlain.trim();
    const date = new Date(snapshot.dreamedAt);
    if (!contentPlain || Number.isNaN(date.getTime())) {
      setStatus("error");
      setMessage(!contentPlain ? "先写下你记得的梦境片段。" : "请补全梦境的日期和时间。");
      return;
    }

    // Only the first save creates a record. Background updates preserve its existing status.
    const id = dreamId.current;
    const payload = {
      ...snapshot,
      title: snapshot.title.trim() || Array.from(contentPlain.replace(/\s+/g, " ")).slice(0, 24).join(""),
      contentPlain,
      dreamedAt: date.toISOString(),
      realityConnection: snapshot.realityConnection || null,
      status: nextStatus ?? (id ? undefined : "DRAFT")
    };

    saving.current = true;
    setStatus("saving");
    setMessage("正在保存…");
    try {
      const response = await fetch(id ? "/api/dreams/" + id : "/api/dreams", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const errors: Record<number, string> = {
          400: "请检查日期、标题和情绪标签后重试。",
          401: "登录已过期，请先复制正文，再重新登录。",
          403: "当前账号仅可浏览，请先复制正文。",
          404: "找不到原记录，请复制正文后重新创建。"
        };
        setStatus("error");
        setMessage(errors[response.status] || "保存失败，请稍后重试。");
        return;
      }

      const result = await response.json();
      dreamId.current = result.id;
      setLastSaved(snapshot);
      // Typing or dictation may have continued during this request.
      if (latestDraft.current !== snapshot) {
        setStatus("idle");
        setMessage("");
        return;
      }

      setStatus("saved");
      setMessage(result.status === "DRAFT" ? "草稿已保存" : "梦境已保存");
      if (nextStatus) {
        let destination = "/dreams/" + result.id;
        // Persist first so an unavailable provider can never discard an entry.
        if (analyze && aiConfigured) {
          setAnalyzing(true);
          setMessage("日记已保存，正在提交解析…");
          const response = await fetch("/api/dreams/" + result.id + "/analyze", { method: "POST" }).catch(() => null);
          if (!response?.ok) destination += "?saved=analysis-failed";
        }
        startTransition(() => router.replace(destination));
      }
    } catch {
      setStatus("error");
      setMessage("保存失败，请检查网络后重试。");
    } finally {
      saving.current = false;
    }
  }, [aiConfigured, readOnly, router]);

  useEffect(() => {
    if (disabled || !dirty || status !== "idle" || !draft.contentPlain.trim()) return;
    const timer = setTimeout(() => void saveDream(), 15000);
    return () => clearTimeout(timer);
  }, [disabled, dirty, draft, saveDream, status]);

  useEffect(() => {
    if (!dirty || readOnly) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function confirmNavigation(event: MouseEvent) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.href === window.location.href) return;
      if (link.origin === location.origin && !window.confirm("还有未保存的内容，确定离开吗？")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    document.addEventListener("click", confirmNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeaving);
      document.removeEventListener("click", confirmNavigation, true);
    };
  }, [dirty, readOnly]);

  function toggleEmotion(emotion: string) {
    const emotions = draft.emotions.includes(emotion)
      ? draft.emotions.filter((item) => item !== emotion)
      : [...draft.emotions, emotion];
    change({ emotions });
  }

  function addCustomEmotion() {
    const emotion = customEmotion.trim();
    if (!emotion || emotionLimit) return;
    if (!draft.emotions.includes(emotion)) toggleEmotion(emotion);
    setCustomEmotion("");
  }

  return (
    <div className="app-panel stack-lg dream-form">
      <div className="dream-form-heading">
        <h1 className="section-title">{mode === "create" ? "记录梦境" : "编辑梦境"}</h1>
        {!readOnly ? (
          <span className="helper-text" role="status">
            {message || (dirty && !draft.contentPlain.trim() ? "正文为空，尚未保存" : "停止输入 15 秒后自动保存")}
          </span>
        ) : null}
      </div>

      {readOnlyMessage ? <div className="notice">{readOnlyMessage}</div> : null}

      <input
        aria-label="梦境标题"
        className="field-input dream-title"
        disabled={disabled}
        maxLength={120}
        placeholder="给这个梦起个名字（选填）"
        value={draft.title}
        onChange={(event) => change({ title: event.target.value })}
      />

      <div className="field-group">
        <div className="dream-body-head">
          <span className="field-label">梦境内容</span>
          <BrowserSpeechDictation
            disabled={disabled}
            onTranscript={(text) => setDictationInsert((previous) => ({ id: (previous?.id ?? 0) + 1, text }))}
          />
        </div>
        <RichTextEditor
          editable={!disabled}
          insertTextRequest={dictationInsert}
          value={draft.contentRich}
          onChange={({ json, text }) => change({ contentRich: json, contentPlain: text })}
        />
      </div>

      <div className="grid-two">
        <label className="field-group">
          <span className="field-label">梦境时间</span>
          <input
            className="field-input"
            disabled={disabled}
            type="datetime-local"
            value={draft.dreamedAt}
            onChange={(event) => change({ dreamedAt: event.target.value })}
          />
        </label>
        <div className="field-group">
          <span className="field-label">清晰度 · {draft.clarity} 星</span>
          <div className="clarity-stars" role="group" aria-label="清晰度">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                aria-label={value + " 星"}
                aria-pressed={draft.clarity === value}
                data-filled={value <= draft.clarity}
                disabled={disabled}
                onClick={() => change({ clarity: value })}
                type="button"
              >
                <Star aria-hidden="true" size={23} fill={value <= draft.clarity ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="field-group">
        <span className="field-label">梦里的情绪 · {draft.emotions.length}/8</span>
        <div className="emotion-grid">
          {visibleEmotions.map((emotion) => {
            const selected = draft.emotions.includes(emotion);
            return (
              <button
                key={emotion}
                className={cn("emotion-chip", selected && "selected")}
                aria-pressed={selected}
                disabled={disabled || (emotionLimit && !selected)}
                onClick={() => toggleEmotion(emotion)}
                type="button"
              >
                {emotion}
              </button>
            );
          })}
        </div>
        <div className="button-row">
          <input
            aria-label="自定义情绪"
            className="field-input"
            disabled={disabled || emotionLimit}
            onChange={(event) => setCustomEmotion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                addCustomEmotion();
              }
            }}
            placeholder={emotionLimit ? "最多选择 8 种情绪" : "其他感受"}
            style={{ flex: "1 1 140px" }}
            value={customEmotion}
          />
          <button className="button button-secondary" disabled={disabled || emotionLimit || !customEmotion.trim()} onClick={addCustomEmotion} type="button">
            添加情绪
          </button>
        </div>
      </div>

      <label className="dream-recurring">
        <input checked={draft.isRecurring} disabled={disabled} onChange={(event) => change({ isRecurring: event.target.checked })} type="checkbox" />
        这个梦以前也出现过
      </label>

      <label className="field-group">
        <span className="field-label">现实关联（选填）</span>
        <textarea
          className="field-textarea"
          disabled={disabled}
          maxLength={4000}
          value={draft.realityConnection}
          onChange={(event) => change({ realityConnection: event.target.value })}
          placeholder="它让你想起了最近发生的什么事？"
        />
      </label>

      {status === "error" ? <div className="notice danger-zone" role="alert">{message}</div> : null}
      <div className="button-row dream-form-actions">
        {aiConfigured && !readOnly && (
          <button type="button" className="button button-primary" disabled={disabled || status === "saving"}
            onClick={() => void saveDream(savedStatus, true)}>
            <Sparkles size={16} /> 保存并解析
          </button>
        )}
        <button
          className={cn("button", aiConfigured ? "button-secondary" : "button-primary")}
          disabled={disabled || status === "saving"}
          type="button"
          onClick={() => void saveDream(savedStatus)}
        >
          {mode === "create" ? "保存梦境" : "保存变更"}
        </button>
        <button
          className="button button-secondary"
          disabled={disabled || status === "saving"}
          type="button"
          onClick={() => void saveDream("DRAFT")}
        >
          {mode === "edit" && initialDream?.status !== "DRAFT" ? "转为草稿" : "保存草稿"}
        </button>
        {mode === "edit" && !analyzing && (
          <Link className="button button-ghost" href={"/dreams/" + initialDream?.id}>返回详情</Link>
        )}
      </div>
    </div>
  );
}
