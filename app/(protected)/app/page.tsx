import { ArrowRight, BookOpen, Feather, Repeat2, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DreamPicture } from "@/components/dream-picture";
import { DREAM_STATUS_LABELS } from "@/lib/constants";
import { getViewer } from "@/lib/demo";
import { getDreamImage } from "@/lib/dream-image";
import { getDreamsByUser } from "@/lib/dreams";
import { EXPERIENCE_ACCOUNT_EMAIL } from "@/lib/experience-account-constants";
import { formatDateTime, truncateText } from "@/lib/utils";

export default async function AppDashboardPage() {
  const viewer = await getViewer();
  if (!viewer?.id) redirect("/sign-in");

  const dreams = await getDreamsByUser(viewer.id);
  const analyzed = dreams.filter((dream) => dream.analysis?.status === "COMPLETED").length;
  const recurring = dreams.filter((dream) => dream.isRecurring).length;
  const experience = viewer.email === EXPERIENCE_ACCOUNT_EMAIL;
  const hint = experience ? "多人共用的体验账号，请勿填写私人内容。" : "趁记忆还清晰，写下昨夜的梦。";

  return (
    <div className="journal">
      <section className="journal-cover">
        <Image src="/brand/night-whale.png" fill priority sizes="(max-width: 800px) 100vw, 60vw" alt="" />
        <h1 className="section-title">{experience ? "示例梦境日记" : "我的梦境日记"}</h1>
        <p>{viewer.canWrite ? hint : "只读浏览 · 探索梦里的意象与情绪"}</p>
        <Link className="button button-primary" href={viewer.canWrite ? "/dreams/new" : "/timeline"}>
          {viewer.canWrite ? <><Feather size={18} /> 记录新梦境</> : <><BookOpen size={18} /> 浏览时间轴</>}
        </Link>
      </section>
      <div className="journal-counts">
        <span><BookOpen /> 全部梦境 <b>{dreams.length}</b></span>
        <span><Sparkles /> 已解析 <b>{analyzed}</b></span>
        <span><Repeat2 /> 重复梦境 <b>{recurring}</b></span>
      </div>
      <section className="stack-md">
        <div className="journal-heading">
          <h2 className="panel-title">最近的梦</h2>
          <Link className="link-inline" href="/timeline">全部记录 <ArrowRight size={16} /></Link>
        </div>
        {dreams.length === 0 ? (
          <div className="card stack-sm">
            <strong>还没有梦境记录</strong>
            <p className="muted-text">只记得一个场景也可以写下来。保存后，你可以在这里重新打开它。</p>
          </div>
        ) : (
          <div className="journal-entries">
            {dreams.slice(0, 6).map((dream) => {
              const image = getDreamImage(dream);
              return (
                <Link className="journal-entry" href={"/dreams/" + dream.id} key={dream.id}>
                  {image && <DreamPicture url={image} title={dream.title} thumbnail />}
                  <div className="entry-meta">
                    <time dateTime={dream.dreamedAt.toISOString()}>{formatDateTime(dream.dreamedAt)}</time>
                    <span>{DREAM_STATUS_LABELS[dream.status]}</span>
                  </div>
                  <h3>{dream.title}</h3>
                  <p className="muted-text">{truncateText(dream.contentPlain, 120)}</p>
                  <div className="entry-tags">
                    {dream.emotions.map((emotion) => <span className="chip" key={emotion}>{emotion}</span>)}
                    {dream.isRecurring && <span className="chip">重复梦境</span>}
                    <span className="entry-clarity" aria-label={"清晰度 " + dream.clarity + " 星"}>
                      <Star size={14} fill="currentColor" /> {dream.clarity}/5
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
