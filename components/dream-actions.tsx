"use client";

import { BookOpen, ImageIcon, LoaderCircle, Share2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { DreamPicture } from "@/components/dream-picture";
import { pollJob } from "@/lib/poll-job";

const sections = [
  { path: "analyze", label: "解读", icon: Sparkles, task: "ANALYZE_DREAM" },
  { path: "story", label: "故事", icon: BookOpen, task: "GENERATE_STORY" },
  { path: "image", label: "画面", icon: ImageIcon, task: "GENERATE_IMAGE" }
] as const;

type Section = typeof sections[number]["path"];
type Action = Section | "share";
const actionLabels = { analyze: "解析梦境", story: "生成故事", image: "生成图片", share: "匿名共享审核" };
const shareLabels = { APPROVED: "已公开", REJECTED: "未通过", PENDING: "待审核", WITHDRAWN: "已撤回" };

type DreamActionsProps = {
  dreamId: string;
  title: string;
  readOnly: boolean;
  aiConfigured: boolean;
  hasAnalysis: boolean;
  story?: string;
  image: string | null;
  pendingJob: { id: string; type: string } | null;
  initialError: boolean;
  shareStatus?: keyof typeof shareLabels;
  shareNote?: string | null;
  sharePreview: { title: string; content: string; tags: string[] };
  children: React.ReactNode;
};

export function DreamActions({
  dreamId, title, readOnly, aiConfigured, hasAnalysis, story, image, pendingJob,
  initialError, shareStatus, shareNote, sharePreview, children
}: DreamActionsProps) {
  const router = useRouter();
  const initialSection = sections.find((item) => item.task === pendingJob?.type)?.path;
  const [section, setSection] = useState<Section>(initialSection ?? "analyze");
  const [submitting, setSubmitting] = useState(false);
  const [job, setJob] = useState<{ id: string; action: Action } | null>(
    pendingJob ? { id: pendingJob.id, action: initialSection ?? "share" } : null
  );
  const [message, setMessage] = useState(initialError ? "日记已保存，解析提交失败。你可以在这里重新提交。" : "");
  const [shareOpen, setShareOpen] = useState(pendingJob?.type === "MODERATE_SHARE");
  const busy = submitting || Boolean(job);
  const hasResult = { analyze: hasAnalysis, story: Boolean(story), image: Boolean(image) }[section];

  useEffect(() => {
    if (!job) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function watch(current: NonNullable<typeof job>) {
      try {
        await pollJob(current.id, signal);
        if (signal.aborted) return;
        setMessage(current.action === "share" ? "" : actionLabels[current.action] + "已完成");
        setShareOpen(false);
        router.refresh();
      } catch (error) {
        if (!signal.aborted) setMessage(error instanceof Error ? error.message : "无法获取结果，请稍后刷新。");
      } finally {
        if (!signal.aborted) setJob(null);
      }
    }
    void watch(job);
    return () => controller.abort();
  }, [job, router]);

  async function runAction(action: Action) {
    if (busy || readOnly || (action !== "share" && !aiConfigured)) return;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/dreams/" + dreamId + "/" + action, { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        setMessage(response.status === 401 ? "请重新登录。" : result.error || "提交失败，请稍后重试。");
        return;
      }
      setJob({ id: result.jobId, action });
    } catch {
      setMessage("暂时无法确认是否已提交，请刷新页面查看任务状态。");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="entry-tools stack-md" aria-label="探索梦境">
      <section className="app-panel stack-lg exploration">
        <div className="reading-tabs" role="group" aria-label="切换内容">
          {sections.map(({ path, icon: Icon, label }) => (
            <button key={path} type="button" aria-pressed={section === path} onClick={() => setSection(path)}>
              <Icon size={17} aria-hidden />{label}
            </button>
          ))}
        </div>
        {section === "analyze" && children}
        {section === "story" && (story ? (
          <div className="reading story-copy"><h3>{title}</h3><p>{story}</p></div>
        ) : <p className="muted-text">把梦中的人物和场景写成一篇短篇故事。</p>)}
        {section === "image" && (image ? (
          <>
            <DreamPicture title={title} url={image} />
            {/^https?:\/\//i.test(image) && (
              <p className="helper-text">这张画面使用外部链接，链接到期后可能无法查看。</p>
            )}
          </>
        ) : <p className="muted-text">根据梦里的场景和情绪生成一幅画，作为这篇日记的封面。</p>)}
        {!readOnly && aiConfigured && (
          <button type="button" className={hasResult ? "button button-secondary" : "button button-primary"}
            disabled={busy} onClick={() => runAction(section)}>
            {hasResult && "重新"}{actionLabels[section]}
          </button>
        )}
        {!readOnly && !aiConfigured && !hasResult && (
          <Link className="button button-secondary" href="/settings#ai">配置 AI 服务后{actionLabels[section]}</Link>
        )}
      </section>
      {(busy || message) && (
        <div role="status" className="notice task-status">
          {busy && <LoaderCircle size={18} aria-hidden />}
          {job ? actionLabels[job.action] + "处理中…" : submitting ? "正在提交…" : message}
        </div>
      )}
      {!readOnly && (
        <section className="app-panel stack-md entry-share">
          <button type="button" className="share-toggle" aria-expanded={shareOpen} disabled={busy}
            onClick={() => setShareOpen(!shareOpen)}>
            <Share2 size={17} /> {shareOpen ? "收起预览" : "匿名共享"}
            <span>{shareStatus ? shareLabels[shareStatus] : "未公开"}</span>
          </button>
          {shareNote && <p className="helper-text">{shareNote}</p>}
          {shareOpen && (
            <div className="stack-md">
              <p className="helper-text">审核通过后，其他人可阅读以下内容。请检查姓名、地点和标签中的个人信息。</p>
              <div className="share-preview stack-sm">
                <strong>{sharePreview.title}</strong>
                <p>{sharePreview.content}</p>
                <span className="helper-text">{sharePreview.tags.join("、")}</span>
              </div>
              <button className="button button-primary" type="button" disabled={busy} onClick={() => runAction("share")}>
                确认提交匿名共享
              </button>
            </div>
          )}
        </section>
      )}
    </aside>
  );
}
