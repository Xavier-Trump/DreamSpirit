import type { JSONContent } from "@tiptap/core";
import { ArrowLeft, Feather, Heart, Moon, Orbit, Repeat2, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DeleteDreamButton } from "@/components/delete-dream-button";
import { DreamActions } from "@/components/dream-actions";
import { DreamForm } from "@/components/dream-form";
import { DreamPicture } from "@/components/dream-picture";
import { DreamText } from "@/components/rich-text-editor";
import { hasUsableAiConfig } from "@/lib/ai-config";
import { DREAM_STATUS_LABELS } from "@/lib/constants";
import { getViewer } from "@/lib/demo";
import { getDreamImage } from "@/lib/dream-image";
import { getUserEmotionOptions, getUserThemeRules } from "@/lib/dream-preferences";
import { getDreamById } from "@/lib/dreams";
import { prisma } from "@/lib/prisma";
import { moderateSharedDreamLocally } from "@/lib/share-moderation";
import { formatDateTime } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; saved?: string }>;
};

export default async function DreamDetailPage({ params, searchParams }: PageProps) {
  const viewer = await getViewer();
  if (!viewer?.id) redirect("/sign-in");

  const { id } = await params;
  const { edit, saved } = await searchParams;
  const [dream, aiConfigured] = await Promise.all([
    getDreamById(viewer.id, id),
    hasUsableAiConfig(viewer.id)
  ]);
  if (!dream) notFound();

  if (edit === "1" && viewer.canWrite) {
    return (
      <DreamForm
        key={id}
        mode="edit"
        aiConfigured={aiConfigured}
        emotionOptions={await getUserEmotionOptions(viewer.id)}
        initialDream={{
          id,
          title: dream.title,
          contentRich: dream.contentRich as JSONContent,
          contentPlain: dream.contentPlain,
          dreamedAt: dream.dreamedAt.toISOString(),
          emotions: dream.emotions,
          clarity: dream.clarity,
          isRecurring: dream.isRecurring,
          realityConnection: dream.realityConnection,
          status: dream.status
        }}
      />
    );
  }

  const [rules, pendingJob] = await Promise.all([
    getUserThemeRules(viewer.id),
    prisma.job.findFirst({
      where: { dreamId: id, userId: viewer.id, status: { in: ["QUEUED", "RUNNING"] }, type: { not: "TRANSCRIBE" } },
      orderBy: { createdAt: "asc" },
      select: { id: true, type: true }
    })
  ]);
  const matches = rules.filter((rule) => rule.keywords.some((word) => dream.contentPlain.includes(word)));
  const related = matches.length || dream.emotions.length ? await prisma.dream.findMany({
    where: {
      userId: viewer.id,
      id: { not: id },
      status: { in: ["ACTIVE", "ARCHIVED"] },
      OR: [
        { emotions: { hasSome: dream.emotions } },
        ...matches.flatMap((rule) => rule.keywords.map((word) => ({ contentPlain: { contains: word } })))
      ]
    },
    select: { id: true, title: true, emotions: true, contentPlain: true },
    orderBy: { dreamedAt: "desc" },
    take: 3
  }) : [];
  const image = getDreamImage(dream);
  const analysis = dream.analysis?.status === "COMPLETED" ? dream.analysis : null;
  const review = dream.moderationReviews[0];
  const preview = moderateSharedDreamLocally({ title: dream.title, content: dream.contentPlain });
  const themes = matches.map((rule) => rule.label);
  const keywords = [...new Set(matches.flatMap((rule) => rule.keywords.filter((word) => dream.contentPlain.includes(word))))];

  return (
    <div className="entry-page stack-lg">
      <div className="entry-nav">
        <Link href="/app" className="back-link"><ArrowLeft size={17} /> 我的日记</Link>
        {viewer.canWrite && (
          <Link className="button button-secondary" href={"/dreams/" + id + "?edit=1"}>
            <Feather size={16} /> {dream.status === "DRAFT" ? "继续写" : "编辑梦境"}
          </Link>
        )}
      </div>
      <div className="detail-grid">
        <article className="app-panel journal-page">
          {image && <DreamPicture url={image} title={dream.title} />}
          <div className="entry-body stack-md">
            <div className="entry-meta">
              <time dateTime={dream.dreamedAt.toISOString()}>{formatDateTime(dream.dreamedAt)}</time>
              <span>{DREAM_STATUS_LABELS[dream.status]}</span>
            </div>
            <h1 className="section-title">{dream.title}</h1>
            <div className="entry-tags">
              {dream.emotions.map((emotion) => (
                <Link className="chip" href={{ pathname: "/timeline", query: { emotion } }} key={emotion}>{emotion}</Link>
              ))}
              {dream.isRecurring && <span className="chip"><Repeat2 size={13} /> 重复梦境</span>}
              <span className="entry-clarity" aria-label={"清晰度 " + dream.clarity + " 星"}>
                <Star size={15} fill="currentColor" /> {dream.clarity}/5
              </span>
            </div>
            <DreamText key={dream.updatedAt.toISOString()} value={dream.contentRich as JSONContent} text={dream.contentPlain} />
            {dream.realityConnection && (
              <section className="reflection stack-sm">
                <h2>现实关联</h2>
                <p>{dream.realityConnection}</p>
              </section>
            )}
          </div>
        </article>

        <DreamActions
          key={id}
          dreamId={id}
          readOnly={!viewer.canWrite}
          aiConfigured={aiConfigured}
          pendingJob={pendingJob}
          hasAnalysis={Boolean(analysis)}
          story={dream.story?.content}
          image={image}
          title={dream.title}
          initialError={saved === "analysis-failed"}
          shareStatus={dream.sharedDream?.moderationStatus}
          shareNote={review?.notes}
          sharePreview={{ title: preview.title, content: preview.content, tags: [...dream.emotions, ...(dream.analysis?.themes ?? [])] }}
        >
          {analysis ? (
            <div className="reading stack-lg">
              {analysis.provider === "seed" && <span className="sample-label">示例解读</span>}
              {analysis.updatedAt < dream.updatedAt && <p className="helper-text">这篇日记在上次解析后有过修改。</p>}
              <section>
                <h3><Moon /> 象征解读</h3>
                <p>{analysis.symbolism}</p>
              </section>
              <section>
                <h3><Heart /> 情绪分析</h3>
                <p>{analysis.emotionAnalysis}</p>
              </section>
              {analysis.stressFactors.length > 0 && (
                <section><h3><Orbit /> 可能的压力源</h3><p>{analysis.stressFactors.join("、")}</p></section>
              )}
              {analysis.patternSignals.length > 0 && (
                <section><h3><Sparkles /> 重复线索</h3><p>{analysis.patternSignals.join("。")}</p></section>
              )}
              {analysis.themes.length > 0 && <div className="chip-row">
                {[...new Set(analysis.themes)].map((theme) => <span className="chip" key={theme}>{theme}</span>)}
              </div>}
            </div>
          ) : (
            <div className="reading stack-sm">
              <h3><Moon /> {themes.length ? "日记里的主题" : "醒来后的感受"}</h3>
              {themes.length > 0 ? (
                <>
                  <p>按你的主题规则，正文里的「{keywords.join("」「")}」与{themes.join("、")}有关。</p>
                  <div className="chip-row">
                    {keywords.map((q) => <Link className="chip" key={q} href={{ pathname: "/timeline", query: { q } }}>{q}</Link>)}
                  </div>
                </>
              ) : (
                <p>{dream.emotions.length ? "梦里的" + dream.emotions.join("、") + "，在醒来后还持续了多久？" : "醒来时，哪一个画面让你印象最深？"} 可以在编辑时把它写进「现实关联」。</p>
              )}
            </div>
          )}
        </DreamActions>
      </div>
      {related.length > 0 && (
        <section className="stack-md">
          <h2 className="panel-title">有相似线索的梦</h2>
          <div className="related-entries">
            {related.map((other) => {
              const emotions = other.emotions.filter((emotion) => dream.emotions.includes(emotion));
              const common = matches.filter((rule) => rule.keywords.some((word) => other.contentPlain.includes(word)));
              return (
                <Link className="card stack-sm" href={"/dreams/" + other.id} key={other.id}>
                  <strong>{other.title}</strong>
                  <span className="helper-text">共同线索 · {[...emotions, ...common.map((rule) => rule.label)].join("、")}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      <footer className="entry-footer">
        <div className="button-row">
          <a className="link-inline" download href="/api/dreams/export">导出全部日记</a>
          <Link className="link-inline" href="/exports/print">打印 / 存为 PDF</Link>
        </div>
        {viewer.canWrite && <DeleteDreamButton dreamId={id} />}
      </footer>
    </div>
  );
}
