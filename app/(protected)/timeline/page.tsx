import Link from "next/link";
import { redirect } from "next/navigation";

import { DreamPicture } from "@/components/dream-picture";
import { TimelineFilterForm } from "@/components/timeline-filter-form";
import { DREAM_STATUS_LABELS } from "@/lib/constants";
import { getViewer } from "@/lib/demo";
import { getDreamImage } from "@/lib/dream-image";
import { getDreamsByUser } from "@/lib/dreams";
import { truncateText } from "@/lib/utils";

type TimelineSearchParams = {
  q?: string | string[];
  from?: string | string[];
  to?: string | string[];
  emotion?: string | string[];
  clarity?: string | string[];
};

type TimelineFilters = {
  q?: string;
  from?: string;
  to?: string;
  emotion?: string;
  clarity?: string;
};

function toDateKey(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function toTimeLabel(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function parseDateInput(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getFirstSearchParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function TimelinePage({
  searchParams
}: {
  searchParams: Promise<TimelineSearchParams>;
}) {
  const viewer = await getViewer();
  if (!viewer?.id) {
    redirect("/sign-in");
  }

  const rawParams = await searchParams;
  const params: TimelineFilters = {
    q: getFirstSearchParam(rawParams.q),
    from: getFirstSearchParam(rawParams.from),
    to: getFirstSearchParam(rawParams.to),
    emotion: getFirstSearchParam(rawParams.emotion),
    clarity: getFirstSearchParam(rawParams.clarity)
  };
  const dreams = await getDreamsByUser(viewer.id);
  const allEmotions = [...new Set(dreams.flatMap((dream) => dream.emotions))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const fromDate = parseDateInput(params.from);
  const toDate = parseDateInput(params.to);
  const clarity = params.clarity ? Number(params.clarity) : null;
  const query = params.q?.trim().toLowerCase() ?? "";

  const filteredDreams = dreams.filter((dream) => {
    if (query) {
      const searchableText = [dream.title, dream.contentPlain, dream.realityConnection ?? ""]
        .join("\n")
        .toLowerCase();
      if (!searchableText.includes(query)) {
        return false;
      }
    }
    if (fromDate && dream.dreamedAt < fromDate) {
      return false;
    }
    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setHours(23, 59, 59, 999);
      if (dream.dreamedAt > endOfDay) {
        return false;
      }
    }
    if (params.emotion && !dream.emotions.includes(params.emotion)) {
      return false;
    }
    if (clarity && dream.clarity !== clarity) {
      return false;
    }
    return true;
  });

  const grouped = filteredDreams.reduce<Array<{ date: string; dreams: typeof filteredDreams }>>((groups, dream) => {
    const key = toDateKey(dream.dreamedAt);
    const group = groups.find((item) => item.date === key);
    if (group) {
      group.dreams.push(dream);
    } else {
      groups.push({ date: key, dreams: [dream] });
    }
    return groups;
  }, []);
  const hasActiveFilters = Boolean(
    query || params.from || params.to || params.emotion || params.clarity
  );

  return (
    <div className="stack-lg">
      <section className="app-panel stack-lg timeline-filter-panel">
        <div className="timeline-header">
          <div className="stack-sm">
            <h1 className="section-title">时间轴</h1>
            <p className="muted-text">共 {filteredDreams.length} 条梦境</p>
          </div>
          {viewer.canWrite && <Link className="button button-primary" href="/dreams/new">记录新梦境</Link>}
        </div>

        <TimelineFilterForm emotions={allEmotions} initialValues={params} />
      </section>

      <section className="app-panel stack-md">
        <div className="timeline-list">
          {grouped.length === 0 ? (
            <div className="card stack-sm timeline-empty">
              <strong>{hasActiveFilters ? "没有符合条件的梦境" : "还没有梦境记录"}</strong>
              <p className="helper-text">
                {hasActiveFilters
                  ? "试试更短的关键词，或清空筛选后重新查看。"
                  : "记下醒来后仍记得的片段，梦境会按时间出现在这里。"}
              </p>
            </div>
          ) : (
            grouped.map((group) => (
              <div className="timeline-day" key={group.date}>
                <div className="timeline-date">{group.date}</div>
                <div className="timeline-stack">
                  {group.dreams.map((dream) => {
                    const image = getDreamImage(dream);

                    return (
                      <Link className="timeline-item" href={`/dreams/${dream.id}`} key={dream.id}>
                        <div className="timeline-dot" />
                        <div className="timeline-copy stack-sm">
                          <div className="timeline-item-head">
                            <h3>{dream.title}</h3>
                            <div className="timeline-item-meta">
                              <span className="status-badge">{DREAM_STATUS_LABELS[dream.status]}</span>
                              <time dateTime={dream.dreamedAt.toISOString()}>{toTimeLabel(dream.dreamedAt)}</time>
                            </div>
                          </div>
                          <p className="muted-text">{truncateText(dream.contentPlain, 180)}</p>
                          <div className="badge-row">
                            {dream.emotions.map((emotion) => (
                              <span className="chip" key={`${dream.id}-${emotion}`}>
                                {emotion}
                              </span>
                            ))}
                            <span className="chip">清晰度 {dream.clarity}/5</span>
                            {dream.isRecurring ? <span className="chip">重复梦境</span> : null}
                          </div>
                        </div>
                        {image && <DreamPicture url={image} title={dream.title} thumbnail />}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
